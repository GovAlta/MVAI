# python gridbeats.py --bpm 120 --dur 30 [--offset 0] > beats.json — a beat grid when there is no music yet
import sys, json
a = dict(zip(sys.argv[1::2], sys.argv[2::2])); bpm = float(a.get('--bpm', 120)); dur = float(a.get('--dur', 30)); off = float(a.get('--offset', 0))
p = 60 / bpm; beats = [round(off + i * p, 3) for i in range(int((dur - off) / p) + 1)]
json.dump({"duration": dur, "bpm": bpm, "beats": beats, "downbeat_phase": 0, "downbeats": beats[::4], "hits": [{"t": b, "s": 1.0} for b in beats[::4]],
           "sections": [0], "energy10hz": [0.5] * int(dur * 10)}, sys.stdout, indent=1)
