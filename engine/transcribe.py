# python transcribe.py track.wav [model=medium] > words.json — word timestamps (faster-whisper), with the segment
# index (`seg`) the recogniser used. Segments are the best line boundaries for sung lyrics.
# Progress goes to stderr as "PROGRESS <seconds-done> <duration>".
import sys, json, librosa
from faster_whisper import WhisperModel
y, _ = librosa.load(sys.argv[1], sr=16000); dur = len(y) / 16000
m = WhisperModel(sys.argv[2] if len(sys.argv) > 2 else 'medium', device='cpu', compute_type='int8')
segs, _ = m.transcribe(y, word_timestamps=True, language='en', condition_on_previous_text=False, vad_filter=False)
out = []
for k, s in enumerate(segs):
    print(f'PROGRESS {s.end:.1f} {dur:.1f} {s.text.strip()[:80]}', file=sys.stderr, flush=True)
    out += [{'w': w.word.strip(), 's': round(w.start, 2), 'e': round(w.end, 2), 'p': round(w.probability, 2), 'seg': k} for w in s.words]
json.dump(out, sys.stdout, indent=0)
