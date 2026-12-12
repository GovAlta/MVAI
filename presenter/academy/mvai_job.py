"""MVAI's entry to the presenter track: one lesson folder per job (<job>/lesson), run in two phases with a stop between them.

  python -m academy.mvai_job <lesson-dir> prepare   no Higgsfield spending: narration (official voices) and word timing, the pieces,
                                                    the plan and its cost estimate, still presenter tracks (each presenter's starter
                                                    image at its framing, so the layout can be seen and checked before any lip-sync),
                                                    the graphics build and the HyperFrames check. MVAI then waits for the owner to
                                                    approve the narration and a budget.
  python -m academy.mvai_job <lesson-dir> produce   the paid phase: lip-sync with gates and re-rolls under the approved budget
                                                    (ACADEMY_BUDGET_USD, ledger in ACADEMY_WORK), stitch, build, check, render the
                                                    film at 1080p60, validate.
  python -m academy.mvai_job <lesson-dir> retone    re-frame and re-tone the accepted takes with the presenters' current profiles, then render
  python -m academy.mvai_job <lesson-dir> render    stitch (or still tracks), build, check, render, validate, without generating
                                                    (a preview with stills, or a re-render after a spec change that kept the narration)

Progress: "STAGE <key> <pct> <detail>" lines; the last line is a JSON summary. Every piece's gate log is in work/pres/<id>.json; a piece
whose takes all failed a gate is listed under "needs_review" (never passed off as good), and a piece with no usable take under "missing".
"""
import json, os, pathlib, subprocess, sys, time
import numpy as np
from academy.lesson import Lesson, presenter, W, H, FPS

HF = [os.environ["ACADEMY_HF_BIN"]] if os.environ.get("ACADEMY_HF_BIN") else ["npx", "--yes", "hyperframes@0.9.49"]
# HyperFrames reports usage to PostHog (US) unless told not to: MVAI always opts out, and never checks for updates (the version is pinned)
for k in ("HYPERFRAMES_NO_TELEMETRY", "DO_NOT_TRACK", "HYPERFRAMES_NO_UPDATE_CHECK"): os.environ.setdefault(k, "1")


def pieces_sig(L):
    """The narration master and its pieces: what a clip was made from."""
    import hashlib
    h = hashlib.sha256((L.work / "vo/master.wav").read_bytes()); h.update(json.dumps(L.T["chunks"]).encode())
    if int(L.cfg.get("level") or 1) != 1: h.update(f"level {L.cfg['level']}".encode())   # MVAI: a level's look is part of what a clip was made from
    return h.hexdigest()[:16]


def piece_keys(L, level=None):
    """Each piece's place, audio and look (id -> start, length, sha256 of its cut wav, level): what decides whether a clip still fits
    after a change. `level`: the Academy level the clips were made for (work/level.txt; default the lesson's)."""
    import hashlib
    try: chunks = json.loads((L.work / "timing.json").read_text())["chunks"]
    except (OSError, ValueError, KeyError): return {}
    lv = int(level if level is not None else (L.cfg.get("level") or 1)); out = {}
    for c in chunks:
        f = L.work / "chunks" / f"{c['id']}.wav"
        if f.exists(): out[c["id"]] = (c["start"], c["len"], hashlib.sha256(f.read_bytes()).hexdigest(), lv)
    return out


def supersede(L, old, before):
    """Move aside the clips (gate log, accepted clip, takes) of every piece whose start, length or audio changed, and the listening
    clips that go with them; pieces with the same audio keep theirs. Moved files go to work/superseded/<old narration hash>."""
    import shutil
    now = piece_keys(L); keep = {i for i, k in now.items() if before.get(i) == k}
    dst = L.work / "superseded" / old; moved = set()
    for sub in ("pres", "pres/edge-failed", "takes"):
        for f in sorted((L.work / sub).glob("*")) if (L.work / sub).is_dir() else []:
            if not f.is_file(): continue
            pid = f.name.split(".")[0].split("_t")[0]; base = pid[1:] if pid.startswith("l") else pid
            if base in keep: continue
            (dst / sub).mkdir(parents=True, exist_ok=True); shutil.move(str(f), str(dst / sub / f.name)); moved.add(pid)
    for f in (L.work / "chunks").glob("l*.wav"):   # silent tracks of listening clips are made once per length: remake them for changed pieces
        if f.stem[1:] not in keep: f.unlink()
    return {"kept": sorted(keep), "moved": sorted(moved), "to": f"work/superseded/{old}"}


def drop_superseded(L):
    """The bucket is only ever added to, so a clip moved aside by supersede() comes back with the next pull. Remove every clip in
    pres/ and takes/ that is byte-for-byte a file of the same name under work/superseded/: it was made for audio that changed."""
    import hashlib
    sha = lambda f: hashlib.sha256(f.read_bytes()).hexdigest()
    olds = [d for d in (L.work / "superseded").glob("*") if d.is_dir()] if (L.work / "superseded").is_dir() else []
    n = 0
    for sub in ("pres", "pres/edge-failed", "takes"):
        for f in sorted((L.work / sub).glob("*")) if (L.work / sub).is_dir() else []:
            if not f.is_file(): continue
            for d in olds:
                g = d / sub / f.name
                if g.is_file() and g.stat().st_size == f.stat().st_size and sha(g) == sha(f):
                    f.unlink(); n += 1
                    if sub == "takes":   # an accepted clip re-framed from this take was made for the earlier audio too
                        pid, k = f.stem.rsplit("_t", 1); logf = L.work / "pres" / f"{pid}.json"
                        try: last = json.loads(logf.read_text())[-1]; acc = last["take"] if isinstance(last, dict) else last[0]
                        except (OSError, ValueError, KeyError, IndexError): acc = None
                        if str(acc) == k:
                            for x in (logf, logf.with_suffix(".mp4")):
                                if x.exists(): x.unlink(); n += 1
                    break
    return n


def say(key, pct, detail=""): print(f"STAGE {key} {pct:.0f} {detail}", flush=True)


def still_tracks(L):
    """Preview presenter tracks: each side holds its presenter's starter image, scaled and shifted so the face sits at the presenter's
    framing (the same face measure and affine transform as presenter.reframe), wall matched to its tone."""
    import cv2, mediapipe as mp
    from mediapipe.tasks import python as mpp
    from mediapipe.tasks.python import vision
    from academy.sync import MODEL
    sides = {}
    for p in L.paras: pr = presenter(p["presenter"]); sides.setdefault(pr.get("side", "left"), pr)
    opts = vision.FaceLandmarkerOptions(base_options=mpp.BaseOptions(model_asset_path=str(MODEL)), running_mode=vision.RunningMode.IMAGE, num_faces=1)
    out = {}
    with vision.FaceLandmarker.create_from_options(opts) as lm:
        for side, pr in sides.items():
            img = cv2.imread(str(pr["dir"] / pr["starter"])); h, w = img.shape[:2]
            r = lm.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=cv2.cvtColor(img, cv2.COLOR_BGR2RGB)))
            if not r.face_landmarks: raise SystemExit(f"still track: no face found in {pr['starter']} ({pr['display_name']})")
            f = r.face_landmarks[0]; cx, cy, fh = (f[10].x + f[152].x) / 2 * w, (f[10].y + f[152].y) / 2 * h, abs(f[152].y - f[10].y) * h
            g = pr["framing"]; s = g["face_h"] * H / fh
            fr = cv2.warpAffine(img, np.float32([[s, 0, g["face_x"] * W - s * cx], [0, s, g["face_y"] * H - s * cy]]), (W, H), flags=cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REPLICATE)
            x0, x1 = pr.get("wall_sample_x", [860, 1000]); gain = np.array(pr["wall_bgr"]) / fr[60:330, x0:x1].reshape(-1, 3).mean(0)
            fr = np.clip(fr.astype(np.float32) * gain, 0, 255).astype(np.uint8)
            png = L.work / f"still_{side}.png"; cv2.imwrite(str(png), fr)
            dst = L.assets / ("presenter_track.mp4" if side == "left" else "presenter_track_right.mp4")
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-loop", "1", "-framerate", str(FPS), "-i", str(png), "-t", f"{L.DUR:.3f}", "-c:v", "libx264", "-tune", "stillimage",
                            "-crf", "18", "-pix_fmt", "yuv420p", "-g", "60", str(dst)], check=True)
            out[side] = dst.name
    return out


def check(L):
    r = subprocess.run([*HF, "check", "--json"], cwd=L.film, capture_output=True, text=True); t = r.stdout
    try: d = json.loads(t[t.index("{"):])
    except ValueError: return False, [f"HyperFrames check gave no report: {(r.stderr or t)[-300:]}"]
    errs, contrast = [], []
    def walk(o):
        if isinstance(o, dict):
            if str(o.get("code", "")).startswith("contrast"):
                contrast.append({k: o.get(k) for k in ("severity", "text", "ratio", "requiredRatio", "time")}); return
            if o.get("severity") == "error": errs.append(f"{o.get('code')}: {str(o.get('message'))[:200]}"); return
            for v in o.values(): walk(v)
        elif isinstance(o, list):
            for v in o: walk(v)
    walk(d)
    # Contrast is reported, not blocking: the approved design puts teal accent words (#0c8f89) over the drifting teal patch, and the
    # bundle's own approved duo film fails WCAG AA there in the same places (1.64:1 on "Verity"). Changing it is the owner's decision.
    return not errs, errs[:12], contrast


def cue_report(L):
    """Every word cue of the scenes, resolved against the word timings: when it fires and on which word, before anything is paid."""
    from academy.spec import Times
    t = Times(L.cue, L.PS, L.T, L.DUR); out = []
    def walk(o, where):
        if isinstance(o, dict):
            for k, v in o.items():
                if k in ("cue", "at", "from", "to") and isinstance(v, str) and ":" in v:
                    try:
                        import re as _re
                        x = t(v, k); m = _re.match(r"\s*(\d+):([^+\-]+?)\s*(?:[+-]|$)", v)
                        if m:   # the word the cue names, as heard (its nth time with "#n")
                            wd, nth = (m.group(2).split("#") + ["1"])[:2]; ws = L.cue(int(m.group(1)), wd, int(nth) - 1)
                            w = min((w for w in L.T["words"] if w["p"] == int(m.group(1))), key=lambda w: abs(w["s"] - ws))
                        else: w = min(L.T["words"], key=lambda w: abs(w["s"] - x))
                        out.append({"scene": where, "field": k, "cue": v, "t": round(x, 3), "word": w.get("a") or w["w"], "word_s": w["s"], "lead_s": round(w["s"] - x, 3),
                                    **({"warning": "fires before the film starts"} if x < 0 else {})})
                    except (Exception, SystemExit) as e: out.append({"scene": where, "field": k, "cue": v, "error": str(e)[:200]})   # an unheard cue word: the build check reports it as an error
                else: walk(v, where)
        elif isinstance(o, list):
            for v in o: walk(v, where)
    for i, sc in enumerate(L.cfg.get("scenes") or []): walk(sc, sc.get("id") or f"scene {i + 1}")
    return out


HF_BALANCE_NOTE = ("not reported: the Higgsfield SDK MVAI uses (higgsfield-client 0.2.0) has no balance or credit call, and the request results "
                   "carry no balance; spend is counted from MVAI's own ledger (spent_usd)")


def flagged(L):
    """Pieces that went through on a review pass or an edge repair, with their gate numbers and time range, for a person to check."""
    from academy import mvai_pose as MP
    out = []
    for c in L.visible():
        lg = MP._log(L, c["id"]); acc, ok = MP.accepted(lg)
        e = next((x for x in reversed(lg or []) if isinstance(x, dict) and x.get("take") == acc), None)
        if e and e.get("flag"):
            out.append({"id": c["id"], "flag": e["flag"], "take": acc, "start": c["start"], "end": c["end"], "presenter": L.presenter_of(c),
                        "gates": {k: e.get(k) for k in ("audio_corr", "audio_lag", "drift", "conf", "face", "face_peak", "face_luma", "edges", "edges_fixed", "zoom")}})
    return out


def seams_step(L, o, only=None):
    """Choose takes by their seams; with seam_check "retake", give a failing seam's more-drifted piece another take while it has some."""
    from academy import mvai_pose as MP, presenter as P
    res = MP.select(L, o["seam"], only=only)
    if o["seam_check"] != "retake": return res
    tried = set()
    for _ in range(12):
        bad = [s for s in res["seams"] if not s.get("ok") and (only is None or s["from"] in only or s["to"] in only)]
        if not bad: break
        s = bad[0]; vis = {c["id"]: c for c in L.visible()}
        def drift_of(cid, end):
            lg = MP._log(L, cid); acc, _ = MP.accepted(lg); e = next((x for x in lg if isinstance(x, dict) and x.get("take") == acc), {})
            pz = e.get("pose") or {}; a, b = pz.get("first"), pz.get("last")
            return MP.cost(MP.seam(a, b)) if a and b else 0.0
        cid = max((s["from"], s["to"]), key=lambda x: drift_of(x, x == s["from"]))
        lg = MP._log(L, cid) or []; n = max([e.get("take", 0) for e in lg if isinstance(e, dict)] + [0])
        if n >= o["max_takes"] or (cid, n) in tried: break
        tried.add((cid, n)); say("presenter", 95, f"seam at {s['at']:.2f} s ({s['from']} to {s['to']}): another take of {cid}")
        P._one(L, vis[cid], first=n + 1, last=n + 1, o=o); res = MP.select(L, o["seam"], only=only)
    return res


def retake(L, req, o):
    """New takes for named pieces only (MVAI, 2026-11-19): up to max_new_takes each, numbered after the takes already paid for; every
    other piece keeps its chosen take. A new take that passes is kept looking further only while its seams fail (reason "pose"); then
    the piece's take is chosen among all its passing takes, old and new, by its seams."""
    from academy import mvai_pose as MP, presenter as P
    vis = {c["id"]: c for c in L.visible()}; ids = [x.split(":", 1)[1] if ":" in x else x for x in req["pieces"] if ":" not in x or x.split(":", 1)[0] == L.dir.name]
    unknown = [x for x in ids if x not in vis]
    if unknown: raise SystemExit(f"retake: no piece {unknown} on screen in {L.dir.name} (pieces: {', '.join(vis)})")
    n_new = int(req.get("max_new_takes", 4)); th = o["seam"]; out = {}
    say("presenter", 3, "measuring the presenter's pose at every cut (no generation)")
    before = MP.select(L, th, only=set())["seams"]   # poses of the takes made before (older logs have none); nothing is re-chosen
    for cid in ids:
        c = vis[cid]; lg = MP._log(L, cid) or []; n = max([e.get("take", 0) for e in lg if isinstance(e, dict)] + [0])
        p, nx = P.neighbours(L, c)
        def seam_ok(e, c=c, p=p, nx=nx):
            pz = e.get("pose") or {}; ok = True
            for a, b, ours in ((p, c, "first"), (c, nx, "last")):
                if a is None or b is None or L.presenter_of(a) != L.presenter_of(b): continue
                other = b if ours == "last" else a; olg = MP._log(L, other["id"]); acc, _ = MP.accepted(olg)
                oe = next((x for x in olg if isinstance(x, dict) and x.get("take") == acc), {}); MP.ensure_pose(L, other, P.neighbours(L, other)[1], oe)
                d = MP.seam((oe.get("pose") or {}).get("last"), pz.get("first"), th) if ours == "first" else MP.seam(pz.get("last"), (oe.get("pose") or {}).get("first"), th)
                ok = ok and d.get("ok", False)
            return ok
        keep = (lambda e: not seam_ok(e)) if req.get("reason", "pose") == "pose" else None
        msg = P._one(L, c, first=n + 1, last=n + n_new, keep_going=keep, o=o)
        out[cid] = {"message": msg, "takes_before": n, "seams_before": [s for s in before if cid in (s["from"], s["to"])]}
    res = MP.select(L, th, only=set(ids))
    for cid in ids: out[cid]["seams_after"] = [s for s in res["seams"] if cid in (s["from"], s["to"])]
    return out, res


def plan_summary(L):
    from academy import presenter as P, hf, mvai_together as MT, mvai_opts as MO
    vis = L.visible(); on = sum(b - a for a, b in L.segments()); lp = MT.listen_pieces(L)
    secs = sum(P.duration_for(c) for c in vis) + sum(P.duration_for(c) for c in lp)
    est = round(P.estimate(L) + sum(P.duration_for(c) * hf.RATES["minimax/h3/reference-to-video"] for c in lp), 2)
    todo = [c for c in vis + lp if not ((L.work / "pres" / f"{c['id']}.json").exists() and (L.work / "pres" / f"{c['id']}.mp4").exists())]
    rate = hf.RATES["minimax/h3/reference-to-video"]; made = {c["id"] for c in todo}
    from academy.lesson import said as _said
    said = lambda c: _said([w["w"] for w in L.T["words"] if c["start"] - 0.05 <= w["s"] < c["end"] - 0.05])
    detail = [{"id": c["id"], "presenter": c.get("presenter") or L.presenter_of(c), "listening": bool(c.get("listen")), "start": c["start"], "end": c["end"], "len": c["len"],
               "generate_s": P.duration_for(c), "est_usd": round(P.duration_for(c) * rate, 2), "to_make": c["id"] in made, "text": "" if c.get("listen") else said(c)} for c in vis + lp]
    new = round(sum(P.duration_for(c) * hf.RATES["minimax/h3/reference-to-video"] for c in todo), 2)   # pieces with no accepted clip yet
    return {"pieces": len(L.T["chunks"]), "on_screen": len(vis), "to_make": [c["id"] for c in todo], "estimate_to_make_usd": new, "listening": len(lp), "together_seconds": round(sum(b - a for a, b in MT.stretches(L)), 1),
            "presenter_seconds": round(on, 1), "generated_seconds": secs, "estimate_usd": est, "estimate_with_rerolls_usd": round(est * 46 / 36, 2),
            "by_presenter": {n: sum(1 for c in vis if L.presenter_of(c) == n) for n in sorted({L.presenter_of(c) for c in vis})},
            "longest_piece": max((c["len"] for c in L.T["chunks"]), default=0), "piece_list": detail, "cues": cue_report(L),
            "long_sentences": L.T.get("long_sentences", []), "options": {k: v for k, v in MO.opts(L.cfg).items() if k != "auto_fix_edge_px_set"},
            "higgsfield_balance_usd": None, "higgsfield_balance_note": HF_BALANCE_NOTE}


def build_and_check(L, stage="graphics"):
    from academy import kit
    say(stage, 10, "building the glass scenes"); kit.build(L)
    say(stage, 60, "HyperFrames check"); ok, errs, contrast = check(L)
    say(stage, 100, ("check passed" if ok else f"check: {len(errs)} error(s)") + (f" · {len(contrast)} contrast finding(s)" if contrast else ""))
    return ok, errs, contrast


def render(L):
    say("render", 1, "HyperFrames 1080p60 (the whole film in one pass)")
    out = L.dir / "out/lesson.mp4"; t0 = time.time()
    p = subprocess.Popen([*HF, "render", "--fps", "60", "--quality", "standard", "-o", str(out)], cwd=L.film, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    import re
    for line in p.stdout:
        m = re.search(r"(\d{1,3}(?:\.\d+)?)\s*%", line)
        if m: say("render", min(99, float(m.group(1))), line.strip()[:120])
    if p.wait() != 0 or not out.exists(): raise SystemExit(f"render failed (exit {p.returncode})")
    say("render", 100, f"{out.stat().st_size / 1e6:.0f} MB in {time.time() - t0:.0f} s")
    return out


def validate(L):
    from academy import validate as V
    say("validate", 10, "presenter leaks and card entrances")
    ok, res = V.run(L, edges=[tuple(e) for e in L.cfg.get("validate_edges", [])])
    on = sorted(L.segments()); always = bool(on) and on[0][0] <= 0.05 and all(on[i + 1][0] - on[i][1] <= 0.05 for i in range(len(on) - 1)) and on[-1][1] >= L.T["duration"] - 0.05
    if not ok and res["leak_samples_checked"] == 0 and always:   # the presenter is never hidden: nothing to leak (the bundle's validator counts 0 samples as a fail)
        ok = all(e["overshoot_px"] == 0 and e["reversals"] == 0 for e in res["edges"]); res["leak_check"] = "not applicable: the presenter is on screen throughout"
    say("validate", 100, "passed" if ok else "FAILED"); return ok, res


def audio_offset(L):
    """How far the film's soundtrack sits from the narration master (s): the bundle's own audio match."""
    from academy.sync import audio_lag
    r = audio_lag(L.dir / "out/lesson.mp4", L.work / "vo/master.wav")
    return r


def regate_edges(L):
    """MVAI (2026-11-16): the edges gate came after takes were accepted. An accepted take that fails it is set aside (pres/edge-failed/), so
    the next produce gates that piece's takes again from take 1: takes already made are measured again (nothing paid), and only when none
    passes is a new take generated."""
    from academy import presenter as P, mvai_together as MT
    from academy.lesson import presenter as prof_of
    n = 0; aside = L.work / "pres" / "edge-failed"
    for c in L.visible() + MT.listen_pieces(L):
        f = L.work / "pres" / f"{c['id']}.json"; mp4 = f.with_suffix(".mp4")
        if not (f.exists() and mp4.exists()): continue
        log = json.loads(f.read_text()); last = log[-1]
        if not isinstance(last, dict) or "edges_ok" in last: continue      # gated with the edges gate already
        raw = L.work / "takes" / f"{c['id']}_t{last['take']}.mp4"
        if not raw.exists(): continue
        e = P.edges(raw, P.track(raw), prof_of(c.get("presenter") or L.presenter_of(c)))
        if max(e["streak"].values()) <= P.EDGE_STREAK: last["edges"] = e; last["edges_ok"] = True; f.write_text(json.dumps(log, indent=1)); continue
        aside.mkdir(parents=True, exist_ok=True); f.rename(aside / f.name); mp4.rename(aside / mp4.name); n += 1
        print(f"{c['id']}: accepted take {last['take']} shows the frame's edge {e}: gated again", flush=True)
    return n


def piece_report(L):
    from academy import mvai_together as MT
    rows, review, missing = [], [], []
    for c in L.visible() + MT.listen_pieces(L):
        f = L.work / "pres" / f"{c['id']}.json"; bad = L.work / "pres" / f"{c['id']}.failed.json"
        if not f.exists():
            missing.append(c["id"]); rows.append({"id": c["id"], "presenter": c.get("presenter") or L.presenter_of(c), "listening": bool(c.get("listen")), "passed": False, "takes": json.loads(bad.read_text()) if bad.exists() else []}); continue
        log = json.loads(f.read_text()); last = log[-1]; ok = bool(last.get("ok")) if isinstance(last, dict) else bool(last[-1])
        if not ok: review.append(c["id"])
        takes = [e for e in log if not (isinstance(e, dict) and "chosen" in e)]   # a "chosen" entry repeats the take the piece ended on
        ch = (last.get("chosen") or last.get("take")) if isinstance(last, dict) else last[0]
        rows.append({"id": c["id"], "presenter": c.get("presenter") or L.presenter_of(c), "listening": bool(c.get("listen")), "start": c["start"], "len": c["len"], "passed": ok,
                     "chosen_take": ch, "flag": last.get("flag") if isinstance(last, dict) else None, "takes": takes})
    return rows, review, missing


def main():
    d, phase = sys.argv[1], sys.argv[2]
    from academy import mvai_opts as MO
    L = Lesson(d); out = {"phase": phase}; o = MO.opts(L.cfg)
    if phase != "prepare":
        n = drop_superseded(L)
        if n: out["dropped_superseded"] = n; say("presenter", 0, f"{n} clip file(s) made for earlier audio came back from storage: removed")
    if phase == "prepare":
        from academy import mvai_voice
        made_for = int((L.work / "level.txt").read_text()) if (L.work / "level.txt").exists() else 1   # the level the clips there were made for
        before = piece_keys(L, made_for)
        say("voice", 5, "narrating each paragraph"); v = mvai_voice.run(L); say("voice", 100, f"{v['paragraphs']} paragraphs · {v['duration']:.1f} s")
        sig = pieces_sig(L); old = (L.work / "pieces.sha").read_text().strip() if (L.work / "pieces.sha").exists() else None
        if old and old != sig:   # new narration or new pieces: a clip is kept only for a piece whose audio is the same, byte for byte
            out["superseded"] = supersede(L, old, before)
        (L.work / "pieces.sha").write_text(sig); out["narration_sha"] = sig; (L.work / "level.txt").write_text(str(int(L.cfg.get("level") or 1)))
        say("timing", 100, f"{v['pieces']} pieces · longest {v['longest']} s"); out["narration"] = v
        out["plan"] = plan_summary(L); say("plan", 100, f"{out['plan']['on_screen']} pieces on screen · estimate ${out['plan']['estimate_usd']:.2f}")
        say("preview", 30, "still presenter tracks"); still_tracks(L); say("preview", 100, "still presenter tracks")
        ok, errs, con = build_and_check(L); out["check"] = {"ok": ok, "errors": errs, "contrast": con}
    elif phase == "retone":   # no generation: every accepted (or best) take is re-framed and re-toned again with the presenter's current profile
        from academy import presenter as P
        n = 0
        from academy import mvai_together as MT
        for c in L.visible() + MT.listen_pieces(L):
            f = L.work / "pres" / f"{c['id']}.json"
            if not f.exists(): continue
            log = json.loads(f.read_text()); last = log[-1]; take = (last.get("chosen") or last["take"]) if isinstance(last, dict) else last[0]
            raw = L.work / "takes" / f"{c['id']}_t{take}.mp4"
            if not raw.exists(): continue
            P.reframe(raw, P.track(raw), presenter(c.get("presenter") or L.presenter_of(c)), L.work / "pres" / f"{c['id']}.mp4", zoom=last.get("zoom", 1.0) if isinstance(last, dict) else 1.0); n += 1
            say("presenter", 100 * n / max(1, len(L.visible())), f"re-toned {n} clip(s)")
        out["retoned"] = n; phase = "render"
    if phase == "retake":   # new takes for named pieces only, then the same stitch and render as a paid run
        from academy import hf
        req = json.loads(os.environ.get("MV_PRES_RETAKE") or "{}")
        if not req.get("pieces"): raise SystemExit("retake: MV_PRES_RETAKE {pieces: [...]} is missing")
        if req.get("pose_continuity"): L.cfg["pose_continuity"] = req["pose_continuity"]
        o = MO.opts(L.cfg); say("presenter", 1, f"retake {req['pieces']} · budget ${hf.BUDGET_USD:.2f}")
        out["retake"], res = retake(L, req, o); out["seams"] = res; phase = "render"
    if phase in ("produce", "render"):
        from academy import presenter as P, stitch, hf
        if phase == "produce":
            say("presenter", 1, f"{len(L.visible())} pieces · budget ${hf.BUDGET_USD:.2f}")
            import threading
            done = {"n": 0}; total = len(L.visible())
            def tick():   # progress from the finished clips on disk (the pool runs eight pieces at once)
                while not done.get("stop"):
                    n = sum(1 for c in L.visible() if (L.work / "pres" / f"{c['id']}.mp4").exists())
                    say("presenter", 100 * n / max(1, total), f"{n} of {total} pieces · spent ${hf.spent():.2f}"); time.sleep(10)
            th = threading.Thread(target=tick, daemon=True); th.start()
            try:
                n = regate_edges(L)
                if n: say("presenter", 2, f"{n} accepted take(s) show the frame's edge: re-gating them")
                P.run(L)
                from academy import mvai_together as MT
                if MT.listen_pieces(L): say("presenter", 90, "listening clips for the shared shots"); MT.run_listen(L)
                say("presenter", 94, "seams: choosing takes by position"); out["seams"] = seams_step(L, o)
            finally: done["stop"] = True
        rows, review, missing = piece_report(L)
        out.update(pieces=rows, needs_review=review, missing=missing, spent_usd=hf.spent(), budget_usd=hf.BUDGET_USD, flagged=flagged(L),
                   higgsfield_balance_usd=None, higgsfield_balance_note=HF_BALANCE_NOTE)
        if "seams" not in out:
            from academy import mvai_pose as MP
            try: out["seams"] = {"seams": MP.report(L, o["seam"]), "changed": [], "thresholds": {**MP.SEAM, **o["seam"]}}
            except Exception as e: out["seams"] = {"error": str(e)[:200]}
        if phase == "produce": say("presenter", 100, f"{len(rows) - len(review) - len(missing)} of {len(rows)} pieces passed · spent ${hf.spent():.2f}")
        if missing and phase == "produce":
            out["stopped"] = f"{len(missing)} piece(s) have no clip: {missing}"; print(json.dumps(out)); sys.exit(2)
        if missing: say("stitch", 30, "still tracks (no clips yet)"); still_tracks(L)
        else:
            from academy import mvai_together as MT
            say("stitch", 20, "one track per side, 0.3 s dissolves")
            MT.stitch(L) if MT.stretches(L) else stitch.run(L)
        say("stitch", 100, "presenter track ready")
        ok, errs, con = build_and_check(L, "graphics"); out["check"] = {"ok": ok, "errors": errs, "contrast": con}
        if not ok: print(json.dumps(out)); sys.exit(3)
        render(L); vok, vres = validate(L); out["validate"] = {"ok": vok, **vres}
        out["audio_offset"] = audio_offset(L); out["film"] = "out/lesson.mp4"
        out["preview"] = bool(missing)
    elif phase not in ("prepare",): raise SystemExit(__doc__)
    print(json.dumps(out))


if __name__ == "__main__":
    main()
