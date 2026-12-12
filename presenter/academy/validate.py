"""Step 7: checks on the rendered film.
1. Presenter leak: wherever the presenter should be hidden, is the presenter's picture visible on the left? (must be 0)
2. Card entrance: the top edge of a panel is tracked frame by frame as it arrives; it must not overshoot or reverse.
"""
import numpy as np


def run(L, film=None, edges=()):
    import cv2
    film = str(film or L.dir / "out/lesson.mp4")
    cap = cv2.VideoCapture(film); fps = cap.get(cv2.CAP_PROP_FPS); n = int(cap.get(cv2.CAP_PROP_FRAME_COUNT)); t_end = n / fps
    pt = cv2.VideoCapture(str(L.assets / "presenter_track.mp4")); pfps = pt.get(cv2.CAP_PROP_FPS)

    def frame(c, f, t):
        c.set(cv2.CAP_PROP_POS_FRAMES, int(round(t * f))); ok, fr = c.read(); return fr if ok else None

    gaps, prev = [], 0.0
    for a, b in sorted(L.segments()):
        if a - prev > 0.05: gaps.append((prev, a))
        prev = b
    leaks, samples = [], 0
    for a, b in gaps:
        t = a + 0.45
        while t < min(b - 0.45, t_end - 0.05):
            f1, f2 = frame(cap, fps, t), frame(pt, pfps, t)
            if f1 is not None and f2 is not None:
                samples += 1
                r1 = cv2.resize(f1[150:900, 120:720], (120, 150)).astype(np.float32); r2 = cv2.resize(f2[150:900, 120:720], (120, 150)).astype(np.float32)
                if np.abs(r1 - r2).mean() < 7: leaks.append(round(t, 2))
            t += 1 / 15
    res = {"frames": n, "fps": fps, "leak_samples_checked": samples, "leaks": leaks, "edges": []}
    for t0, y0, y1 in edges:
        x0, x1 = 1100, 1700
        ref = frame(cap, fps, t0 - 0.5)[y0:y1, x0:x1].astype(np.float32); fin = frame(cap, fps, t0 + 1.6)[y0:y1, x0:x1].astype(np.float32)
        Df = np.abs(fin - ref).mean(axis=(1, 2)); thr = 0.5 * Df.max(); y_fin = int(np.argmax(Df > thr)); ys = []
        cap.set(cv2.CAP_PROP_POS_FRAMES, int(round((t0 - 0.2) * fps)))
        for k in range(int(1.6 * fps)):
            ok, fr = cap.read(); D = np.abs(fr[y0:y1, x0:x1].astype(np.float32) - ref).mean(axis=(1, 2))
            if (D > thr).any(): ys.append(int(np.argmax(D > thr)) - y_fin)
        d = np.diff(ys); rev = int(np.sum((d[:-1] * d[1:]) < 0)) if len(d) > 1 else 0
        res["edges"].append({"t": t0, "overshoot_px": int(min(ys)), "reversals": rev, "frames_to_land": int(next(i for i, v in enumerate(ys) if v == 0))})
    ok = samples > 0 and not leaks and all(e["overshoot_px"] == 0 and e["reversals"] == 0 for e in res["edges"])
    print(f"validate: {'PASS' if ok else 'FAIL'}  presenter leaks {len(leaks)} of {samples} samples {leaks[:8]}  edges {res['edges']}")
    return ok, res
