# build-catalog.py: write skills/motion-studio/styles/CATALOG.md and app/public/catalog.json, listing every style
# available across the three libraries:
#   native (engine/styles/*.md; render any timeline in this engine and the app) · lemo-opuscar (51 film styles,
#   community/lemo-opuscar) · huashu-art-motion (57 art recipes, skills/mg-huashu-art-motion). Run from the repo root.
import glob, json, os, re
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FILM = ['swiss', 'signal', 'morph', 'riot', 'aurora']
nat = []
for p in sorted(glob.glob(f'{R}/engine/styles/*.md')):
    n = os.path.basename(p)[:-3]; t = open(p).read()
    title = (re.search(r'^#\s+(.+)$', t, re.M) or [None, n])[1]
    body = [l.strip() for l in t.splitlines() if l.strip() and not l.startswith('#')]
    src = next((l for l in body if re.search(r'source', l, re.I)), '')
    nat.append(dict(lib='native', slug=n, title=re.sub(r'^\w+\s+[—-]\s+', '', title).strip('"“” '), pitch=re.sub(r'^\W*(one-line )?pitch\W*', '', re.sub(r'\*\*', '', body[0] if body else ''), flags=re.I)[:200],
                    film=n in FILM, ported='lemo' in src.lower() or 'huashu' in src.lower(), trigger=f'/motion-studio … style {n}  ·  app: pick "{n}"'))
lemo = []
for p in sorted(glob.glob(f'{R}/community/lemo-opuscar/styles/*/style.json')):
    d = json.load(open(p)); s = d['slug']
    lemo.append(dict(lib='lemo-opuscar', slug=s, title=d['en'], category=d.get('category_en', ''), pitch=d.get('line', ''), uses=d.get('uses', []),
                     poster=f'/community/lemo-opuscar/styles/{s}/poster.jpg' if os.path.exists(os.path.dirname(p) + '/poster.jpg') else None,
                     spec=f'community/lemo-opuscar/styles/{s}/STYLE.md', trigger=f"/mg-lemo-opuscar Use lemo-opuscar's {d['en']} style …"))
hua = []
for p in sorted(glob.glob(f'{R}/skills/mg-huashu-art-motion/references/风格配方/*.md')):
    t = open(p).read(); h = (re.search(r'^#\s+(.+)$', t, re.M) or [None, os.path.basename(p)])[1]
    hua.append(dict(lib='huashu-art-motion', slug=os.path.basename(p)[:-3], title=h.strip(), spec=os.path.relpath(p, R), trigger=f'/mg-huashu-art-motion use the {os.path.basename(p)[3:-3]} recipe …'))
# link each library entry to the engine style ported from it (its .md Source line names the lemo slug or the huashu recipe id)
src_of = {}
for p in glob.glob(f'{R}/engine/styles/*.md'):
    t = open(p).read()
    m = re.search(r'lemo-opuscar(?:/styles/|,\s*styles/)([a-z0-9-]+)', t) or re.search(r'(?:recipe\s+|风格配方/)([0-9]{2}_[a-z0-9_]+)', t)
    if m: src_of.setdefault(m.group(1).removesuffix('.md'), os.path.basename(p)[:-3])
for x in lemo + hua:
    if x['slug'] in src_of: x['ported_as'] = src_of[x['slug']]
for n in nat:
    n['family'] = next((x.get('category') or 'Art history' for x in lemo + hua if x.get('ported_as') == n['slug']), 'Library' if not n['film'] else 'Film')
json.dump({'native': nat, 'lemo': lemo, 'huashu': hua}, open(f'{R}/app/public/catalog.json', 'w'), ensure_ascii=False, indent=1)
L = ['# Style catalogue', '', f'{len(nat)} native styles render in this engine and in the motion-video app (any song, beat and word synced).',
     f'{len(lemo)} lemo-opuscar film styles and {len(hua)} huashu-art-motion art recipes are available through their Claude skills. Each can be',
     'ported to a native style by following `engine/STYLE_API.md` with its spec as the reference; ported ones are marked ⇢ and are selectable in the app.', '',
     '## Native (motion-studio engine)', '', '| Style | | Pitch | Trigger |', '|---|---|---|---|']
L += [f"| `{s['slug']}` | {'film-proven' if s['film'] else ('⇢ ported' if s['ported'] else 'library')} | {s['title']}: {s['pitch'][:120].replace('|', '/')} | `{s['trigger'].split('  ·')[0]}` |" for s in nat]
L += ['', '## lemo-opuscar (MIT, github.com/lemomo-ai/lemo-opuscar): narrated films, 30–60 min each', '', '| Style | Category | Logline of its sample film | Good for |', '|---|---|---|---|']
L += [f"| **{s['title']}** (`{s['slug']}`) | {s['category']} | {s['pitch'][:110]} | {', '.join(s['uses'])} |" for s in lemo]
L += ['', '## huashu-art-motion (MIT, github.com/alchaincyf/huashu-art-motion): art-history animation recipes (Chinese)', '', '| Recipe | Title |', '|---|---|']
L += [f"| `{s['slug']}` | {s['title']} |" for s in hua]
L += ['', 'Some huashu recipes imitate named living artists or studio IP (for example Ghibli, Shinkai, Rick and Morty, Kirby). Avoid them for government or brand work.']
os.makedirs(f'{R}/skills/motion-studio/styles', exist_ok=True)
open(f'{R}/skills/motion-studio/styles/CATALOG.md', 'w').write('\n'.join(L) + '\n')
print(len(nat), 'native ·', len(lemo), 'lemo ·', len(hua), 'huashu')
