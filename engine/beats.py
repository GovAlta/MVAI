# python beats.py track.wav > beats.json  — bpm, beats, downbeats, onsets/hits, energy envelope, sections
import sys, json, numpy as np, librosa
y, sr = librosa.load(sys.argv[1], sr=22050, mono=True)
tempo, bf = librosa.beat.beat_track(y=y, sr=sr, units="frames")
beats = librosa.frames_to_time(bf, sr=sr)
oenv = librosa.onset.onset_strength(y=y, sr=sr)
pk = librosa.util.peak_pick(oenv, pre_max=3, post_max=3, pre_avg=3, post_avg=5, delta=0.5, wait=10)
hits = librosa.frames_to_time(pk, sr=sr)
hs = oenv[pk]; hs = hs / (hs.max() or 1)
rms = librosa.feature.rms(y=y, hop_length=512)[0]; rt = librosa.frames_to_time(np.arange(len(rms)), sr=sr, hop_length=512)
# downbeat phase: choose offset 0..3 whose beats carry most onset energy
bstr = oenv[np.clip(bf, 0, len(oenv)-1)]
ph = int(np.argmax([bstr[i::4].sum() for i in range(4)]))
# energy at 10 Hz for driving visuals
env = np.interp(np.arange(0, len(y)/sr, 0.1), rt, rms); env = env / env.max()
# sections via agglomerative segmentation on chroma+mfcc
feat = np.vstack([librosa.feature.mfcc(y=y, sr=sr, n_mfcc=13), librosa.feature.chroma_cqt(y=y, sr=sr)])
bounds = librosa.frames_to_time(librosa.segment.agglomerative(feat, 6), sr=sr)
json.dump({"duration": round(len(y)/sr, 3), "bpm": float(np.atleast_1d(tempo)[0]),
  "beats": beats.round(3).tolist(), "downbeat_phase": ph, "downbeats": beats[ph::4].round(3).tolist(),
  "hits": [{"t": round(float(t), 3), "s": round(float(s), 2)} for t, s in zip(hits, hs)],
  "sections": bounds.round(2).tolist(), "energy10hz": env.round(3).tolist()}, sys.stdout, indent=1)
