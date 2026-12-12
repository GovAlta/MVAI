"""Step 3: the presenter. One lip-synced clip per narration piece, accepted only if it passes every gate; then re-framed.

Gates on every take (a failed take is re-rolled, up to MAX_TAKES):
  framing   the face is found in at least 97% of frames and is neither too small nor a close-up
  audio     the take's own soundtrack is the audio we sent (correlation >= 0.93, offset <= 40 ms): the model sometimes re-voices
            the line, and then the lips follow its version and drift against ours
  lighting  the face, after the wall is matched to the presenter's tone, is at least 85% as bright as the presenter's `face_luma`
  lip-sync  SyncNet, in 2 s windows every 0.5 s over the spoken part: offset within 85 ms of lock and confidence >= 3 in every window
  edges     (MVAI, 2026-11-16) once re-framed, no streaks at the frame's edge: where the take's own edge comes into view on the
            presenter's half, the repeated edge row is nearly plain (luma std <= EDGE_STREAK; see edges())
  covers    (MVAI, 2026-11-16) the take lasts the whole piece and its 0.25 s lead: a clip made for shorter audio that starts
            with the same words passes the audio and lip-sync gates on the overlap, then runs out
An accepted take is re-framed so the face sits at the same place and size in every clip, and its wall is matched to one tone.
"""
import json, math, os, subprocess
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from academy.lesson import W, H, LEAD, presenter

MAX_TAKES = 4
EDGE_PX = 4                                   # MVAI: an edge in view by more than this is measured
EDGE_STREAK = 16.0                            # MVAI: the most spread a repeated edge row may have (luma std). Calibrated 2026-11-16 on 56 takes: clean edges 2.0-13.2; streaked 21-74 (2 of the 33 approved reference takes, w05 and w50, fail at the bottom)
GATES = {"seen": 0.97, "face_min": 0.13, "face_max": 0.34, "face_peak": 0.40, "audio_corr": 0.93, "audio_lag": 0.04, "drift": 0.085, "conf": 3.0}


def duration_for(c): return max(5, min(15, math.ceil(c["len"] + 1.7)))


def estimate(L):
    from academy import hf
    return round(sum(duration_for(c) * hf.RATES["minimax/h3/reference-to-video"] for c in L.visible()), 2)


def track(path):
    import cv2, mediapipe as mp
    from mediapipe.tasks import python as mpp
    from mediapipe.tasks.python import vision
    from academy.sync import MODEL
    opts = vision.FaceLandmarkerOptions(base_options=mpp.BaseOptions(model_asset_path=str(MODEL)), running_mode=vision.RunningMode.VIDEO, num_faces=1)
    cap = cv2.VideoCapture(str(path)); fps = cap.get(cv2.CAP_PROP_FPS); w = cap.get(3); h = cap.get(4); rows = []; i = 0
    with vision.FaceLandmarker.create_from_options(opts) as lm:
        while True:
            ok, fr = cap.read()
            if not ok: break
            r = lm.detect_for_video(mp.Image(image_format=mp.ImageFormat.SRGB, data=cv2.cvtColor(fr, cv2.COLOR_BGR2RGB)), int(i * 1000 / fps))
            if r.face_landmarks:
                f = r.face_landmarks[0]; rows.append(((f[10].x + f[152].x) / 2 * w, (f[10].y + f[152].y) / 2 * h, abs(f[152].y - f[10].y) * h))
            else: rows.append((np.nan,) * 3)
            i += 1
    return np.array(rows), fps, w, h


def smooth(x, n):
    x = np.where(np.isnan(x), np.nanmedian(x), x); k = np.hanning(2 * n + 1); k /= k.sum()
    return np.convolve(np.pad(x, n, mode="edge"), k, "valid")


def edges(take, tr, prof, step=10, zoom=1.0):
    """Streaks at the frame's edge after reframe. Where the warp pulls the take's own edge into view (often the top: the model seats
    the presenter a little lower than the starter), BORDER_REPLICATE repeats the edge row. Plain wall repeated is invisible; an edge
    row with hair, a shoulder or the desk in it becomes streaks. Measured on the presenter's half (x < 52% of the frame on the left,
    > 48% on the right: the masks are transparent beyond), every `step` frames: for each edge in view by more than EDGE_PX, the spread
    (luma std) of the repeated row. Returns {"px": {edge: worst px in view}, "streak": {edge: worst std}}."""
    import cv2
    rows, fps, w, h = tr; n = int(fps * 1.6); f = prof["framing"]; right = prof.get("side", "left") == "right"
    cx, cy, fh = smooth(rows[:, 0], n), smooth(rows[:, 1], n), smooth(rows[:, 2], n)
    s = f["face_h"] * H / fh * zoom; tx = f["face_x"] * W - s * cx; ty = f["face_y"] * H - s * cy   # zoom: MVAI edge repair, about the face
    X0, X1 = (0.48 * W, W) if right else (0, 0.52 * W)
    px = {"top": 0.0, "bottom": 0.0, "side": 0.0}; st = {"top": 0.0, "bottom": 0.0, "side": 0.0}
    cap = cv2.VideoCapture(str(take)); i = 0
    while True:
        ok, fr = cap.read()
        if not ok or i >= len(s): break
        if i % step == 0:
            g = cv2.cvtColor(fr, cv2.COLOR_BGR2GRAY).astype(np.float32)
            c0, c1 = [int(np.clip((x - tx[i]) / s[i], 0, w - 1)) for x in (X0, X1)]
            gaps = {"top": ty[i], "bottom": H - (ty[i] + s[i] * h),
                    "side": (X1 - (tx[i] + s[i] * w)) if right else (tx[i] - X0)}
            for e, v in gaps.items():
                if v <= EDGE_PX: continue
                px[e] = max(px[e], float(v))
                line = g[0, c0:c1 + 1] if e == "top" else g[-1, c0:c1 + 1] if e == "bottom" else g[:, -1 if right else 0]
                st[e] = max(st[e], float(line.std()))
        i += 1
    return {"px": {k: round(v, 1) for k, v in px.items()}, "streak": {k: round(v, 1) for k, v in st.items()}}


def gate(take, wav, speech_len, tr=None, prof=None):
    """Measure one take against the audio we sent. Returns (passed, measurements, track)."""
    from academy.sync import audio_lag
    from academy.syncnet import measure
    tr = tr or track(take); rows, fps, w, h = tr
    seen = float(np.mean(~np.isnan(rows[:, 0]))); fh = float(np.nanmedian(rows[:, 2]) / h); peak = float(np.nanmax(rows[:, 2]) / h)
    au = audio_lag(take, wav) or {"lag_s": 9, "corr": 0}
    sn = measure(take, audio=wav, win=2.0, hop=0.5)
    wins = [x for x in (sn["windows"] if sn else []) if x[0] + 2.0 <= speech_len + 0.6] or ([(0,) + sn["all"]] if sn else [])
    drift = max((abs(x[1] + 0.04) for x in wins), default=9.0); conf = min((x[2] for x in wins), default=0.0)
    m = {"seen": round(seen, 2), "face": round(fh, 3), "face_peak": round(peak, 3), "audio_corr": round(float(au["corr"]), 2), "audio_lag": round(float(au["lag_s"]), 3),
         "drift": round(float(drift), 3), "conf": round(float(conf), 1)}
    G = GATES
    m["lighting_ok"] = True
    if prof and prof.get("face_luma"):
        import cv2
        cap = cv2.VideoCapture(str(take)); cap.set(cv2.CAP_PROP_POS_FRAMES, min(28, len(rows) - 1)); okf, fr = cap.read(); i = min(28, len(rows) - 1)
        if okf and not np.isnan(rows[i, 0]):
            cx, cy, fhp = rows[i]; f = fr[int(cy - fhp * 0.22):int(cy + fhp * 0.3), int(cx - fhp * 0.28):int(cx + fhp * 0.28)]
            sx = fr.shape[1] / W; x0, x1 = [int(v * sx) for v in prof.get("wall_sample_x", [860, 1000])]
            wall = fr[int(60 * sx):int(330 * sx), x0:x1].reshape(-1, 3).mean(0)
            luma = float(cv2.cvtColor(f, cv2.COLOR_BGR2GRAY).mean() * (np.array(prof["wall_bgr"]) / wall).mean())
            m["face_luma"] = round(luma, 1); m["lighting_ok"] = bool(luma >= 0.85 * prof["face_luma"])
    m["framing_ok"] = bool(seen >= G["seen"] and G["face_min"] <= fh <= G["face_max"] and peak <= G["face_peak"])
    m["audio_ok"] = bool(m["audio_corr"] >= G["audio_corr"] and abs(m["audio_lag"]) <= G["audio_lag"])
    m["sync_ok"] = bool(drift <= G["drift"] and conf >= G["conf"])
    m["take_s"] = round(len(rows) / fps, 2); m["covers_ok"] = bool(m["take_s"] >= speech_len + 0.25)   # MVAI: the take lasts the whole piece (lead 0.25 s)
    if prof and prof.get("framing"): m["edges"] = edges(take, tr, prof); m["edges_ok"] = bool(max(m["edges"]["streak"].values()) <= EDGE_STREAK)
    return bool(m["framing_ok"] and m["audio_ok"] and m["sync_ok"] and m["lighting_ok"] and m.get("edges_ok", True) and m["covers_ok"]), m, tr


def reframe(src, tr, prof, dst, zoom=1.0):
    """Same face position and size in every clip (slow drift and zoom removed, head movement kept), native frame rate, wall tone matched."""
    import cv2
    rows, fps, w, h = tr; n = int(fps * 1.6); f = prof["framing"]
    cx, cy, fh = smooth(rows[:, 0], n), smooth(rows[:, 1], n), smooth(rows[:, 2], n)
    cap = cv2.VideoCapture(str(src)); frames = []
    for i in range(len(cx)):
        ok, fr = cap.read()
        if not ok: break
        s = f["face_h"] * H / fh[i] * zoom; M = np.float32([[s, 0, f["face_x"] * W - s * cx[i]], [0, s, f["face_y"] * H - s * cy[i]]])
        frames.append(cv2.warpAffine(fr, M, (W, H), flags=cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REPLICATE))
    x0, x1 = prof.get("wall_sample_x", [860, 1000])          # a strip of plain wall beside the presenter
    k = min(28, len(frames) - 1)
    # MVAI: only wall the take really shows. When the warp pulls the frame's edge into view, BORDER_REPLICATE fills it with streaks of the
    # edge row; a strip measured on those washed Tristan out in relaunch part 1 w11 (2026-11-16). Then the strip is
    # measured where the gate measures it, on the take itself.
    s = f["face_h"] * H / fh[k] * zoom; Mk = np.float32([[s, 0, f["face_x"] * W - s * cx[k]], [0, s, f["face_y"] * H - s * cy[k]]])
    inside = cv2.warpAffine(np.ones((int(h), int(w)), np.uint8), Mk, (W, H), flags=cv2.INTER_NEAREST, borderMode=cv2.BORDER_CONSTANT, borderValue=0)[60:330, x0:x1] > 0
    if inside.mean() >= 0.3: wall = frames[k][60:330, x0:x1][inside].reshape(-1, 3).mean(0)
    else:
        cap = cv2.VideoCapture(str(src)); cap.set(cv2.CAP_PROP_POS_FRAMES, k); _, fr = cap.read(); sx = fr.shape[1] / W
        wall = fr[int(60 * sx):int(330 * sx), int(x0 * sx):int(x1 * sx)].reshape(-1, 3).mean(0)
    g = np.array(prof["wall_bgr"]) / wall
    ff = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", str(fps), "-i", "-",
                           "-c:v", "libx264", "-crf", "14", "-preset", "medium", "-g", "12", "-pix_fmt", "yuv420p", str(dst)], stdin=subprocess.PIPE)
    for fr in frames: ff.stdin.write(np.clip(fr.astype(np.float32) * g, 0, 255).astype(np.uint8).tobytes())
    ff.stdin.close(); ff.wait()


def edge_zoom(m, prof):
    """MVAI: the zoom about the face that takes every streaked edge out of view (1.0 when none streaks)."""
    f = prof["framing"]; fx, fy = f["face_x"] * W, f["face_y"] * H; right = prof.get("side", "left") == "right"; z = 1.0
    for e, v in m["edges"]["px"].items():
        if v <= EDGE_PX or m["edges"]["streak"][e] <= EDGE_STREAK: continue
        z = max(z, fy / max(1.0, fy - v) if e == "top" else (H - fy) / max(1.0, H - fy - v) if e == "bottom" else ((W - fx) / max(1.0, W - fx - v) if right else fx / max(1.0, fx - v)))
    return round(z * 1.005, 4) if z > 1.0 else 1.0


def judge(take, tr, m, prof, o, final=False):
    """MVAI: the gates' verdict on a take, with the repairs and review passes a lesson asked for (mvai_opts). Returns (ok, flag, zoom).
    A take whose audio match or offset fails never passes here, in any mode."""
    from academy import mvai_opts as MO
    if m.get("ok_gates"): return True, None, 1.0
    rest = m["framing_ok"] and m["audio_ok"] and m["lighting_ok"] and m["covers_ok"]
    if not m["audio_ok"]: return False, None, 1.0
    limit = o["auto_fix_edge_px"] if (o.get("auto_fix_edge_px_set") or final) else 0
    if rest and m["sync_ok"] and m.get("edges_ok") is False and limit > 0:
        streaked = [v for e, v in m["edges"]["px"].items() if m["edges"]["streak"][e] > EDGE_STREAK]
        z = edge_zoom(m, prof)
        if streaked and max(streaked) <= limit and z <= MO.EDGE_ZOOM_MAX and prof["framing"]["face_h"] * z <= GATES["face_max"]:
            e2 = edges(take, tr, prof, zoom=z); m["edges_fixed"] = e2; m["zoom"] = z
            if max(e2["streak"].values()) <= EDGE_STREAK: return True, "auto_fixed_edge", z
    if final and o["gate_mode"] == "review" and rest and m.get("edges_ok", True) and not m["sync_ok"] and m["conf"] >= MO.REVIEW_CONF and m["drift"] <= GATES["drift"]:
        return True, "needs_review_lipsync", 1.0
    return False, None, 1.0


def failed_gates(m):
    return [g for g in ("framing", "audio", "sync", "lighting", "edges", "covers") if m.get(f"{g}_ok") is False]


def neighbours(L, c):
    vis = L.visible(); i = next((k for k, x in enumerate(vis) if x["id"] == c["id"]), None)
    if i is None: return None, None
    p = vis[i - 1] if i > 0 and L.presenter_of(vis[i - 1]) == L.presenter_of(c) else None
    n = vis[i + 1] if i + 1 < len(vis) else None
    return p, n


def start_image(L, c, prof, attempt, o):
    """MVAI pose_continuity: the picture a take starts from, and what it is ("starter" or "previous:<id>@<s>")."""
    from academy import mvai_opts as MO, mvai_pose as MP
    p, _ = neighbours(L, c)
    if o["pose_continuity"] == "previous" and p is not None and attempt <= MO.CONTINUITY_TAKES:
        lg = MP._log(L, p["id"]); acc, _ = MP.accepted(lg); raw = L.work / "takes" / f"{p['id']}_t{acc}.mp4" if acc else None
        if raw is not None and raw.exists():
            import cv2
            fps = cv2.VideoCapture(str(raw)).get(cv2.CAP_PROP_FPS) or 24; i = int(round((c["start"] - p["start"] + LEAD) * fps))
            fr = MP.frame_at(raw, i)
            if fr is not None:
                png = L.work / "takes" / f"{c['id']}_start_{p['id']}_t{acc}.png"; cv2.imwrite(str(png), fr)
                return png, f"previous:{p['id']}_t{acc}@{i / fps:.2f}s"
    return prof["dir"] / prof["starter"], "starter"


def one_take(L, c, take, prof, wav, text, o, attempt=None):
    """Generate (or fetch, or reuse) take number `take` of piece c and gate it. Returns its log entry and track."""
    from academy import hf, mvai_pose as MP
    cid = c["id"]; raw = L.work / "takes" / f"{cid}_t{take}.mp4"; image = None
    if not raw.exists():
        tag = f"{L.dir.name}|{cid}|t{take}" + os.environ.get("ACADEMY_TAG", "")      # MVAI adds the narration's hash: a request is resumed only for the audio it was made from
        done = {r["request_id"] for r in hf.ledger_rows() if r.get("status") in ("completed", "failed", "nsfw", "canceled")}
        prior = [r["request_id"] for r in hf.ledger_rows() if r.get("tag") == tag and r["request_id"] not in done]
        paid = [r["request_id"] for r in hf.ledger_rows() if r.get("tag") == tag and r.get("status") == "completed"]
        if paid and not prior: hf.download(hf.result_url(hf.result(paid[-1])), raw)   # MVAI: paid and finished, but its file was lost with a machine: fetch it again
        else:
            img, image = start_image(L, c, prof, attempt or take, o)
            args = {"prompt": prof["prompt"].replace("{text}", text), "duration": duration_for(c), "resolution": "2K", "aspect_ratio": "16:9",
                    "image_urls": [hf.upload(img)], "audio_urls": [hf.upload(wav)]}
            rid = prior[-1] if prior else hf.submit(prof["video_model"], args, tag=tag)     # resume a request an interrupted run already paid for
            hf.download(hf.result_url(hf.wait(rid)), raw)
    ok, m, tr = gate(raw, wav, c["len"], prof=prof); m["ok_gates"] = ok
    ok, flag, z = judge(raw, tr, m, prof, o)
    e = {"take": take, **m, "ok": ok, "failed": failed_gates(m)}
    if image: e["image"] = image
    if flag: e["flag"] = flag; e["zoom"] = z
    _, n = neighbours(L, c)
    try: e["pose"] = MP.take_pose(raw, tr, prof, c, n, z); e["pose"]["next_start"] = n["start"] if n else None
    except Exception as x: e["pose_error"] = str(x)[:120]
    return e, tr


def _one(L, c, first=1, last=None, keep_going=None, o=None):
    """Takes first..last of piece c until one passes (or keep_going(entry) says to go on). The accepted take is re-framed into
    pres/<id>.mp4 and every take's gates, flags and pose go in pres/<id>.json. A retake (first > 1) adds to the log already there."""
    from academy import mvai_opts as MO
    o = o or MO.opts(L.cfg); last = o["max_takes"] if last is None else last   # MVAI: last < first (a retake of 0 new takes) judges the takes made
    cid = c["id"]; logf = L.work / "pres" / f"{cid}.json"; dst = L.work / "pres" / f"{cid}.mp4"
    if first == 1 and logf.exists() and dst.exists(): return f"{cid}: done"
    prof = presenter(L.presenter_of(c)); wav = L.work / "chunks" / f"{cid}.wav"
    from academy.lesson import said
    text = said([w["w"] for w in L.T["words"] if c["start"] - 0.05 <= w["s"] < c["end"] - 0.05])
    log = json.loads(logf.read_text()) if first > 1 and logf.exists() else []
    tracks = {}
    for take in range(first, last + 1):
        try:
            e, tr = one_take(L, c, take, prof, wav, text, o, attempt=take - first + 1); log.append(e); tracks[take] = tr
            if e["ok"] and not (keep_going and keep_going(e)):
                reframe(L.work / "takes" / f"{cid}_t{take}.mp4", tr, prof, dst, zoom=e.get("zoom", 1.0)); logf.write_text(json.dumps(log, indent=1))
                return f"{cid}: ok after {take} take(s)" + (f" ({e['flag']})" if e.get("flag") else "")
        except Exception as x:
            log.append({"take": take, "error": str(x)[:160]})
    # no take was enough: a pass we went on past (a retake looking for a better seam), a review pass, or the best one for a person to look at
    good = [e for e in log if e.get("ok")]
    if not good:
        for e in [e for e in log if "take" in e and not e.get("error") and not e.get("ok")]:
            raw = L.work / "takes" / f"{cid}_t{e['take']}.mp4"
            if not raw.exists(): continue
            tr = tracks.get(e["take"]) or track(raw); ok, flag, z = judge(raw, tr, e, prof, o, final=True)
            if ok: e.update(ok=True, flag=flag, zoom=z); good.append(e); tracks[e["take"]] = tr
    if good:
        pick = min(good, key=lambda e: (e.get("flag") is not None, -e.get("conf", 0)))
        raw = L.work / "takes" / f"{cid}_t{pick['take']}.mp4"; tr = tracks.get(pick["take"]) or track(raw)
        reframe(raw, tr, prof, dst, zoom=pick.get("zoom", 1.0)); log.append({**pick, "chosen": pick["take"]}); logf.write_text(json.dumps(log, indent=1))
        return f"{cid}: {pick.get('flag') or 'ok'}, take {pick['take']}"
    real = [e for e in log if "take" in e and not e.get("error") and (L.work / "takes" / f"{cid}_t{e['take']}.mp4").exists()]
    if real:   # as before: the best take (audio and lip-sync first) is used and the piece is listed for review
        pick = next((e for e in real if e.get("audio_ok") and e.get("sync_ok")), real[0]); raw = L.work / "takes" / f"{cid}_t{pick['take']}.mp4"
        reframe(raw, tracks.get(pick["take"]) or track(raw), prof, dst); log.append({**pick, "chosen": pick["take"]}); logf.write_text(json.dumps(log, indent=1))
        return f"{cid}: NO TAKE PASSED: best one used, needs a human look"
    logf.with_suffix(".failed.json").write_text(json.dumps(log, indent=1)); return f"{cid}: FAILED {log[-1] if log else 'no take'}"


def run(L, dry=False):
    from academy import hf, mvai_opts as MO
    todo = L.visible(); o = MO.opts(L.cfg)
    print(f"presenter: {len(todo)} of {len(L.T['chunks'])} pieces are on screen; estimate ${estimate(L):.2f} before re-rolls; spent so far ${hf.spent():.2f} of ${hf.BUDGET_USD:.0f}")
    if dry: return
    if o["pose_continuity"] == "previous":   # a piece starts from the previous piece's chosen take: each presenter's run of pieces in order
        chains, cur = [], []
        for c in todo:
            if cur and L.presenter_of(cur[-1]) != L.presenter_of(c): chains.append(cur); cur = []
            cur.append(c)
        if cur: chains.append(cur)
        work = lambda ch: [_one(L, c) for c in ch]
        with ThreadPoolExecutor(8) as ex:
            for msgs in ex.map(work, chains):
                for msg in msgs:
                    if not msg.endswith("done"): print(msg, flush=True)
    else:
        with ThreadPoolExecutor(8) as ex:
            for msg in ex.map(lambda c: _one(L, c), todo):
                if not msg.endswith("done"): print(msg, flush=True)
    bad = [c["id"] for c in todo if not (L.work / "pres" / f"{c['id']}.mp4").exists()]
    print("presenter: all pieces ready" if not bad else f"presenter: MISSING {bad}")