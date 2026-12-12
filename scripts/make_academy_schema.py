import json, os, copy
# python3 scripts/make_academy_schema.py: app/schemas/kits/goa-academy.schema.json = every goa-agency scene type (restyled by the academy
# skin) + the academy fragments (goa-academy.frame / .learn / .ai) + goa-kinetic's walk. Run after make_agency_schema.py.
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(R)
D = 'app/schemas/kits'; ag = json.load(open(f'{D}/goa-agency.schema.json')); kin = json.load(open(f'{D}/goa-kinetic.schema.json'))
defs = {k: v for k, v in ag['$defs'].items() if k not in ('splash', 'end')}   # the Agency event opener and closer stay with goa-agency
for part in ['frame', 'learn', 'ai']:
    f = f'{D}/goa-academy.{part}.json'
    if not os.path.exists(f): print('missing fragment', f); continue
    for k, v in json.load(open(f))['$defs'].items():
        if k in defs: raise SystemExit(f'type {k} defined twice ({part})')
        defs[k] = v
defs['walk'] = copy.deepcopy(kin['$defs']['walk'])   # the goa-kinetic app walkthrough, fitted between the academy banner and bar
for v in defs.values():   # the academy transitions on every type
    if 'transition' in v.get('properties', {}): v['properties']['transition'] = {'enum': ['tab', 'sweep', 'rise', 'iris', 'cut', 'fade', 'slide', 'wipe', 'zoom'], 'description': 'tab = the academy page wipe (default)'}
ACC = ['blue', 'teal', 'green', 'gold', 'coral', 'violet', 'purple', 'lilac', 'pink', 'rose', 'orange', 'yellow', 'cyan', 'maroon', 'navy']
def fix_accent(o):   # the academy colour names (teal, gold, violet) on every accent field
    if isinstance(o, dict):
        for k, v in o.items():
            if k == 'accent' and isinstance(v, dict) and 'enum' in v: v['enum'] = ACC
            else: fix_accent(v)
    elif isinstance(o, list): [fix_accent(x) for x in o]
fix_accent(defs)
WORDS = {   # the common fields in academy terms (the agency fragments describe the circuit-board look)
  'ground': {'enum': ['board', 'paper', 'night', 'navy', 'spectrum'], 'description': 'board = white graph paper, paper = cool grey graph paper, night = slate, navy = GoA navy, spectrum = a solid block of the accent. academy-dark swaps board to night and paper to navy'},
  'label': {'type': 'string', 'maxLength': 28, 'description': 'Small mono tag top-left of the content (e.g. "Module 2 · Prompts")'},
  'traces': {'type': 'boolean', 'description': 'true draws the coloured line bus on a content screen (title and chapter draw it by default)'},
  'banner': {'type': 'boolean', 'description': 'false hides the Academy banner on this scene'},
  'chapter': {'type': 'string', 'maxLength': 60, 'description': 'Starts a chapter of this name: a tick on the whole-lesson progress line'}}
for v in defs.values():
    for k, w in WORDS.items():
        if k in v.get('properties', {}): v['properties'][k] = copy.deepcopy(w)
defs['title']['description'] = 'A topic title card on graph paper: a mono kicker, the headline (its words rise as they are spoken), the coloured line bus that becomes the underline, a subtitle and the learning path.'
defs['chapter']['description'] = 'A section break on slate: a big number in the accent and the chapter title with the coloured line bus; adds a tick to the whole-lesson progress line.'
defs['walk']['description'] = ('An app walkthrough on a screenshot or screen recording (from goa-kinetic), fitted between the Academy banner and the bar: '
  'a teal box follows what the voice names, the cursor glides and clicks, fields fill by typing, pages change. Needs image (an asset id) and actions[].')
props = copy.deepcopy(ag['properties']); props['kit'] = {'const': 'goa-academy'}; props['theme'] = {'enum': ['academy-light', 'academy-dark']}
props['kit_options'] = {'type': 'object', 'additionalProperties': False, 'description': 'Course details for the opener, chrome and end card; all optional.',
  'properties': {'course': {'type': 'string', 'maxLength': 80}, 'lesson': {'type': 'integer', 'minimum': 1, 'maximum': 99}, 'lessons': {'type': 'integer', 'minimum': 1, 'maximum': 99},
   'lesson_title': {'type': 'string', 'maxLength': 90}, 'instructor': {'type': 'string', 'maxLength': 80}, 'brand': {'type': 'string', 'maxLength': 30, 'description': "Default 'AI Academy' (shown as 'Alberta AI Academy')"},
   'transition': {'enum': ['tab', 'sweep', 'rise', 'iris', 'cut']}, 'bar': {'type': 'boolean'}, 'pulses': {'type': 'boolean'}, 'logo': {'type': 'boolean'}, 'rail': {'type': 'boolean'}}}
props['voice'] = copy.deepcopy(props['voice'])   # Academy voices: Verity, Tristan, or Other by id; none = Simon (pipeline/official_voices.json)
props['voice']['properties']['name'] = {'type': 'string', 'description': 'Verity or Tristan (the Alberta AI Academy instructors, official voices with fixed settings), or any other voice name or id from GET /api/v1/voices. Leave voice out for Simon, the Agency 2026 narrator (the Academy default).', 'examples': ['Verity', 'Tristan']}
props['voice']['properties']['voice_id'] = {'type': 'string', 'pattern': '^[A-Za-z0-9]{18,24}$', 'description': 'Other: an ElevenLabs voice id; wins over name.'}
props['voice']['description'] = 'Narrator. Verity ({"name": "Verity"}), Tristan ({"name": "Tristan"}), or Other ({"voice_id": "<id>"}). Default: Simon, the Agency narrator. Keep one voice for a whole course.'
it = props['scenes']['items']; it['properties']['type'] = {'enum': sorted(defs)}
it['properties'].pop('highlight', None)   # each type defines its own highlight (headline words, or code line ranges)
fix_accent(it); it['properties']['transition'] = {'enum': ['tab', 'sweep', 'rise', 'iris', 'cut', 'fade', 'slide', 'wipe', 'zoom']}
it['allOf'] = [{'if': {'properties': {'type': {'const': k}}, 'required': ['type']}, 'then': {'$ref': f'#/$defs/{k}'}} for k in sorted(defs)]
out = {'$schema': ag['$schema'], 'title': 'goa-academy video spec', 'type': 'object', 'required': ['kit', 'scenes'], 'properties': props, '$defs': defs}
if 'additionalProperties' in ag: out['additionalProperties'] = ag['additionalProperties']
json.dump(out, open(f'{D}/goa-academy.schema.json', 'w'), indent=1, ensure_ascii=False)
print(f'goa-academy.schema.json: {len(defs)} scene types')

# docs/kits/goa-academy-index.md: one line per screen (what it is, the fields that switch it on), built from the schema so it never drifts
FAM = [('Lesson frame', 'goa-academy-frame.md', ['course-open', 'lesson-title', 'objectives', 'agenda', 'recap', 'lesson-end', 'title', 'chapter', 'statement', 'punch']),
  ('Quiz', 'goa-agency-quiz.md', ['quiz', 'quiz-answer']),
  ('Teaching', 'goa-academy-learn.md', ['knowledge-check', 'reflect', 'try-it', 'tip', 'do-dont', 'case-study', 'scenario', 'glossary', 'resources', 'module-map']),
  ('AI skills', 'goa-academy-ai.md', ['prompt', 'prompt-compare', 'code', 'instructor', 'demo-steps', 'ui-compare', 'model-flow', 'analogy']),
  ('Story', 'goa-agency-story.md', None), ('Data', 'goa-agency-data.md', None), ('Time and process', 'goa-agency-time.md', None),
  ('Structure', 'goa-agency-structure.md', None), ('App walkthrough', 'goa-kinetic-screen.md', ['walk'])]
COMMON = ['type', 'narration', 'duration', 'hold', 'id', 'label', 'ground', 'accent', 'transition', 'traces', 'chapter', 'highlight', 'logo', 'rail', 'chrome', 'banner', 'headlineCue']
frag = {p: list(json.load(open(f'{D}/goa-agency.{p}.json'))['$defs']) for p in ['story', 'data', 'time', 'structure']}
first = lambda d: (d.split('. ')[0].rstrip('.') + '.') if d else ''
def fields(v):
    req = [k for k in v.get('required', []) if k != 'type']
    opt = [k for k in v['properties'] if k not in COMMON and k not in req and not k.endswith('Cue')]
    return ', '.join([f'**{k}**' for k in req] + [f'`{k}`' for k in opt[:9]]) + (' …' if len(opt) > 9 else '')
L = ['# goa-academy: screen index', '',
  'Every screen the `goa-academy` kit draws (' + str(len(defs)) + ' types). To use one, add a scene with `"type"` set to its name; **bold** fields are',
  'required, the others are optional (the most used shown; the full list is in `schema`, the full field guide in the section of the same name).',
  'Every scene also takes the common fields: `narration` (voiced word for word; the scene lasts as long as it), `duration` (seconds, for a',
  'silent scene), `hold` (extra seconds after the narration), `id`, `ground` (board, paper, night, navy, spectrum), `accent` (blue, teal,',
  'green, gold, coral, violet), `transition` (tab by default), `chapter` (a tick on the progress line) and `label`. Cue fields',
  '(`headlineCue`, `cue` on items) take a phrase from that scene\'s narration.', '']
seen = set()
for name, doc, ts in FAM:
    if ts is None: ts = [k for k in frag[doc.split('-')[2].split('.')[0]] if k in defs]
    L += [f'## {name}', '', f'Field guide: `docs/kits/{doc}`.', '', '| screen | what it shows | fields |', '|---|---|---|']
    for t in ts:
        v = defs[t]; seen.add(t)
        L.append(f'| `{t}` | {first(v.get("description", "")).replace("|", "/")} | {fields(v)} |')
    L.append('')
rest = sorted(set(defs) - seen)
if rest: raise SystemExit(f'index misses {rest}')
open('docs/kits/goa-academy-index.md', 'w').write('\n'.join(L))
print('docs/kits/goa-academy-index.md:', len(seen), 'screens')
