# speech_rhythm.py <jobdir> — a "beat grid" for narration, so styles pulse with the voice instead of a song.
#   beats      word onsets, thinned to ≥ 0.32 s apart
#   downbeats  phrase starts (after a pause ≥ 0.28 s, or after . , ; : ? !)
#   hits       stressed words (numbers, long words, words after a pause) with strength
#   sections   paragraph / topic starts (pause ≥ 0.9 s or a new paragraph segment)
#   energy10hz loudness envelope of the final mix
# Writes audio/beats.json in the same shape as engine/beats.py, plus "mode": "speech".
import sys, json, re, numpy as np, soundfile as sf
J = sys.argv[1]; W = json.load(open(f'{J}/audio/words.json'))
y, sr = sf.read(f'{J}/audio/track.wav', always_2d=True); y = y.mean(axis=1); dur = len(y) / sr
beats, downs, hits, secs = [], [], [], [0.0]
for i, w in enumerate(W):
    gap = w['s'] - W[i - 1]['e'] if i else 9
    prev = W[i - 1]['w'] if i else '.'
    if not beats or w['s'] - beats[-1] >= 0.32: beats.append(round(w['s'], 3))
    if gap >= 0.28 or re.search(r'[.,;:?!]$', prev): downs.append(round(w['s'], 3))
    if i and (gap >= 0.9 or w.get('seg') != W[i - 1].get('seg')) and w['s'] - secs[-1] > 4: secs.append(round(w['s'] - 0.2, 2))
    s = 0.0
    if re.search(r'\d', w['w']): s = 1.0
    elif len(re.sub(r'\W', '', w['w'])) >= 8: s = 0.6
    if gap >= 0.28: s = max(s, 0.5)
    if s: hits.append({'t': round(w['s'], 3), 's': s})
hop = sr // 10; env = np.array([np.sqrt((y[i:i + hop] ** 2).mean()) for i in range(0, len(y), hop)]); env = env / (env.max() or 1)
sp = np.diff(beats) if len(beats) > 1 else np.array([0.5])
json.dump({'mode': 'speech', 'duration': round(dur, 3), 'bpm': float(round(60 / max(0.2, float(np.median(sp))), 1)), 'beats': beats, 'downbeat_phase': 0,
           'downbeats': downs, 'hits': hits, 'sections': secs, 'energy10hz': env.round(3).tolist()}, open(f'{J}/audio/beats.json', 'w'))
print(json.dumps({'beats': len(beats), 'phrases': len(downs), 'sections': len(secs), 'duration': round(dur, 1)}))
