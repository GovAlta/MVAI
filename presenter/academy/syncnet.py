"""SyncNet lip-sync measurement (Chung & Zisserman): how well the mouth matches the audio, and by how much it is off.

For a clip: track the face, crop it to SyncNet's 224x224 input at 25 fps, embed 5-frame video windows and the matching
0.2 s audio windows, and find the audio/video offset with the smallest embedding distance.
Returns the offset (s, + = picture late) and a confidence (median distance minus minimum distance; above about 3 is a
confident lock, below about 1.5 means the lips do not follow this audio). `windows()` repeats this over sliding
windows of the clip, so drift shows as an offset that changes, or a confidence that collapses, part-way through.
"""
import pathlib, subprocess, sys, tempfile
import cv2, numpy as np, torch
import python_speech_features
from scipy.io import wavfile
import mediapipe as mp
from mediapipe.tasks import python as mpp
from mediapipe.tasks.python import vision

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "models"))
from SyncNetModel import S

_net = None
VSHIFT = 15


def net():
    global _net
    if _net is None:
        _net = S(num_layers_in_fc_layers=1024)
        st = torch.load(ROOT / "models/syncnet_v2.model", map_location="cpu")
        own = _net.state_dict()
        for k, v in st.items():
            own[k].copy_(v)
        _net.eval()
    return _net


def face_frames(path):
    """224x224 face crops at 25 fps (box = smoothed face, enlarged as in the SyncNet pipeline)."""
    with tempfile.TemporaryDirectory() as d:
        v25 = f"{d}/v.mp4"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(path), "-an", "-r", "25", "-vf", "scale=-2:720", "-c:v", "libx264", "-crf", "16", v25], check=True)
        opts = vision.FaceLandmarkerOptions(base_options=mpp.BaseOptions(model_asset_path=str(ROOT / "models/face_landmarker.task")), running_mode=vision.RunningMode.VIDEO, num_faces=1)
        cap = cv2.VideoCapture(v25); frames, boxes, i = [], [], 0
        with vision.FaceLandmarker.create_from_options(opts) as lm:
            while True:
                ok, fr = cap.read()
                if not ok: break
                r = lm.detect_for_video(mp.Image(image_format=mp.ImageFormat.SRGB, data=cv2.cvtColor(fr, cv2.COLOR_BGR2RGB)), i * 40)
                h, w = fr.shape[:2]
                if r.face_landmarks:
                    f = r.face_landmarks[0]; xs = [p.x * w for p in f]; ys = [p.y * h for p in f]
                    boxes.append(((min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2, max(max(xs) - min(xs), max(ys) - min(ys)) / 2))
                else: boxes.append((np.nan,) * 3)
                frames.append(fr); i += 1
    b = np.array(boxes)
    if len(b) < 10 or np.mean(np.isnan(b[:, 0])) > 0.3: return None
    for k in range(3):
        col = b[:, k]; col[np.isnan(col)] = np.nanmedian(col); b[:, k] = np.convolve(np.pad(col, 6, mode="edge"), np.ones(13) / 13, "valid")
    out = []
    for fr, (cx, cy, s) in zip(frames, b):
        bs = s * 1.4; cy2 = cy + bs * 0.1
        pad = int(bs * 1.6); im = cv2.copyMakeBorder(fr, pad, pad, pad, pad, cv2.BORDER_CONSTANT, value=(110, 110, 110))
        x0, y0 = int(cx + pad - bs), int(cy2 + pad - bs)
        out.append(cv2.resize(im[y0:y0 + int(2 * bs), x0:x0 + int(2 * bs)], (224, 224)))
    return np.stack(out)


def embed(path, audio=None):
    fr = face_frames(path)
    if fr is None: return None
    with tempfile.TemporaryDirectory() as d:
        wav = f"{d}/a.wav"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(audio or path), "-vn", "-ac", "1", "-ar", "16000", "-c:a", "pcm_s16le", wav], check=True)
        sr, a = wavfile.read(wav)
    mfcc = np.stack(list(zip(*python_speech_features.mfcc(a, sr))))
    n = min(len(fr), len(a) // 640) - 5
    im = torch.from_numpy(np.transpose(fr[None].astype(np.float32), (0, 4, 1, 2, 3)))          # 1,3,T,224,224
    cc = torch.from_numpy(mfcc[None, None].astype(np.float32))                                   # 1,1,13,T*4
    vf, af = [], []
    with torch.no_grad():
        for i in range(0, n, 20):
            idx = range(i, min(n, i + 20))
            vf.append(net().forward_lip(torch.cat([im[:, :, k:k + 5] for k in idx], 0)))
            af.append(net().forward_aud(torch.cat([cc[:, :, :, k * 4:k * 4 + 20] for k in idx], 0)))
    return torch.cat(vf, 0), torch.cat(af, 0)


def offset(vf, af):
    """(offset_s, confidence, min_dist) for a span of embeddings."""
    n = len(vf); pad = torch.nn.functional.pad(af, (0, 0, VSHIFT, VSHIFT))
    d = torch.stack([torch.nn.functional.pairwise_distance(vf, pad[k:k + n]) for k in range(2 * VSHIFT + 1)], 1).mean(0)   # mean distance at each shift
    mn, idx = torch.min(d, 0)
    return round((VSHIFT - idx.item()) / 25.0, 3), round(float(torch.median(d) - mn), 2), round(float(mn), 2)


def measure(path, audio=None, win=3.0, hop=1.0):
    e = embed(path, audio)
    if e is None: return None
    vf, af = e
    res = {"all": offset(vf, af), "windows": []}
    w, h = int(win * 25), int(hop * 25)
    for s in range(0, max(1, len(vf) - w + 1), h):
        res["windows"].append((round(s / 25, 1),) + offset(vf[s:s + w], af[s:s + w]))
    return res


if __name__ == "__main__":
    for p in sys.argv[1:]:
        r = measure(p); print(p, r["all"] if r else None)
        for w in (r or {}).get("windows", []): print("   ", w)
