# auto_timeline.py <jobdir> — build <jobdir>/content/timeline.{js,json} from the measured song + the brief.
# Inputs: audio/beats.json, content/lines.json (optional; none = instrumental), content/brief.json
# brief.json: {title, kicker, subtitle, intro, facts:[{kicker,big,label,note}], captions:[str], cta:{kicker,text,date,sub}}
# Placement rules (doctrine: lyrics drive verses/choruses, facts fill instrumental gaps, CTA owns the outro):
#   intro (0 → first vocal): intro card, then title (and a fact if the intro is long)
#   vocal blocks: consecutive lines with < 2.2 s between them → one lyric cue; repeated lines → hero (chorus)
#   gaps ≥ 1.8 s between blocks: the next fact (gap ≥ 4.5 s with ≥ 3 facts left → rapid-fire `facts`)
#   captions: spread over non-chorus blocks, 5 s each, never two at once
#   outro: CTA from the last vocal (or duration − 8 s, whichever is earlier, min 6 s) to the end
#   boundaries snap to the nearest downbeat within 0.35 s
import sys, json, os
J = sys.argv[1]
B = json.load(open(f'{J}/audio/beats.json')); DUR = round(B['duration'], 2); DB = B.get('downbeats') or []
L = json.load(open(f'{J}/content/lines.json')) if os.path.exists(f'{J}/content/lines.json') else []
BR = json.load(open(f'{J}/content/brief.json'))
facts = list(BR.get('facts') or []); caps = list(BR.get('captions') or [])
cta = BR.get('cta') or {}

def snap(t, lim=0.35):
    if not DB: return round(t, 2)
    d = min(DB, key=lambda x: abs(x - t)); return round(d if abs(d - t) <= lim else t, 2)

for i, l in enumerate(L):  # tidy line ends
    nxt = L[i + 1]['t0'] if i + 1 < len(L) else DUR
    l['t0'] = l['words'][0]['s']; l['t1'] = round(min(l['t1'], nxt - 0.02, l['words'][-1]['s'] + 1.4), 2)

# CTA window
last_vocal = L[-1]['t1'] if L else 0
cta_t0 = snap(max(min(DUR - 8, max(last_vocal + 0.3, DUR - 14)), DUR * 0.6)) if L else snap(DUR - min(10, DUR * 0.3))
cta_t0 = min(cta_t0, DUR - 6) if DUR > 12 else DUR * 0.7
L = [l for l in L if l['t0'] < cta_t0 - 0.3]

blocks = []
for l in L:
    if blocks and l['t0'] - blocks[-1][-1]['t1'] < 2.2 and bool(l.get('chorus')) == bool(blocks[-1][-1].get('chorus')): blocks[-1].append(l)
    elif blocks and l['t0'] - blocks[-1][-1]['t1'] < 2.2 and len(blocks[-1]) < 2: blocks[-1].append(l)
    else: blocks.append([l])

cues = []
def fact_cue(a, b):
    global facts
    if not facts or b - a < 1.6: return None
    if b - a >= 4.5 and len(facts) >= 3:
        items, n = [], min(4, len(facts)); step = (b - a) / n
        for k in range(n):
            f = facts.pop(0); items.append({'t': round(snap(a + k * step, 0.2), 2), 'big': f['big'], 'label': f.get('label', '')})
        return {'type': 'facts', 't0': round(a, 2), 't1': round(b, 2), 'kicker': BR.get('facts_kicker', 'At a glance'), 'items': items}
    f = facts.pop(0)
    return {'type': 'fact', 't0': round(a, 2), 't1': round(b, 2), 'kicker': f.get('kicker', ''), 'big': f['big'], 'label': f.get('label', ''), 'note': f.get('note', '')}

# intro
first = blocks[0][0]['t0'] - 0.25 if blocks else cta_t0
t = 0.0
if first > 1.0:
    if BR.get('intro') and first > 6:
        e = snap(min(first, max(3.0, first * 0.35))); cues.append({'type': 'title', 't0': 0, 't1': e, 'kicker': BR.get('kicker', ''), 'text': BR['intro'].upper(), 'sub': BR.get('subtitle', '')}); t = e
    e = snap(min(first, t + max(3.5, (first - t) * (0.6 if first - t > 9 else 1.0))))
    cues.append({'type': 'title', 't0': round(t, 2), 't1': e, 'kicker': BR.get('kicker', ''), 'text': BR.get('title', 'TITLE').upper(), 'sub': BR.get('subtitle', '')}); t = e
    if first - t > 1.6:
        c = fact_cue(t, first)
        if c: cues.append(c)
elif BR.get('title'):
    caps.insert(0, BR['title'])

# vocal blocks + gaps
for bi, blk in enumerate(blocks):
    a = blk[0]['t0'] - 0.25 if bi else max(blk[0]['t0'] - 0.25, cues[-1]['t1'] if cues else 0)
    nxt = blocks[bi + 1][0]['t0'] - 0.25 if bi + 1 < len(blocks) else cta_t0
    end = min(blk[-1]['t1'] + 0.35, nxt)
    hero = sum(1 for l in blk if l.get('chorus')) >= max(1, len(blk) // 2)
    cues.append({'type': 'lyric', 't0': round(a, 2), 't1': round(end, 2), 'section': 'chorus' if hero else 'verse', 'hero': hero, 'lines': blk})
    if nxt - end > 1.6:
        c = fact_cue(snap(end), snap(nxt))
        if c: cues.append(c)
        elif caps and nxt - end > 2.5:
            cues.append({'type': 'title', 't0': round(snap(end), 2), 't1': round(snap(nxt), 2), 'kicker': BR.get('kicker', ''), 'text': caps.pop(0).upper()})

# captions over verse blocks
verse = [c for c in cues if c['type'] == 'lyric' and not c['hero'] and c['t1'] - c['t0'] > 5]
for c in verse:
    if not caps: break
    s = c['t0'] + min(1.5, (c['t1'] - c['t0']) * 0.2); cues.append({'type': 'caption', 't0': round(s, 2), 't1': round(min(c['t1'], s + 5.5), 2), 'text': caps.pop(0)})

cues.append({'type': 'cta', 't0': round(cta_t0, 2), 't1': DUR, 'kicker': cta.get('kicker', BR.get('kicker', '')), 'text': cta.get('text', BR.get('title', '')), 'date': cta.get('date', ''), 'sub': cta.get('sub', '')})
cues.sort(key=lambda c: (c['t0'], c['type'] == 'caption'))
TL = {'title': BR.get('title', 'Film'), 'W': 1920, 'H': 1080, 'FPS': 30, 'duration': DUR, 'audio': '../../audio/track.mp3', 'cues': cues,
      'unused': {'facts': facts, 'captions': caps}}
os.makedirs(f'{J}/content', exist_ok=True)
open(f'{J}/content/timeline.js', 'w').write('window.TIMELINE=' + json.dumps(TL) + ';\n')
json.dump(TL, open(f'{J}/content/timeline.json', 'w'), indent=1)
print(json.dumps({'cues': len(cues), 'by_type': {k: sum(1 for c in cues if c['type'] == k) for k in sorted({c['type'] for c in cues})}, 'unused_facts': len(facts), 'unused_captions': len(caps)}))
