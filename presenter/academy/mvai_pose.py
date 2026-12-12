"""MVAI: where the presenter sits at each cut, and which takes make the smoothest seams (2026-11-19).

Every clip starts from the same starter picture and drifts by its end, so two good takes can still jump at the cut between them
(17 of 77 seams in 29 lesson films, head tilt up to 15.7 degrees). This module measures a take's pose at the two frames a seam shows,
after re-framing (the same warp as presenter.reframe, applied to one frame):

  first   the frame shown at the piece's own start (clip time LEAD): what the dissolve into this piece lands on
  last    the frame shown at the next piece's start: what the dissolve out of this piece leaves

A pose is the face box centre (cx, cy, px at 1080p), its width (w, px), the eye-line tilt (degrees, + = clockwise on screen) and the
shoulder-line angle (degrees, MediaPipe pose landmarks 11 and 12; None when the shoulders are not found). A seam compares the last pose
of one piece with the first pose of the next piece of the same presenter: tilt difference, scale difference (per cent of face width),
centre shift (px) and shoulder difference. It passes when tilt < SEAM["tilt_deg"], scale < SEAM["scale_pct"] and shift < SEAM["shift_px"]
(a lesson may set its own in spec "seam"). Shoulders are reported, not gated (the shirt collar is often all the model shows of them).

select() picks, for every piece, among the takes that passed its gates, the one with the least pose difference against its neighbours,
left to right, then checks every seam again. It never generates anything; generating another take for a bad seam is mvai_job's choice.
"""
import json, math
import numpy as np
from academy.lesson import W, H, LEAD, presenter

SEAM = {"tilt_deg": 5.0, "scale_pct": 5.0, "shift_px": 30.0}
_LM = {}


def _landmarkers():
    if not _LM:
        from mediapipe.tasks import python as mpp
        from mediapipe.tasks.python import vision
        from academy.sync import MODEL
        _LM["face"] = vision.FaceLandmarker.create_from_options(vision.FaceLandmarkerOptions(base_options=mpp.BaseOptions(model_asset_path=str(MODEL)), running_mode=vision.RunningMode.IMAGE, num_faces=1))
        pm = MODEL.parent / "pose_landmarker_lite.task"
        _LM["pose"] = vision.PoseLandmarker.create_from_options(vision.PoseLandmarkerOptions(base_options=mpp.BaseOptions(model_asset_path=str(pm)), running_mode=vision.RunningMode.IMAGE, num_poses=1)) if pm.exists() else None
    return _LM


def pose_of(img, side="left"):
    """The presenter's pose in one 1920x1080 BGR frame (the presenter's half only). None when no face is found."""
    import cv2, mediapipe as mp
    x0 = W // 2 if side == "right" else 0
    crop = np.ascontiguousarray(cv2.cvtColor(img[:, x0:x0 + W // 2], cv2.COLOR_BGR2RGB))
    lm = _landmarkers(); r = lm["face"].detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=crop))
    if not r.face_landmarks: return None
    hw, hh = crop.shape[1], crop.shape[0]
    p = np.array([[q.x * hw + x0, q.y * hh] for q in r.face_landmarks[0]])
    le, re_ = p[33], p[263]
    out = {"cx": round(float((p[:, 0].min() + p[:, 0].max()) / 2), 1), "cy": round(float((p[:, 1].min() + p[:, 1].max()) / 2), 1),
           "w": round(float(p[:, 0].max() - p[:, 0].min()), 1), "tilt": round(math.degrees(math.atan2(re_[1] - le[1], re_[0] - le[0])), 2), "shoulders": None}
    if lm["pose"] is not None:
        pr = lm["pose"].detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=crop))
        if pr.pose_landmarks:
            a, b = pr.pose_landmarks[0][11], pr.pose_landmarks[0][12]
            if min(getattr(a, "visibility", 1) or 0, getattr(b, "visibility", 1) or 0) >= 0.5:
                (ax, ay), (bx, by) = (a.x * hw, a.y * hh), (b.x * hw, b.y * hh)
                if bx < ax: (ax, ay), (bx, by) = (bx, by), (ax, ay)
                out["shoulders"] = round(math.degrees(math.atan2(by - ay, bx - ax)), 2)
    return out


def warp(tr, prof, i, zoom=1.0):
    """The affine matrix presenter.reframe uses for frame i of a take (with its face track tr), times an optional zoom about the face."""
    from academy.presenter import smooth
    rows, fps, w, h = tr; n = int(fps * 1.6); f = prof["framing"]
    cx, cy, fh = smooth(rows[:, 0], n), smooth(rows[:, 1], n), smooth(rows[:, 2], n); i = int(min(max(i, 0), len(cx) - 1))
    s = f["face_h"] * H / fh[i] * zoom
    return np.float32([[s, 0, f["face_x"] * W - s * cx[i]], [0, s, f["face_y"] * H - s * cy[i]]])


def frame_at(take, i):
    import cv2
    cap = cv2.VideoCapture(str(take)); n = int(cap.get(cv2.CAP_PROP_FRAME_COUNT)); cap.set(cv2.CAP_PROP_POS_FRAMES, int(min(max(i, 0), max(0, n - 1)))); ok, fr = cap.read()
    return fr if ok else None


def reframed_frame(take, tr, prof, i, zoom=1.0):
    import cv2
    fr = frame_at(take, i)
    return None if fr is None else cv2.warpAffine(fr, warp(tr, prof, i, zoom), (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)


def seam_index(c, nxt, fps):
    """Clip frames shown at the two cuts of piece c: its own start, and the next piece's start (the end of the take when there is none)."""
    first = int(round(LEAD * fps)); last = int(round((nxt["start"] - c["start"] + LEAD) * fps)) if nxt else None
    return first, last


def take_pose(take, tr, prof, c, nxt, zoom=1.0):
    """{"first": pose, "last": pose, "first_i", "last_i"} of a take, after re-framing."""
    rows, fps, w, h = tr; fi, li = seam_index(c, nxt, fps); li = len(rows) - 1 if li is None else min(li, len(rows) - 1)
    side = prof.get("side", "left")
    a = reframed_frame(take, tr, prof, fi, zoom); b = reframed_frame(take, tr, prof, li, zoom)
    return {"first": pose_of(a, side) if a is not None else None, "last": pose_of(b, side) if b is not None else None, "first_i": fi, "last_i": li}


def seam(a, b, th=None):
    """Pose difference at a cut: a is the outgoing pose (the earlier piece's last), b the incoming (the next piece's first)."""
    th = {**SEAM, **(th or {})}
    if not a or not b: return {"ok": False, "error": "no face at the cut"}
    d = {"tilt_deg": round(b["tilt"] - a["tilt"], 2), "scale_pct": round((b["w"] / a["w"] - 1) * 100, 2), "shift_px": round(math.hypot(b["cx"] - a["cx"], b["cy"] - a["cy"]), 1),
         "dx": round(b["cx"] - a["cx"], 1), "dy": round(b["cy"] - a["cy"], 1),
         "shoulders_deg": round(b["shoulders"] - a["shoulders"], 2) if a.get("shoulders") is not None and b.get("shoulders") is not None else None}
    d["ok"] = bool(abs(d["tilt_deg"]) < th["tilt_deg"] and abs(d["scale_pct"]) < th["scale_pct"] and d["shift_px"] < th["shift_px"])
    return d


def cost(d, th=None):
    """One number for a seam (lower is better): each measure as a share of its threshold, squared and summed; no face is very bad."""
    th = {**SEAM, **(th or {})}
    if not d or d.get("error"): return 1e6
    return (d["tilt_deg"] / th["tilt_deg"]) ** 2 + (d["scale_pct"] / th["scale_pct"]) ** 2 + (d["shift_px"] / th["shift_px"]) ** 2


def seams_of(L, pieces=None):
    """(previous, next) pairs of pieces that meet at a dissolve with the same presenter on screen: neighbours in time, same speaker."""
    vis = pieces if pieces is not None else L.visible()
    return [(a, b) for a, b in zip(vis, vis[1:]) if L.presenter_of(a) == L.presenter_of(b)]


def _log(L, cid):
    f = L.work / "pres" / f"{cid}.json"
    return json.loads(f.read_text()) if f.exists() else None


def accepted(log):
    """The take a gate log ended on (its last entry), and whether it passed."""
    if not log: return None, False
    last = log[-1]
    return (last.get("chosen") or last["take"], bool(last.get("ok"))) if isinstance(last, dict) else (last[0], bool(last[-1]))


def passing(log):
    """Takes of a log that passed (gates, or an auto-fix/review flag that lets them through), with their pose and zoom."""
    return [e for e in (log or []) if isinstance(e, dict) and e.get("ok") and "take" in e and not e.get("error")]


def ensure_pose(L, c, nxt, entry):
    """Measure a logged take's pose if the log has none (takes gated before 2026-11-19), or if its next piece moved. No spending."""
    from academy import presenter as P
    raw = L.work / "takes" / f"{c['id']}_t{entry['take']}.mp4"
    have = entry.get("pose") or {}
    if have.get("first") is not None and (nxt is None or have.get("next_start") == nxt["start"]): return have
    if not raw.exists(): return have
    prof = presenter(L.presenter_of(c)); tr = P.track(raw)
    pz = take_pose(raw, tr, prof, c, nxt, entry.get("zoom", 1.0)); pz["next_start"] = nxt["start"] if nxt else None
    entry["pose"] = pz
    return pz


def select(L, th=None, only=None):
    """Choose each piece's take among those that passed, left to right, by the pose difference against the neighbours; re-frame the
    pieces whose choice changed; return the seam report. `only`: piece ids whose choice may change (a retake); the rest keep theirs."""
    from academy import presenter as P
    th = {**SEAM, **(th or {})}; vis = L.visible(); nxt = {a["id"]: b for a, b in zip(vis, vis[1:])}; prv = {b["id"]: a for a, b in zip(vis, vis[1:])}
    logs = {c["id"]: _log(L, c["id"]) for c in vis}; was = {k: json.dumps(v) for k, v in logs.items()}
    same = lambda a, b: a is not None and b is not None and L.presenter_of(a) == L.presenter_of(b)
    chosen = {}
    for c in vis:   # poses of every passing take (and of the accepted one when nothing passed)
        lg = logs[c["id"]]
        if not lg: continue
        acc, _ = accepted(lg)
        for e in lg:
            if isinstance(e, dict) and "take" in e and not e.get("error") and (e.get("ok") or e["take"] == acc): ensure_pose(L, c, nxt.get(c["id"]), e)
        chosen[c["id"]] = acc
    changed = []
    for c in vis:
        lg = logs[c["id"]]; cand = passing(lg)
        if not lg or len(cand) < 2 or (only is not None and c["id"] not in only): continue
        p, n = prv.get(c["id"]), nxt.get(c["id"])
        def score(e):
            s = 0.0
            if same(p, c) and p["id"] in chosen:
                pe = next((x for x in logs[p["id"]] if isinstance(x, dict) and x.get("take") == chosen[p["id"]]), None)
                s += cost(seam(((pe or {}).get("pose") or {}).get("last"), (e.get("pose") or {}).get("first"), th), th)
            if same(c, n) and n["id"] in chosen:
                ne = next((x for x in logs[n["id"]] if isinstance(x, dict) and x.get("take") == chosen[n["id"]]), None)
                s += cost(seam((e.get("pose") or {}).get("last"), ((ne or {}).get("pose") or {}).get("first"), th), th)
            return s
        best = min(cand, key=score)
        if best["take"] != chosen[c["id"]]:
            chosen[c["id"]] = best["take"]; changed.append(c["id"])
    for c in vis:   # write the choice and the poses into the logs; re-frame the pieces whose take changed
        lg = logs[c["id"]]
        if not lg: continue
        if c["id"] in changed:
            e = next(x for x in lg if isinstance(x, dict) and x.get("take") == chosen[c["id"]]); raw = L.work / "takes" / f"{c['id']}_t{e['take']}.mp4"
            prof = presenter(L.presenter_of(c)); P.reframe(raw, P.track(raw), prof, L.work / "pres" / f"{c['id']}.mp4", zoom=e.get("zoom", 1.0))
            lg.append({**e, "chosen": e["take"], "chosen_for": "seams"})
        if json.dumps(lg) != was[c["id"]]: (L.work / "pres" / f"{c['id']}.json").write_text(json.dumps(lg, indent=1))   # only logs that gained a pose or a choice
    return {"seams": report(L, th, logs, chosen), "changed": changed, "thresholds": th}


def report(L, th=None, logs=None, chosen=None):
    """Every seam of the film with both poses and the result."""
    vis = L.visible(); nxt = {a["id"]: b for a, b in zip(vis, vis[1:])}
    logs = logs or {c["id"]: _log(L, c["id"]) for c in vis}; out = []
    for a, b in seams_of(L, vis):
        la, lb = logs.get(a["id"]), logs.get(b["id"])
        ta = (chosen or {}).get(a["id"]) or accepted(la)[0]; tb = (chosen or {}).get(b["id"]) or accepted(lb)[0]
        ea = next((x for x in (la or []) if isinstance(x, dict) and x.get("take") == ta and x.get("pose")), None)
        eb = next((x for x in (lb or []) if isinstance(x, dict) and x.get("take") == tb and x.get("pose")), None)
        pa = (ea or {}).get("pose", {}).get("last"); pb = (eb or {}).get("pose", {}).get("first")
        out.append({"at": b["start"], "from": a["id"], "to": b["id"], "from_take": ta, "to_take": tb, "presenter": L.presenter_of(b),
                    "out_pose": pa, "in_pose": pb, **seam(pa, pb, th)})
    return out


def drift(L, cid, entry, ref):
    """How far a take wanders from the presenter's starting pose by its last seam frame (used to decide which side of a bad seam to redo)."""
    p = (entry.get("pose") or {}); a, b = p.get("first") or ref, p.get("last")
    return cost(seam(ref or a, b)) if b else 1e6
