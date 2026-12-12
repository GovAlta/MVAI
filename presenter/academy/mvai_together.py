"""Both presenters on screen at once (MVAI; the owner chose layout 2 on 2026-11-16): full size, Verity left and Tristan right, a centred
headline and a glass band across the bottom (the `duet` scene), both name plates. A lesson marks these stretches with
"together": [[from, to], ...] (times as everywhere else).

While one presenter speaks inside a stretch, the other is generated *listening*: the same model and starter, a silent soundtrack, and a
prompt to listen, nod and react toward the speaker with the mouth closed. Listening takes are gated on framing and lighting exactly as
speaking takes are, and on one gate of their own, a still mouth:

  quiet mouth   fewer than 5% of frames with the lips open wider than 0.03 of the face height. Calibrated 2026-11-16 on the 36 approved
                takes of the reference lesson: while speaking the median frame opens 0.049-0.074; in the silent tail after a line the
                median is 0.001 (0.0003-0.041), though a few tails kept moving to 0.11, which is why the gate exists.

The edges gate (presenter.edges) applies as to speaking takes. The audio and lip-sync gates do not apply (there is no speech). Up to presenter.MAX_TAKES takes; a piece with no passing take is
reported, never passed off as good. Cost: the listener is generated for every speaking piece in a stretch, at the same rate.
"""
import json, math, re, subprocess
import numpy as np
from academy.lesson import presenter, W, H, FPS, LEAD, TAIL
from academy import presenter as P

QUIET = {"open": 0.03, "share": 0.05}


def stretches(L):
    on = L.cfg.get("together") or []
    if not on: return []
    from academy.spec import Times
    t = Times(L.cue, L.PS, L.T, L.DUR)
    return [(t(a, "together"), t(b, "together")) for a, b in on]


def names(L):
    return sorted({p["presenter"] for p in L.paras})


def listen_pieces(L):
    """For every visible speaking piece inside a together stretch: the other presenter listening, same start and length."""
    S = stretches(L); who = names(L)
    if not S or len(who) < 2: return []
    out = []
    for c in L.visible():
        if not any(a < c["end"] and b > c["start"] for a, b in S): continue
        sp = L.presenter_of(c); other = next(n for n in who if n != sp)
        out.append({**c, "id": "l" + c["id"], "presenter": other, "speaker": sp, "listen": True})
    return out


def silent_wav(L, c):
    dst = L.work / "chunks" / f"{c['id']}.wav"   # made every time: a copy restored from storage may have an earlier piece's length
    if True:
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", "anullsrc=r=48000:cl=mono", "-t", f"{c['len'] + 0.25 + TAIL:.3f}", "-c:a", "pcm_s16le", str(dst)], check=True)
    return dst


def listen_prompt(prof, speaker_side):
    toward = prof.get("pronoun", "their")
    side = "left (towards the right of the picture)" if speaker_side == "right" else "right (towards the left of the picture)"
    base = prof.get("listen_prompt") or (
        "@Image1 is the first frame and the only reference: animate exactly this image. Same person, same framing and size, seated, same plain flat light-grey "
        "studio wall filling the frame behind. Medium shot from the waist up for the whole clip: never a close-up, no zoom in, no zoom out. The background never "
        "changes: no room, no lamps, no doorway, no furniture. The person stays seated in the same place and never leaves the frame. @Audio1 is silence: nobody "
        "speaks in this clip. The person is listening to a colleague who is speaking, seated off to {pos} {side}. The mouth stays closed, or in a soft closed-lip "
        "smile, for the whole clip: no speaking, no lip movement, no mouthing words. Listening attentively and naturally: small nods of agreement, a warm smile "
        "now and then, glances toward the colleague on the {side_short} and back toward the camera, natural blinking, small relaxed hand movements close to the "
        "body. Photorealistic, real skin texture. Static locked-off camera on a tripod. No cuts, no music, no subtitles, no text.")
    return base.replace("{pos}", toward).replace("{side}", side).replace("{side_short}", side.split(" ")[0])


def gate_listen(take, prof):
    """framing and lighting as presenter.gate measures them, and the quiet-mouth gate; returns (passed, measurements, track)."""
    import cv2
    from academy.sync import mouth_series
    tr = P.track(take); rows, fps, w, h = tr; G = P.GATES
    seen = float(np.mean(~np.isnan(rows[:, 0]))); fh = float(np.nanmedian(rows[:, 2]) / h); peak = float(np.nanmax(rows[:, 2]) / h)
    m = {"seen": round(seen, 2), "face": round(fh, 3), "face_peak": round(peak, 3), "lighting_ok": True}
    if prof.get("face_luma"):   # the same measurement as presenter.gate
        cap = cv2.VideoCapture(str(take)); i = min(28, len(rows) - 1); cap.set(cv2.CAP_PROP_POS_FRAMES, i); okf, fr = cap.read()
        if okf and not np.isnan(rows[i, 0]):
            cx, cy, fhp = rows[i]; f = fr[int(cy - fhp * 0.22):int(cy + fhp * 0.3), int(cx - fhp * 0.28):int(cx + fhp * 0.28)]
            sx = fr.shape[1] / W; x0, x1 = [int(v * sx) for v in prof.get("wall_sample_x", [860, 1000])]
            wall = fr[int(60 * sx):int(330 * sx), x0:x1].reshape(-1, 3).mean(0)
            luma = float(cv2.cvtColor(f, cv2.COLOR_BGR2GRAY).mean() * (np.array(prof["wall_bgr"]) / wall).mean())
            m["face_luma"] = round(luma, 1); m["lighting_ok"] = bool(luma >= 0.85 * prof["face_luma"])
    mo, _ = mouth_series(str(take)); mo = mo[~np.isnan(mo)]
    m["mouth_open_share"] = round(float(np.mean(mo > QUIET["open"])) if len(mo) else 1.0, 3); m["mouth_p95"] = round(float(np.percentile(mo, 95)) if len(mo) else 1.0, 4)
    cy = rows[:, 1][~np.isnan(rows[:, 1])]; m["head_motion"] = round(float(np.std(cy) / (np.nanmedian(rows[:, 2]) or 1)), 3)   # reported, not gated: how much the head moves
    m["framing_ok"] = bool(seen >= G["seen"] and G["face_min"] <= fh <= G["face_max"] and peak <= G["face_peak"])
    m["quiet_ok"] = bool(m["mouth_open_share"] <= QUIET["share"])
    m["edges"] = P.edges(take, tr, prof); m["edges_ok"] = bool(max(m["edges"]["streak"].values()) <= P.EDGE_STREAK)
    return bool(m["framing_ok"] and m["lighting_ok"] and m["quiet_ok"] and m["edges_ok"]), m, tr


def _one_listen(L, c):
    from academy import hf
    import os
    cid = c["id"]; logf = L.work / "pres" / f"{cid}.json"; dst = L.work / "pres" / f"{cid}.mp4"
    if logf.exists() and dst.exists(): return f"{cid}: done"
    prof = presenter(c["presenter"]); wav = silent_wav(L, c); sp_side = presenter(c["speaker"]).get("side", "left")
    log, best = [], None
    for take in range(1, P.MAX_TAKES + 1):
        raw = L.work / "takes" / f"{cid}_t{take}.mp4"
        try:
            if not raw.exists():
                tag = f"{L.dir.name}|{cid}|t{take}" + os.environ.get("ACADEMY_TAG", "")
                done = {r["request_id"] for r in hf.ledger_rows() if r.get("status") in ("completed", "failed", "nsfw", "canceled")}
                prior = [r["request_id"] for r in hf.ledger_rows() if r.get("tag") == tag and r["request_id"] not in done]
                paid = [r["request_id"] for r in hf.ledger_rows() if r.get("tag") == tag and r.get("status") == "completed"]
                if paid and not prior: hf.download(hf.result_url(hf.result(paid[-1])), raw)
                else:
                    args = {"prompt": listen_prompt(prof, sp_side), "duration": P.duration_for(c), "resolution": "2K", "aspect_ratio": "16:9",
                            "image_urls": [hf.upload(prof["dir"] / prof["starter"])], "audio_urls": [hf.upload(wav)]}
                    rid = prior[-1] if prior else hf.submit(prof["video_model"], args, tag=tag)
                    hf.download(hf.result_url(hf.wait(rid)), raw)
            ok, m, tr = gate_listen(raw, prof); log.append({"take": take, "listen": True, **m, "ok": ok})
            if best is None or (m["quiet_ok"] and not best[2]): best = (raw, tr, m["quiet_ok"])
            if ok or take == P.MAX_TAKES:
                if not ok: raw, tr, _ = best
                P.reframe(raw, tr, prof, dst); logf.write_text(json.dumps(log, indent=1))
                return f"{cid}: {'ok' if ok else 'NO TAKE PASSED: best one used, needs a human look'} after {take} take(s)"
        except Exception as e:
            log.append({"take": take, "error": str(e)[:160]})
    logf.with_suffix(".failed.json").write_text(json.dumps(log, indent=1)); return f"{cid}: FAILED {log[-1]}"


def run_listen(L):
    from concurrent.futures import ThreadPoolExecutor
    todo = listen_pieces(L)
    if not todo: return []
    print(f"listening: {len(todo)} pieces", flush=True)
    with ThreadPoolExecutor(8) as ex:
        for msg in ex.map(lambda c: _one_listen(L, c), todo):
            if not msg.endswith("done"): print(msg, flush=True)
    return todo


def stitch(L):
    """One track per side, as stitch.run, with each side's listening clips placed where the other side speaks."""
    from academy import stitch as ST
    lp = listen_pieces(L); allc = L.visible()
    for sd, name in (("left", "presenter_track.mp4"), ("right", "presenter_track_right.mp4")):
        ch = [c for c in allc if presenter(L.presenter_of(c)).get("side", "left") == sd] + [c for c in lp if presenter(c["presenter"]).get("side", "left") == sd and (L.work / "pres" / f"{c['id']}.mp4").exists()]
        ch.sort(key=lambda c: c["start"])
        if ch: ST._track(L, ch, L.assets / name)


def patch(L, index, under):
    """The project's main page and plates for the together stretches: both tracks visible with the layout-2 masks, both name plates."""
    S = stretches(L)
    if not S: return index, under
    index = index.replace("mask-image:linear-gradient(90deg,#000 0%,#000 43%,transparent 52%)", "mask-image:linear-gradient(90deg,#000 0%,#000 var(--ma,43%),transparent var(--mb,52%))")
    index = index.replace("mask-image:linear-gradient(270deg,#000 0%,#000 43%,transparent 52%)", "mask-image:linear-gradient(270deg,#000 0%,#000 var(--ma,43%),transparent var(--mb,52%))")
    # a stretch starts with the piece that opens it: a piece starts a little before its paragraph, and the speaker change the kit fades at
    # (piece start - 0.25) must fall inside, or the presenter already on screen dips out and back in (relaunch part 3, 2026-11-16)
    S = [(min([a] + [c["start"] for c in L.visible() if c["start"] <= a + 0.05 < c["end"]]), b) for a, b in S]
    inside = lambda t: any(a - 0.3 <= t <= b + 0.05 for a, b in S)
    index = re.sub(r'mtl\.to\("#ptrack[LR]",\{opacity:[01],duration:\.4,ease:"power2\.inOut"\},([\d.]+)\);', lambda m: "" if inside(float(m.group(1))) else m.group(0), index)   # no speaker fades inside a stretch
    # the same face size side by side (the owner, 2026-11-16: "she's much larger than him"): each presenter is framed for a solo shot
    # (Verity's face 0.275 of the frame height, Tristan's 0.245), so in a stretch the smaller one is scaled up about the face, and the
    # mask is moved by the same amount so its edge stays where layout 2 puts it on screen.
    fr = {n: presenter(n)["framing"] for n in names(L)}; big = max(f["face_h"] for f in fr.values())
    grow = {}
    for n, f in fr.items():
        sd = "R" if presenter(n).get("side") == "right" else "L"; k = round(big / f["face_h"], 4)
        if k <= 1.001: continue
        ox = f["face_x"]; loc = (lambda x: ox + (x - ox) / k)
        ma, mb = ((1 - loc(1 - 0.36)) * 100, (1 - loc(1 - 0.47)) * 100) if sd == "R" else (loc(0.36) * 100, loc(0.47) * 100)
        grow[sd] = (k, f"{ox * 100:.2f}% {f['face_y'] * 100:.2f}%", f"{ma:.2f}%", f"{mb:.2f}%")
    # the masks' variables start at the solo values: unset, GSAP tweens them from 0% and the presenter on screen vanishes for a moment
    tw = "".join(f'mtl.set("#ptrack{sd}",{{"--ma":"43%","--mb":"52%"}},0);' for sd in ("L", "R"))
    tw += "".join(f'mtl.set("#ptrack{sd}",{{transformOrigin:"{g[1]}"}},0);' for sd, g in grow.items())
    for a, b in S:
        for sd in ("L", "R"):
            k, _, ma, mb = grow.get(sd, (1, None, "36%", "47%"))
            tw += f'mtl.to("#ptrack{sd}",{{opacity:1,scale:{k},"--ma":"{ma}","--mb":"{mb}",duration:.5,ease:"power2.inOut"}},{round(max(0, a - 0.25), 3)});'
        nxt = next((c for c in L.visible() if c["end"] > b + 0.05), None)   # after the stretch: one presenter again, the one who speaks next
        if not nxt: continue                                                # a stretch that runs to the end keeps both to the last frame
        keep = presenter(L.presenter_of(nxt)).get("side", "left")[0].upper()
        for sd in ("L", "R"):
            tw += f'mtl.to("#ptrack{sd}",{{opacity:{1 if sd == keep else 0},scale:1,"--ma":"43%","--mb":"52%",duration:.5,ease:"power2.inOut"}},{round(b - 0.25, 3)});'
    index = index.replace('window.__timelines["main"] = mtl;', tw + ' window.__timelines["main"] = mtl;')
    # both name plates through each stretch
    plates = ""; pjs = ""
    for k, (a, b) in enumerate(S):
        if b >= L.T["duration"] - 0.05: b = L.DUR   # to the end of the narration: the plates stay through the closing hold
        for n in names(L):
            pr = presenter(n); right = " right" if pr.get("side") == "right" else ""
            plates += f'<div id="npt{k}{n[0]}c" class="clip" data-start="{round(a, 3)}" data-duration="{round(b - a, 3)}" data-layout-ignore><div id="npt{k}{n[0]}" class="np{right}"><b>{pr["display_name"]}</b>{pr["plate"]}</div></div>'
    under = under.replace('<div id="root" data-composition-id="under" data-width="1920" data-height="1080">', '<div id="root" data-composition-id="under" data-width="1920" data-height="1080">' + plates)
    return index, under
