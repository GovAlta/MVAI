import json, os, copy
# python3 scripts/make_agency_schema.py: builds app/schemas/kits/goa-agency.schema.json from the kit's fragments
# (goa-agency.frame.json, .story, .data, .time, .structure: each {"$defs": {type: schema}}) and the spec-level fields of goa-kinetic
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(R)
D = 'app/schemas/kits'; base = json.load(open(f'{D}/goa-kinetic.schema.json'))
defs = {}
for part in ['frame', 'story', 'data', 'time', 'structure', 'quiz']:
    f = f'{D}/goa-agency.{part}.json'
    if not os.path.exists(f): print('missing fragment', f); continue
    for k, v in json.load(open(f))['$defs'].items():
        if k in defs: raise SystemExit(f'type {k} defined twice ({part})')
        defs[k] = v
common = json.load(open(f'{D}/goa-agency.frame.json'))['$common']
props = copy.deepcopy(base['properties'])
props['kit'] = {'const': 'goa-agency'}
props['theme'] = {'enum': ['agency-light', 'agency-dark']}
props['kit_options'] = {'type': 'object', 'additionalProperties': False, 'description': 'Event details used by the splash, end card and chrome; every field is optional.',
  'properties': {'event': {'type': 'string', 'maxLength': 24, 'description': 'Event name (default "Agency")'}, 'year': {'type': 'string', 'maxLength': 8},
   'date': {'type': 'string', 'maxLength': 40, 'description': 'e.g. "Dec. 7–9, 2026"'}, 'place': {'type': 'string', 'maxLength': 48, 'description': 'e.g. "Edmonton · Calgary"'},
   'host': {'type': 'string', 'maxLength': 80, 'description': 'e.g. "Ministry of Technology and Innovation"'}, 'host_label': {'type': 'string', 'maxLength': 24, 'description': 'Default "Hosted by"'},
   'series': {'type': 'string', 'maxLength': 40, 'description': 'Series line on title cards, e.g. "Explainer 03"'}, 'banner': {'type': 'boolean', 'description': 'false hides the Agency banner top-left'},
   'transition': {'enum': ['sweep', 'rise', 'iris', 'cut'], 'description': 'Default scene transition'}, 'logo': {'type': 'boolean'}, 'rail': {'type': 'boolean'}, 'bar': {'type': 'boolean', 'description': 'false hides the bottom bar (covers and stills)'}, 'pulses': {'type': 'boolean', 'description': 'false stops the travelling signals (stills)'}, 'chip': {'type': 'boolean', 'description': 'false leaves the microchip off the splash'}}}
item = {'type': 'object', 'required': ['type'], 'properties': {'type': {'enum': sorted(defs)}, **{k: v for k, v in common.items() if k != 'type'}},
        'allOf': [{'if': {'properties': {'type': {'const': k}}, 'required': ['type']}, 'then': {'$ref': f'#/$defs/{k}'}} for k in sorted(defs)]}
props['scenes'] = {'type': 'array', 'minItems': 1, 'items': item}
out = {'$schema': base['$schema'], 'title': 'goa-agency video spec', 'type': 'object', 'required': ['kit', 'scenes'], 'properties': props, '$defs': defs}
if 'additionalProperties' in base: out['additionalProperties'] = base['additionalProperties']
json.dump(out, open(f'{D}/goa-agency.schema.json', 'w'), indent=1, ensure_ascii=False)
print(f'goa-agency.schema.json: {len(defs)} scene types')
