# waveform.py track.wav [bins=1600] > waveform.json — peak envelope for the UI (max |x| per bin, 0..1)
import sys, json, numpy as np, soundfile as sf
y, sr = sf.read(sys.argv[1], always_2d=True); y = np.abs(y).max(axis=1)
n = int(sys.argv[2]) if len(sys.argv) > 2 else 1600
edges = np.linspace(0, len(y), n + 1).astype(int)
pk = np.array([y[a:b].max() if b > a else 0 for a, b in zip(edges[:-1], edges[1:])])
rms = np.array([np.sqrt((y[a:b] ** 2).mean()) if b > a else 0 for a, b in zip(edges[:-1], edges[1:])])
m = pk.max() or 1
json.dump({'duration': round(len(y) / sr, 3), 'peaks': (pk / m).round(3).tolist(), 'rms': (rms / m).round(3).tolist()}, sys.stdout)
