# Build content/timeline.js (window.TIMELINE) from lines.json + your cues.
#   1. engine/prep-audio.sh track.mp3 audio              -> audio/beats.json, words.json, beats.js
#   2. python engine/align_lyrics.py content/lyrics.txt audio/words.json > content/lines.json   (songs / voice-over)
#   3. edit CUES below (every claim must be in facts.md), then: python content/build_timeline.py
# Cue types: title{kicker,text,sub} lyric{lines,hero,section} fact{kicker,big,label,note}
#            facts{kicker,items:[{t,big,label}]} caption{text} cta{kicker,text('|' breaks),date,sub}
# Place cues on measured structure: print beats.json 'sections' and 'downbeats' and snap t0/t1 to them.
import json, os
B = json.load(open('audio/beats.json')); DUR = round(B['duration'], 2); D = B['downbeats']
L = json.load(open('content/lines.json')) if os.path.exists('content/lines.json') else []
for i, l in enumerate(L):
    nxt = L[i + 1]['t0'] if i + 1 < len(L) else DUR
    l['t1'] = round(min(l['t1'], nxt - 0.02, l['words'][-1]['s'] + 1.4), 2); l['t0'] = l['words'][0]['s']
def lines(a, b, **kw): return dict(type='lyric', t0=a, t1=b, lines=[l for l in L if a <= l['t0'] < b], **kw)
snap = lambda t: min(D, key=lambda d: abs(d - t)) if D else t
cues = [
  dict(type='title', t0=0, t1=snap(4), kicker='Organisation', text='PROJECT NAME', sub='One line on what it is'),
  dict(type='fact', t0=snap(4), t1=snap(8), kicker='Why it matters', big='10×', label='a claim from facts.md'),
  # lines(8, 30, section='verse'),
  dict(type='cta', t0=snap(DUR - 6), t1=DUR, kicker='Call to action', text='DO THE|THING', date='BY DATE', sub='Who it is for and how to act'),
]
TL = dict(title='Project', W=1920, H=1080, FPS=30, duration=DUR, audio='../../audio/track.mp3', cues=cues)
open('content/timeline.js', 'w').write('window.TIMELINE=' + json.dumps(TL) + ';\n'); json.dump(TL, open('content/timeline.json', 'w'), indent=1)
print(len(cues), 'cues', DUR, 's')
