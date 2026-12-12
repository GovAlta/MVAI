# storyboard.py <jobdir> — explainer timeline for narration (voice-over or script → voice).
# Visual grammar: the voice is the spine. Each spoken line is a kinetic `lyric` cue (word-synced captions, big),
# except where the storyboard puts a visual on it:
#   section → `title` card with a short heading while the first line of the section is spoken (the line becomes the `caption`)
#   fact    → `fact` card (big number/term + label) while that line is spoken (the line becomes the `caption`)
#   list    → `facts` run when a line enumerates 2–4 items
# Opening: title card over the lead-in; closing: `cta` from the brief over the tail (and the last line if it is a sign-off).
# The storyboard comes from Claude (Ent Tools, claude-sonnet-5-5) with a strict JSON contract; every `big`/heading is
# validated against the transcript + brief (no invented numbers or names) and dropped if it fails. No key → heuristics.
import sys, os, re, json, ssl, urllib.request
J = sys.argv[1]
B = json.load(open(f'{J}/audio/beats.json')); DUR = round(B['duration'], 2)
L = json.load(open(f'{J}/content/lines.json')); BR = json.load(open(f'{J}/content/brief.json'))
norm = lambda s: re.sub(r'[^a-z0-9%$]+', ' ', s.lower()).strip()
corpus = norm(' '.join(l['text'] for l in L) + ' ' + json.dumps(BR))
NUMW = 'zero one two three four five six seven eight nine ten eleven twelve fifteen twenty thirty forty fifty hundred thousand million billion percent'.split()

def grounded(s):   # every token of s must appear in the transcript or brief (digits may be spoken as words)
    toks = [t for t in norm(s).split() if t not in ('the', 'a', 'of', 'and', 'to', 'per', 'x')]
    return all(t in corpus.split() or re.fullmatch(r'[\d.,%$–-]+', t) for t in toks) and toks

def heuristic():
    out = {'sections': [], 'facts': [], 'lists': []}
    for i, l in enumerate(L):
        m = re.search(r'((?:\$?\d[\d,.]*\s?(?:%|percent|million|billion|thousand|k)?)(?:\s?(?:to|–|-)\s?\$?\d[\d,.]*\s?(?:%|percent)?)?)', l['text'])
        if m and len(out['facts']) < 12:
            big = m.group(1).strip().replace(' to ', '–'); after = l['text'][m.end():].strip(' ,.').split()
            out['facts'].append({'line': i, 'big': big.upper(), 'label': ' '.join(after[:6]), 'kicker': ''})
        if i and l['t0'] - L[i - 1]['t1'] > 1.2: out['sections'].append({'line': i, 'heading': ' '.join(l['text'].split()[:4]).strip(',.').upper()})
    return out

def claude():
    URL, KEY = os.environ.get('ENT_TOOLS_URL'), os.environ.get('ENT_TOOLS_API_KEY')
    if not URL or not KEY: return None
    lines = '\n'.join(f'{i}\t{l["t0"]:.1f}-{l["t1"]:.1f}\t{l["text"]}' for i, l in enumerate(L))
    prompt = f"""You are storyboarding a motion-graphics explainer. The narration is fixed; visuals must only restate what is said or what the brief states.
BRIEF (JSON): {json.dumps(BR)}
NARRATION LINES (index, seconds, text):
{lines}

Return ONLY a JSON object:
{{"sections":[{{"line":<index where a new topic starts>,"heading":"<2-5 word heading, words taken from that line or the brief>"}}],
  "facts":[{{"line":<index>,"kicker":"<1-3 words>","big":"<number or key term exactly as stated, max 12 chars, e.g. 10–20, 2–3 MONTHS, 40%>","label":"<3-8 words from the line>"}}],
  "lists":[{{"line":<index>,"items":[{{"big":"<max 12 chars>","label":"<1-4 words>"}}]}}],
  "key":["<1-3 words naming what the piece is about: the program, product, team or topic, as said>"],
  "emphasis":["<8-20 single words from the narration that deserve visual emphasis: key terms, names, numbers, the words the story turns on>"]}}
Rules: 3-7 sections for a 2-minute piece (fewer if shorter), never on line 0; facts only for lines that state a number, date, duration or a defining term; at most one visual per line; ~30-45% of lines get a visual, the rest stay as kinetic captions; never invent numbers, names or claims; use en dashes for ranges; UPPERCASE big values."""
    body = json.dumps({'model': 'claude-sonnet-5-5', 'max_tokens': 3000, 'messages': [{'role': 'user', 'content': prompt}]}).encode()
    ctx = ssl.create_default_context()
    if os.path.exists(os.environ.get('MV_CA_BUNDLE', '')): ctx.load_verify_locations(os.environ['MV_CA_BUNDLE'])   # Ent Tools uses the GoA internal CA
    req = urllib.request.Request(f'{URL}/v1/proxy/anthropic/v1/messages', data=body, headers={'X-API-Key': KEY, 'Content-Type': 'application/json', 'anthropic-version': '2023-06-01'})
    try:
        with urllib.request.urlopen(req, context=ctx, timeout=180) as r: txt = next(b['text'] for b in json.load(r)['content'] if b.get('type') == 'text')
        return json.loads(re.search(r'\{.*\}', txt, re.S).group(0))
    except Exception as e:
        print(f'storyboard: Claude unavailable ({e}); using heuristics', file=sys.stderr); return None

sb = claude(); src = 'claude-sonnet-5-5' if sb else 'heuristic'
sb = sb or heuristic()
vis, dropped = {}, []
for s in sb.get('sections', []):
    if 0 < s.get('line', -1) < len(L) and grounded(s.get('heading', '')): vis[s['line']] = ('title', s)
    else: dropped.append(('section', s.get('heading')))
for f in sb.get('facts', []):
    if 0 <= f.get('line', -1) < len(L) and f['line'] not in vis and grounded(f.get('big', '')): vis[f['line']] = ('fact', f)
    else: dropped.append(('fact', f.get('big')))
for li in sb.get('lists', []):
    items = [i for i in li.get('items', []) if grounded(i.get('big', ''))]
    if 0 <= li.get('line', -1) < len(L) and li['line'] not in vis and len(items) >= 2: vis[li['line']] = ('facts', dict(li, items=items))
    else: dropped.append(('list', li.get('line')))

cues, lead, skip = [], (L[0]['t0'] if L else DUR), set()
if BR.get('title'):
    if lead >= 1.5 or not L: cues.append({'type': 'title', 't0': 0, 't1': round(lead - 0.1, 2), 'kicker': BR.get('kicker', ''), 'text': BR['title'].upper(), 'sub': BR.get('subtitle', '')})
    else:   # short lead-in: the title card holds over the first spoken line, which becomes its caption
        e = round(min(L[1]['t0'] - 0.05 if len(L) > 1 else DUR, L[0]['t1'] + 0.5), 2)
        cues += [{'type': 'title', 't0': 0, 't1': e, 'kicker': BR.get('kicker', ''), 'text': BR['title'].upper(), 'sub': BR.get('subtitle', '')},
                 {'type': 'caption', 't0': round(L[0]['t0'], 2), 't1': e, 'text': L[0]['text']}]
        skip.add(0); vis.pop(0, None)
start = max([c['t1'] for c in cues], default=0)
run = []
def flush():
    global run
    if run: cues.append({'type': 'lyric', 't0': round(max(start, run[0]['t0'] - 0.15), 2), 't1': round(run[-1]['t1'] + 0.2, 2), 'section': 'narration', 'hero': False, 'lines': run}); run = []
for i, l in enumerate(L):
    nxt = L[i + 1]['t0'] if i + 1 < len(L) else DUR
    if i in skip: continue
    if i in vis:
        flush(); kind, v = vis[i]; a, b = round(max(start, l['t0'] - 0.15), 2), round(min(nxt - 0.05, l['t1'] + 0.6), 2)
        if kind == 'title': cues.append({'type': 'title', 't0': a, 't1': b, 'kicker': BR.get('kicker', ''), 'text': v['heading'].upper()})
        elif kind == 'fact': cues.append({'type': 'fact', 't0': a, 't1': b, 'kicker': v.get('kicker', ''), 'big': v['big'], 'label': v.get('label', '')})
        else:
            n = len(v['items']); cues.append({'type': 'facts', 't0': a, 't1': b, 'kicker': v.get('kicker', ''), 'items': [{'t': round(a + k * (b - a) / n, 2), 'big': it['big'], 'label': it.get('label', '')} for k, it in enumerate(v['items'])]})
        cues.append({'type': 'caption', 't0': round(l['t0'], 2), 't1': round(b, 2), 'text': l['text']})
        start = b
    else:
        run.append(l)
        if nxt - l['t1'] > 0.9: flush()
flush()
cta = BR.get('cta') or {}
c0 = round(min(max((cues[-1]['t1'] if cues else 0), DUR - max(3.0, min(6.0, DUR * 0.12))), DUR - 3.5), 2)
for c in cues: c['t1'] = min(c['t1'], c0) if c['type'] != 'cta' else c['t1']
cues = [c for c in cues if c['t1'] - c['t0'] > 0.25]
first_title = next((c.get('text') for c in cues if c['type'] == 'title' and c.get('text')), '')
cta_text = cta.get('text') or BR.get('title') or first_title   # never an empty end card: fall back to the piece's own headline
if cta_text or cta.get('date') or cta.get('kicker'):
    cues.append({'type': 'cta', 't0': c0, 't1': DUR, 'kicker': cta.get('kicker', BR.get('kicker', '')), 'text': cta_text, 'date': cta.get('date', ''), 'sub': cta.get('sub', '')})
else:   # nothing to say at the end: let the last cue hold instead of an empty card
    for c in cues: c['t1'] = DUR if c is cues[-1] else c['t1']
said = ' ' + ' '.join(l['text'] for l in L).lower() + ' ' + json.dumps(BR).lower() + ' '
pick = lambda ws: [w for w in dict.fromkeys(str(x).strip() for x in (ws or []) if str(x).strip()) if re.search(r'(?<![a-z0-9])' + re.escape(w.lower()) + r'(?![a-z0-9])', said)][:24]
key, emph = pick(sb.get('key')), pick(sb.get('emphasis'))   # styles read these through M.key / M.hero (engine/motion.js); only words actually said
TL = {'title': BR.get('title', 'Explainer'), 'mode': 'narration', **({'key': key} if key else {}), **({'emphasis': emph} if emph else {}), 'W': 1920, 'H': 1080, 'FPS': 30, 'duration': DUR, 'audio': '../../audio/track.mp3', 'cues': cues,
      'storyboard': src, 'dropped': dropped, 'unused': {'facts': [], 'captions': []}}
open(f'{J}/content/timeline.js', 'w').write('window.TIMELINE=' + json.dumps(TL) + ';\n'); json.dump(TL, open(f'{J}/content/timeline.json', 'w'), indent=1)
print(json.dumps({'cues': len(cues), 'by_type': {k: sum(1 for c in cues if c['type'] == k) for k in sorted({c['type'] for c in cues})}, 'storyboard': src, 'dropped': len(dropped)}))
