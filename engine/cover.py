#!/usr/bin/env python3
"""cover.py VIDEO OUT.jpg [timeline.json | beats.json] — a cover image for a rendered video (the card image in the app and the API's `poster`).

Candidates are each scene's settled frame (just before the cut, when every element has arrived), from timeline.json scenes (which also
favours designed scenes over footage) or beats.json `downbeats` or, without scene times, 14 evenly spaced frames. Each is scored on how much it
shows of the style (edge detail, colour, contrast), near-empty frames are penalised, and the best one is written at 1280x720.
"""
import json, os, subprocess, sys, tempfile

import numpy as np
from PIL import Image, ImageFilter


def duration(video):
    out = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', video], capture_output=True, text=True).stdout
    return float(out.strip() or 0)


def candidates(dur, meta):
    # meta: a timeline.json (scenes with t0/t1: exact scene ends) or a beats.json (downbeats = scene starts for deck builds)
    spans = []
    if meta and os.path.exists(meta):
        try:
            d = json.load(open(meta))
            if d.get('scenes') and isinstance(d['scenes'][0], dict) and 't1' in d['scenes'][0]: spans = [(float(x['t0']), float(x['t1']), x.get('type')) for x in d['scenes']]
            else:
                st = sorted(float(x) for x in (d.get('downbeats') or [])); spans = [(a, b, None) for a, b in zip(st, st[1:] + [dur])]
        except Exception: spans = []
    # (t, weight): scenes the kit designs (titles, diagrams, charts, chapter cards) show the style better than a full-frame screenshot or clip
    ts = [(max(a + 1.0, b - 0.7), 0.5 if ty in FOOTAGE else 1.0) for a, b, ty in spans if b - a >= 2.0]
    if len(ts) < 3:
        ts = [(dur * (0.08 + 0.84 * k / 13), 1.0) for k in range(14)]
    if len(ts) > 40:   # long films: spread 40 candidates over the scenes
        ts = [ts[round(k * (len(ts) - 1) / 39)] for k in range(40)]
    return [(t, w) for t, w in ts if 0 < t < dur]


FOOTAGE = {'walk', 'screen', 'tour', 'picture', 'clip', 'image', 'screenshot', 'video', 'browser', 'phone'}


def grab(video, t, path, width):
    th = os.environ.get('MV_FFMPEG_THREADS', '2')   # one frame per call: a couple of decoder threads is plenty, and it leaves the service's CPUs free
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-threads', th, '-ss', f'{t:.3f}', '-i', video, '-frames:v', '1', '-vf', f'scale={width}:-2', path], check=True)


def score(path):
    im = Image.open(path).convert('RGB')
    a = np.asarray(im, dtype=np.float32) / 255.0
    gray = np.asarray(im.convert('L').filter(ImageFilter.FIND_EDGES), dtype=np.float32) / 255.0
    edges = float((gray > 0.12).mean())                       # how much drawn detail (text, shapes, screenshots)
    rg, yb = a[..., 0] - a[..., 1], 0.5 * (a[..., 0] + a[..., 1]) - a[..., 2]
    colour = float(np.sqrt(rg.std() ** 2 + yb.std() ** 2) + 0.3 * np.sqrt(rg.mean() ** 2 + yb.mean() ** 2))   # Hasler-Suesstrunk
    contrast = float(a.mean(axis=2).std())
    # near-empty frames (a ground with a few words) score low; very busy frames are capped so a dense table does not always win
    s = min(edges, 0.16) * 2.6 + colour * 1.4 + contrast * 0.8
    if edges < 0.02: s *= 0.4
    if a.mean() > 0.82 and colour < 0.12: s *= 0.75   # a plain light app screenshot shows the product, not the video's style
    return s


def main():
    video, out = sys.argv[1], sys.argv[2]
    meta = sys.argv[3] if len(sys.argv) > 3 else None
    dur = duration(video)
    if dur <= 0: sys.exit('cover: video has no duration')
    ts = candidates(dur, meta)
    with tempfile.TemporaryDirectory() as tmp:
        best = (-1.0, ts[0][0] if ts else dur * 0.5)
        for k, (t, w) in enumerate(ts):
            p = os.path.join(tmp, f'c{k}.png')
            try: grab(video, t, p, 480)
            except subprocess.CalledProcessError: continue
            sc = score(p) * w * (1.04 if k < 3 else 1.0)   # a slight preference for the opening scenes, which usually name the video
            if sc > best[0]: best = (sc, t)
        full = os.path.join(tmp, 'cover.png'); grab(video, best[1], full, 1280)
        Image.open(full).convert('RGB').save(out, 'JPEG', quality=88, optimize=True, progressive=True)
    print(json.dumps({'cover': out, 't': round(best[1], 2), 'score': round(best[0], 3), 'candidates': len(ts)}))


if __name__ == '__main__':
    main()
