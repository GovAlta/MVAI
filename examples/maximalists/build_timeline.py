# Builds content/timeline.js (window.TIMELINE) from lines.json + the program facts below.
# Edit FACTS/CUES here, edit lyrics in lyrics.txt, then: python content/build_timeline.py
import json
L = json.load(open('content/lines.json')); B = json.load(open('audio/beats.json'))
DUR = round(B['duration'], 2)
for i, l in enumerate(L):            # tidy line ends: never past next line, never >1.4s after last word starts
    nxt = L[i + 1]['t0'] if i + 1 < len(L) else DUR
    l['t1'] = round(min(l['t1'], nxt - 0.02, l['words'][-1]['s'] + 1.4), 2)
    l['t0'] = l['words'][0]['s']
def lines(a, b, **kw): return dict(type='lyric', t0=a, t1=b, lines=[l for l in L if a <= l['t0'] < b], **kw)
P = "Technology and Innovation"
cues = [
  dict(type='title', t0=0.0, t1=4.39, kicker='Alberta AI Academy', text='AN INVITATION', sub=P),
  dict(type='title', t0=4.39, t1=9.36, kicker='Alberta AI Academy presents', text="THE DEPUTY'S MAXIMALIST TEAM", sub='A special program under Deputy Minister Janak Alford'),
  dict(type='fact', t0=9.36, t1=13.4, kicker='Open to', big='LEVEL 3', label='graduates of the Alberta AI Academy', note=f'{P} employees'),
  lines(13.4, 17.72, section='verse'),
  dict(type='fact', t0=17.72, t1=21.8, kicker='The mission', big='AGENTIC AI', label="for some of government's biggest challenges"),
  lines(21.8, 49.2, section='verse'),
  dict(type='caption', t0=29.2, t1=35.2, text=f'Deputy Minister Janak Alford · {P}'),
  dict(type='caption', t0=38.7, t1=42.4, text='Real AI projects. Real problems.'),
  lines(49.2, 61.25, section='pre'),
  lines(61.25, 84.0, section='chorus', hero=True),
  lines(84.0, 88.4, section='call'),
  dict(type='facts', t0=88.4, t1=91.65, kicker='The cohort', items=[
      dict(t=88.4, big='10–20', label='participants'), dict(t=89.37, big='2–3 MONTHS', label='cohort'),
      dict(t=90.18, big='FULL-TIME', label='active participation'), dict(t=91.0, big='2× / WEEK', label='in person')]),
  lines(91.65, 124.4, section='verse'),
  dict(type='caption', t0=98.0, t1=103.2, text='Build systems that serve Albertans'),
  dict(type='caption', t0=104.0, t1=109.4, text='Learn directly from advanced AI practitioners'),
  dict(type='fact', t0=124.4, t1=128.3, kicker='Guidance from', big='THE DMO', label="Deputy Minister Alford and the Deputy Minister's Office"),
  lines(128.3, 144.8, section='bridge'),
  dict(type='caption', t0=135.5, t1=140.2, text='10–20 participants · one team'),
  lines(144.8, 169.0, section='chorus', hero=True),
  dict(type='fact', t0=169.0, t1=172.1, kicker='The commitment', big='FULL-TIME', label='active participation for 2–3 months'),
  dict(type='fact', t0=172.1, t1=175.4, kicker='Together', big='2× A WEEK', label='in-person working sessions'),
  lines(175.4, 189.9, section='outro', hero=True),
  dict(type='fact', t0=189.9, t1=197.5, kicker='Expression of interest', big='OCT 21', label='complete the short survey by October 21, 2026'),
  lines(197.5, 201.6, section='outro', hero=True),
  dict(type='cta', t0=201.6, t1=DUR, kicker=f'Alberta AI Academy · {P}', text="THE DEPUTY'S|MAXIMALIST TEAM", date='APPLY BY OCT 21, 2026',
       sub='For TI employees who completed Level 3 · 10–20 participants · 2–3 months, full-time · two in-person sessions a week'),
]
TL = dict(title="We Are the Maximalists", W=1920, H=1080, FPS=30, duration=DUR, audio='../../audio/track.mp3', cues=cues)
open('content/timeline.js', 'w').write('window.TIMELINE=' + json.dumps(TL) + ';\n')
open('content/timeline.json', 'w').write(json.dumps(TL, indent=1))
print(len(cues), 'cues, duration', DUR)
