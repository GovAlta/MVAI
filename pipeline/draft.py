# draft.py <jobdir> — AI draft of a walkthrough spec from a transcript + an ordered set of images.
# In:  content/draft-input.json {transcript, type, theme, title?, subtitle?, voice?, footer?, images: [{name, note?}] (in order)}
#      src/assets/<name> (the uploaded raster images, same order)
# Out: content/spec.json (valid against app/schemas/walkthrough.schema.json), content/draft-report.json (image→scene matching)
# 1. vision:     Claude reads each image → kind, caption, keywords, UI elements with regions [x,y,w,h] (fractions)
# 2. storyboard: Claude writes the spec. Narration is the transcript, verbatim, split into scenes (nothing added but short
#                title/chapter/closing lines it labels as such). Images go to their best-matching section, keeping their order.
#                Focus callouts reuse the vision regions; icons come from the built-in inventory.
# 3. checks:     schema, image order (monotonic), every image used once, transcript coverage (≥ 95% of words); one repair pass.
import sys, os, re, json, base64, io, ssl, urllib.request, concurrent.futures as cf, difflib
J = sys.argv[1]; ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IN = json.load(open(f'{J}/content/draft-input.json'))
URL, KEY = os.environ.get('ENT_TOOLS_URL'), os.environ.get('ENT_TOOLS_API_KEY')
MODEL = os.environ.get('MV_DRAFT_MODEL', 'claude-sonnet-5-5')
ctx = ssl.create_default_context()
if os.path.exists(os.environ.get('MV_CA_BUNDLE', '')): ctx.load_verify_locations(os.environ['MV_CA_BUNDLE'])
def say(stage, pct, detail=''): print(f'STAGE {stage} {pct:.0f} {detail}', file=sys.stderr, flush=True)
if not URL or not KEY: sys.exit('Drafting needs ENT_TOOLS_URL and ENT_TOOLS_API_KEY (Claude via Ent Tools).')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import classification as _cls
_label = IN.get('classification')
if _label and not _cls.drafting_allowed(_label):
    sys.exit(f'Drafting sends the transcript and screenshots to Claude on Google Vertex AI, which is approved up to Protected B. "{_label}" is above that, so this draft stops.')

DRAFT_USAGE = {'calls': 0, 'in_tokens': 0, 'out_tokens': 0}
DRAFT_USAGE_DIR = os.path.join(sys.argv[1], 'content') if len(sys.argv) > 1 and os.path.isdir(os.path.join(sys.argv[1], 'content')) else '.'
def claude(content, max_tokens=8000, system=None):
    body = {'model': MODEL, 'max_tokens': max_tokens, 'messages': [{'role': 'user', 'content': content}]}
    if system: body['system'] = system
    req = urllib.request.Request(f'{URL}/v1/proxy/anthropic/v1/messages', data=json.dumps(body).encode(),
                                 headers={'X-API-Key': KEY, 'Content-Type': 'application/json', 'anthropic-version': '2023-06-01'})
    with urllib.request.urlopen(req, context=ctx, timeout=600) as r: d = json.load(r)
    u = d.get('usage') or {}; DRAFT_USAGE['calls'] += 1; DRAFT_USAGE['in_tokens'] += int(u.get('input_tokens') or 0); DRAFT_USAGE['out_tokens'] += int(u.get('output_tokens') or 0)
    try: json.dump(DRAFT_USAGE, open(os.path.join(DRAFT_USAGE_DIR, 'draft-usage.json'), 'w'))   # priced by the server (usage limits)
    except Exception: pass
    return ''.join(b.get('text', '') for b in d['content'] if b.get('type') == 'text')
def first_json(txt):
    m = re.search(r'```(?:json)?\s*(\{.*?\})\s*```', txt, re.S) or re.search(r'(\{.*\})', txt, re.S)
    return json.loads(m.group(1))

# ---------- 1. vision ----------
from PIL import Image
images = IN.get('images') or []
def b64(path):
    with Image.open(path) as im:
        im = im.convert('RGB'); w, h = im.size; s = min(1.0, 1400 / max(w, h)); im = im.resize((int(w * s), int(h * s)))
        bio = io.BytesIO(); im.save(bio, 'JPEG', quality=86); return base64.b64encode(bio.getvalue()).decode(), (w, h)
VISION = '''Look at this image, which will appear in a narrated explainer or walkthrough video. Return ONLY JSON:
{"kind":"screenshot|photo|illustration|diagram|chart|logo|other","caption":"one plain sentence of what it shows",
 "keywords":["8-15 words a narrator might say when this is on screen"],
 "text_on_image":"key visible text (titles, buttons, headings), short",
 "elements":[{"label":"short name of a UI element or area (button, field, menu, chart bar...)","region":[x,y,w,h]}]}
regions are fractions of the image width/height (0-1), tight around the element. List up to 10 of the most important elements. Never guess text you cannot read.'''
def see(i, im):
    path = os.path.join(J, 'src', 'assets', os.path.basename(im['name']))
    data, (w, h) = b64(path)
    out = first_json(claude([{'type': 'image', 'source': {'type': 'base64', 'media_type': 'image/jpeg', 'data': data}},
                             {'type': 'text', 'text': VISION + (f"\nUploader's note: {im['note']}" if im.get('note') else '')}], 1500))
    out.update(index=i, name=im['name'], w=w, h=h); return out
seen = []
if images:
    with cf.ThreadPoolExecutor(6) as ex:
        futs = [ex.submit(see, i, im) for i, im in enumerate(images)]
        for n, f in enumerate(cf.as_completed(futs)): say('vision', 100 * (n + 1) / len(futs), f'image {n + 1}/{len(futs)} read'); seen.append(f.result())
seen.sort(key=lambda x: x['index'])
json.dump(seen, open(f'{J}/content/vision.json', 'w'), indent=1)

# ---------- 2. storyboard ----------
schema = open(f'{ROOT}/app/schemas/walkthrough.schema.json').read()
spots = [s['name'] for s in json.load(open(f'{ROOT}/app/public/vectors.json'))['spots']]
words_target = len(IN['transcript'].split())
EDIT = IN.get('edit', 'verbatim')
if EDIT == 'plain':
    NARRATION_RULE = ('Narration = the transcript, in order, split into scenes of 1-4 sentences (about 15-70 words), REWRITTEN to pass rule 8. Keep every fact, '
                      'number, name, step and caveat; do not add any. Keep the speaker\'s meaning and order. You may add a one-sentence opening line and short chapter headings '
                      '(chapter scenes may have no narration and duration 2.5).')
    NUMBERS_RULE = 'in narration write numbers as words ("three days").'
    EXTRA_SCOPE = ', and the narration'
else:
    NARRATION_RULE = ('Narration = the transcript, verbatim and in order, split into scenes of 1-4 sentences (about 15-70 words). Do not paraphrase, drop or add '
                      'content. The only extra lines allowed: a one-sentence opening title line and short chapter headings (chapter scenes may have no narration and duration 2.5).')
    NUMBERS_RULE = "narration keeps the transcript's wording."
    EXTRA_SCOPE = ''
RULES = f'''You are building a narrated, animated slide video spec. Return ONLY one JSON object valid against the JSON Schema below.
Video type: {IN.get('type', 'walkthrough')}. Theme: {IN.get('theme', 'civic')}. Voice: {IN.get('voice', 'Matilda')}. Title: {IN.get('title') or '(write a short one from the transcript)'}.
Footer: {json.dumps(IN.get('footer'))}.

HARD RULES
1. {NARRATION_RULE}
2. Images: there are {len(seen)} images, given in the uploader's ORDER (index 0..{len(seen) - 1}). Use every image, in that order (an image's
   first scene must come after the previous image's scenes). Put each image on the scenes whose narration best matches its caption, keywords and visible text.
   While the narration keeps describing controls visible on the same screenshot, KEEP that screenshot for the following scenes (one scene per 1-4
   sentences) with new focus callouts on each control named, instead of switching to bullet or compare slides. Use text-only slides only for narration
   that no screenshot shows.
   Define assets as {{"img<index>": {{"upload": "<name>", "kind": ..., "alt": <caption>}}}}.
3. Scene types: screenshots → "image" (motion "focus") with 1-4 focus items whose `region` comes from that image's elements and whose `cue` is a
   phrase copied EXACTLY from the scene's narration that names that element; photos/illustrations → "image" (motion "kenburns") or "split" with bullets.
   Use "bullets", "steps", "stats", "compare", "diagram", "quote" for narration without images when the content fits; "chapter" every 3-8 scenes to
   structure long videos; start with "title" and end with "cta".
4. Bullets/steps/stats: short on-screen text drawn from the narration (never new facts); each has a `cue` copied exactly from the narration.
5. Icons: you may set `icon` on bullets/steps/stats/diagram nodes/title/chapter/cta to a Lucide icon name (lowercase-hyphen, e.g. shield-check,
   file-text, users, calendar-days, circle-check). For slides without an image you may add a vector asset {{"vector": "spot:<name>"}} from: {', '.join(spots)}.
6. Transitions: "fade" by default, "slide" between steps of a process, "zoom" into a chapter, "cut" for rapid lists.
7. Numbers on screen as digits; {NUMBERS_RULE}
8. WRITING (applies to every word you write yourself: titles, chapter names, bullets, steps, labels, callouts, CTA{EXTRA_SCOPE}):
   ASD-STE100 Simplified Technical English and plain spoken English for a listener who hears it once.
   - Sentences of 25 words or fewer; instructions (imperatives) of 20 or fewer; one idea per sentence; active voice; present tense.
   - Simple approved words: use (not utilize/leverage), about (not approximately), more (not additional), make sure (not ensure),
     start (not commence/initiate), help (not facilitate/assist), show (not demonstrate/indicate), get (not obtain), through (not via), to (not in order to).
   - No em or en dashes, no semicolons joining sentences, no rhetorical questions, no fragments in narration, no sentences that start with an -ing word.
   - No softeners (just, simply, really, quietly, basically, actually) and no hype (seamless, powerful, revolutionary, unlock, empower, effortless).
   - "Select", not "click". Spell out an acronym the first time it is said ("Accounts Payable, or AP").
   - Never add a fact, number, name, date or claim that is not in the transcript or the image text.

JSON SCHEMA
{schema}
'''
def describe():
    return '\n'.join(f"[{s['index']}] {s['name']} · {s.get('kind')} · {s.get('caption')} · keywords: {', '.join(s.get('keywords', []))} · text: {s.get('text_on_image', '')} · elements: " +
                     '; '.join(f"{e['label']} {e['region']}" for e in s.get('elements', [])[:10]) for s in seen) or '(no images)'
say('storyboard', 10, f'{words_target} transcript words · {len(seen)} images')
prompt = RULES + f'\n\nIMAGES (in order)\n{describe()}\n\nTRANSCRIPT\n{IN["transcript"]}\n\nReturn the JSON spec now.'
spec = first_json(claude([{'type': 'text', 'text': prompt}], 16000))

# ---------- 3. checks (+ one repair pass) ----------
import jsonschema
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from narration_check import check_spec, summary as style_summary
ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split()
TENS = 'twenty thirty forty fifty sixty seventy eighty ninety'.split()
def say_num(n):
    if n < 20: return ONES[n]
    if n < 100: return TENS[n // 10 - 2] + ('' if n % 10 == 0 else ' ' + ONES[n % 10])
    if n < 1000: return ONES[n // 100] + ' hundred' + ('' if n % 100 == 0 else ' and ' + say_num(n % 100))
    return None
def facts_lost(src, out):
    # numbers and names in the transcript that appear nowhere in the spec (a number counts as digits or as words)
    flat = ' ' + ' '.join(re.sub(r'[^a-z0-9.%$]+', ' ', out.lower().replace(',', '')).split()) + ' '
    lost = []
    for n in sorted(set(re.findall(r'\d[\d,]*(?:\.\d+)?', src))):
        v = n.replace(',', ''); w = say_num(int(v)) if v.isdigit() and int(v) < 1000 else None
        if f' {v} ' not in flat and f' {v}%' not in flat and not (w and f' {w} ' in flat): lost.append(n)
    starts = {m.start(1) for m in re.finditer(r'(?:^|[.!?]\s+)(\w)', src)}
    for m in re.finditer(r'\b[A-Z][a-zA-Z]+(?: [A-Z][a-zA-Z]+)*\b', src):
        name = m.group(0)
        if m.start() in starts and ' ' not in name: continue          # an ordinary sentence-initial word
        if name.lower() not in out.lower() and name not in lost: lost.append(name)
    return lost
V = jsonschema.Draft202012Validator(json.loads(schema))
norm = lambda s: re.sub(r'[^a-z0-9]+', ' ', s.lower()).split()
def problems(sp):
    out = [f"{'/'.join(map(str, e.path))}: {e.message}" for e in list(V.iter_errors(sp))[:10]]
    order = [int(re.sub(r'\D', '', s['image']) or -1) for s in sp.get('scenes', []) if s.get('image', '').startswith('img')]
    if order != sorted(order): out.append(f'images are out of order: {order}')
    if seen and sorted(set(order)) != list(range(len(seen))): out.append(f'every image 0..{len(seen) - 1} must be used at least once, in order (used {order})')
    nar = [w for s in sp.get('scenes', []) for w in norm(s.get('narration', ''))]; src = norm(IN['transcript'])
    m = sum(b.size for b in difflib.SequenceMatcher(None, src, nar, autojunk=False).get_matching_blocks())  # transcript words matched in order
    if EDIT != 'plain' and src and m / len(src) < 0.95: out.append(f'narration covers only {100 * m / len(src):.0f}% of the transcript words; it must be verbatim')
    if EDIT == 'plain':
        lost = facts_lost(IN['transcript'], json.dumps(sp, ensure_ascii=False))
        if lost: out.append('the rewrite dropped these facts from the transcript; put each back in the narration or on screen: ' + ', '.join(lost[:20]))
    style = check_spec(sp)
    for f in style:
        if f['level'] == 'info' or (EDIT != 'plain' and f['field'] == 'narration'): continue   # verbatim: the speaker's words are reported, not changed
        out.append(f"{f['scene']} {f['field']}: {f['rule']}: \"{f['text'][:80]}\" ({f['fix']})")
    for s in sp.get('scenes', []):
        n = ' '.join(norm(s.get('narration', '')))
        for k in ('bullets', 'stats', 'steps', 'focus'):
            for it in s.get(k, []) or []:
                if it.get('cue') and ' '.join(norm(it['cue'])) not in n: out.append(f"{s.get('id', '?')}: cue \"{it['cue']}\" not in its narration")
    return out, (m / len(src) if src else 1)
probs, cov = problems(spec)
if probs:
    say('storyboard', 70, f'repairing {len(probs)} issue(s)')
    spec = first_json(claude([{'type': 'text', 'text': prompt}, {'type': 'text', 'text': 'Your previous answer:\n' + json.dumps(spec) + '\n\nFix these problems and return the full corrected JSON only:\n- ' + '\n- '.join(probs[:25])}], 16000))
    probs, cov = problems(spec)
for s in spec.get('scenes', []):   # drop cues that still don't match (the build would stagger them anyway)
    n = ' '.join(norm(s.get('narration', '')))
    for k in ('bullets', 'stats', 'steps', 'focus'):
        for it in s.get(k, []) or []:
            if it.get('cue') and ' '.join(norm(it['cue'])) not in n: it.pop('cue')
spec['classification'] = IN.get('classification') or spec.get('classification') or 'Unclassified'   # unclassified unless the requester says otherwise
json.dump(spec, open(f'{J}/content/spec.json', 'w'), indent=1)
match = [{'image': s.get('image'), 'scene': s.get('id'), 'type': s.get('type'), 'narration': (s.get('narration') or '')[:90]} for s in spec.get('scenes', []) if s.get('image')]
style = check_spec(spec)
report = {'model': MODEL, 'edit': EDIT, 'scenes': len(spec.get('scenes', [])), 'images': len(seen), 'coverage': round(cov, 3), 'remaining_issues': probs, 'matches': match,
          'writing': {'counts': style_summary(style), 'findings': style,
                      'note': 'Narration is your words, verbatim: these are reported, not changed. Send edit: "plain" to have the AI rewrite it to the rules.' if EDIT != 'plain' else
                              'Narration was rewritten to Simplified Technical English and plain spoken English; check that it still says what you mean.'}}
json.dump(report, open(f'{J}/content/draft-report.json', 'w'), indent=1)
say('storyboard', 100, f"{report['scenes']} scenes · " + (f'coverage {100 * cov:.0f}%' if EDIT != 'plain' else 'rewritten to plain English') + f" · writing {report['writing']['counts']['error']} errors, {report['writing']['counts']['warn']} warnings" + (f' · {len(probs)} issue(s) left' if probs else ''))
print(json.dumps(report))
