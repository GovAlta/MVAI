"""Stage 5b: measure lip-sync of SING takes instead of eyeballing it.

For each take: mouth aperture per frame (MediaPipe face landmarks, largest face) is
cross-correlated with the vocal-slice loudness envelope. Reports lag (s, + = mouth late) and
peak correlation, and writes work/takes/<shot>/takeN.sync.json. Assembly shifts by the lag
(never stretches).

usage: python -m mv.sync shots/test20.json [--take N]
"""
import json, pathlib, subprocess, sys
import cv2, numpy as np, librosa
import mediapipe as mp
from mediapipe.tasks import python as mpp
from mediapipe.tasks.python import vision

ROOT = pathlib.Path(__file__).resolve().parents[1]
MODEL = ROOT / "models/face_landmarker.task"
MAX_LAG_S = 0.5


def mouth_series(path):
    opts = vision.FaceLandmarkerOptions(base_options=mpp.BaseOptions(model_asset_path=str(MODEL)),
                                        running_mode=vision.RunningMode.VIDEO, num_faces=4)
    cap = cv2.VideoCapture(str(path))
    fps = cap.get(cv2.CAP_PROP_FPS)
    out, i = [], 0
    with vision.FaceLandmarker.create_from_options(opts) as lm:
        while True:
            ok, frame = cap.read()
            if not ok:
                break
            img = mp.Image(image_format=mp.ImageFormat.SRGB, data=cv2.cvtColor(frame, cv2.COLOR_BGR2RGB))
            res = lm.detect_for_video(img, int(i * 1000 / fps))
            best = np.nan
            if res.face_landmarks:
                f = max(res.face_landmarks, key=lambda l: abs(l[10].y - l[152].y))  # largest face
                best = abs(f[13].y - f[14].y) / max(1e-6, abs(f[10].y - f[152].y))
            out.append(best)
            i += 1
    return np.array(out), fps


def envelope(wav, fps, n):
    y, sr = librosa.load(str(wav), sr=16000, mono=True)
    hop = int(round(sr / fps))
    e = librosa.feature.rms(y=y, frame_length=hop * 2, hop_length=hop)[0]
    e = np.pad(e, (0, max(0, n - len(e))))[:n]
    return e


def xcorr_lag(a, b, max_lag):
    """lag (frames, + = a late vs b) maximising normalised correlation, with parabolic refinement."""
    a = (a - a.mean()) / (a.std() + 1e-9); b = (b - b.mean()) / (b.std() + 1e-9)
    lags = range(-max_lag, max_lag + 1)
    c = []
    for L in lags:
        x, y = (a[L:], b[:len(b) - L]) if L >= 0 else (a[:L], b[-L:])
        c.append(float(np.mean(x * y)))
    c = np.array(c); k = int(c.argmax())
    frac = 0.0
    if 0 < k < len(c) - 1:
        d = c[k - 1] - 2 * c[k] + c[k + 1]
        frac = 0.5 * (c[k - 1] - c[k + 1]) / d if d else 0.0
    return k - max_lag + frac, float(c[k])


def audio_lag(take, wav):
    """How far the take's own audio track sits from the slice we sent (s); None if silent/no audio."""
    tmp = take.with_suffix(".take.wav")
    r = subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(take), "-vn", "-ar", "16000", "-ac", "1", str(tmp)])
    if r.returncode or not tmp.exists():
        return None
    a, _ = librosa.load(str(tmp), sr=16000); b, _ = librosa.load(str(wav), sr=16000)
    tmp.unlink()
    n = min(len(a), len(b))
    if n < 16000 or np.abs(a).max() < 1e-3:
        return None
    ea = librosa.onset.onset_strength(y=a[:n], sr=16000, hop_length=80)
    eb = librosa.onset.onset_strength(y=b[:n], sr=16000, hop_length=80)
    lag, corr = xcorr_lag(ea, eb, 100)  # 5 ms hops, +-0.5 s
    return {"lag_s": round(lag * 0.005, 3), "corr": round(corr, 3)}


def measure(shot, take, plan):
    d = ROOT / "work/takes" / shot["id"]
    mp4 = d / f"take{take}.mp4"
    if not mp4.exists():
        return None
    meta = json.loads((d / f"take{take}.json").read_text())
    wav = ROOT / "work/slices" / f"{shot['id']}_{meta['duration']}s.wav"
    m, fps = mouth_series(mp4)
    seen = float(np.mean(~np.isnan(m)))
    res = {"fps": fps, "frames": len(m), "face_visible": round(seen, 2)}
    res["audio"] = au = audio_lag(mp4, wav)
    # The model may place the vocal late/early in its own audio track (seen on Seedance: +0.41 s).
    # Total shift = where the take's audio sits vs the slice + where the lips sit vs the take's audio.
    own = au is not None and au["corr"] >= 0.4
    a_lag = au["lag_s"] if own else 0.0
    if seen >= 0.6:
        m = np.where(np.isnan(m), np.nanmedian(m), m)
        if own:
            tmp = mp4.with_suffix(".own.wav")
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(mp4), "-vn", "-ar", "16000", "-ac", "1", str(tmp)], check=True)
            e = envelope(tmp, fps, len(m)); tmp.unlink()
        else:
            e = envelope(wav, fps, len(m))
        lag, corr = xcorr_lag(m, e, int(0.25 * fps))
        res.update(lip_lag_s=round(lag / fps, 3), lip_corr=round(corr, 3), lip_ref="take audio" if own else "slice")
        ok = corr >= 0.35 and abs(lag / fps) <= 0.2
        res["verdict"] = "ok" if ok else "review"
        res["apply_shift_s"] = round(a_lag + (lag / fps if ok else 0.0), 3)
    else:  # face too small to track (wide shots): trust the audio placement only
        res["verdict"] = "ok (wide: audio placement only)" if own else "review"
        res["apply_shift_s"] = round(a_lag, 3)
    (d / f"take{take}.sync.json").write_text(json.dumps(res, indent=1))
    return res


if __name__ == "__main__":
    plan = json.loads((ROOT / sys.argv[1]).read_text())
    take = int(sys.argv[sys.argv.index("--take") + 1]) if "--take" in sys.argv else None
    for s in plan["shots"]:
        if s["kind"] != "SING":
            continue
        for t in ([take] if take else range(1, 9)):
            r = measure(s, t, plan)
            if r:
                print(s["id"], f"take{t}", json.dumps(r))
