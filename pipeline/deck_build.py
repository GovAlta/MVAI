# deck_build.py <jobdir> — compile a walkthrough spec (content/spec.json) into a narrated, timed film.
#   1. validate   spec against app/schemas/walkthrough.schema.json, plus cue checks (warnings, not errors)
#   2. assets     url | data | upload | generate (gpt-image via Ent Tools) | screenshot (Playwright) → assets/<id>.<ext>
#   3. voice      one narration per scene (cached by text+voice+provider+model): ElevenLabs eleven_v4 with its alignment, or Google TTS
#                 (google-ca in Montréal / google global, pipeline/voice_google.py) with word timings heard back by faster-whisper
#   4. timing     scene = lead + voice + tail (+hold), or `duration`; every cue phrase → the time it is spoken
#   5. audio      scenes placed on one track, optional ducked music bed, −16 LUFS → audio/track.mp3 / .wav
#   6. timeline   content/timeline.js (docs/DECK_TIMELINE.md) + audio/beats.json, words.json for the app's narration map
# Progress on stderr: "STAGE <name> <pct> <detail>". Final JSON summary on stdout.
import sys, os, re, json, base64, hashlib, ssl, subprocess, urllib.request, urllib.parse, ipaddress, socket, shutil
import numpy as np
J = sys.argv[1]; ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SPEC = json.load(open(f'{J}/content/spec.json'))
URL, KEY = os.environ.get('ENT_TOOLS_URL'), os.environ.get('ENT_TOOLS_API_KEY')
MODEL = 'eleven_v4'; SR = 48000; LEAD, TAIL = 0.35, 0.75
ctx = ssl.create_default_context()
if os.path.exists(os.environ.get('MV_CA_BUNDLE', '')): ctx.load_verify_locations(os.environ['MV_CA_BUNDLE'])
def say(stage, pct, detail=''): print(f'STAGE {stage} {pct:.0f} {detail}', file=sys.stderr, flush=True)
warnings = []
norm = lambda s: re.sub(r'[^a-z0-9%$]+', ' ', str(s).lower()).strip()

# ---------- 1. validate ----------
say('validate', 0, 'checking the spec')
try:
    import jsonschema
    KIT = SPEC.get('kit')   # a kit (engine/kits/<kit>.js) brings its own scene types and schema (app/schemas/kits/<kit>.schema.json)
    if KIT and not re.fullmatch(r'[a-z0-9-]+', str(KIT)): sys.exit('kit must be a kit slug (lowercase letters, digits, hyphens)')
    kit_schema = f'{ROOT}/app/schemas/kits/{KIT}.schema.json' if KIT else None
    if KIT and not os.path.exists(f'{ROOT}/engine/kits/{KIT}.js'): sys.exit(f'Unknown kit "{KIT}"')
    if KIT and not os.path.exists(kit_schema): raise ImportError('no schema for this kit')
    schema = json.load(open(kit_schema if KIT else f'{ROOT}/app/schemas/walkthrough.schema.json'))
    errs = sorted(jsonschema.Draft202012Validator(schema).iter_errors(SPEC), key=lambda e: list(e.path))
    if errs: sys.exit('Spec is not valid:\n' + '\n'.join(f"- {'/'.join(map(str, e.path)) or '(root)'}: {e.message}" for e in errs[:12]))
except ImportError as e: warnings.append(f'structural validation skipped ({e})')
scenes = SPEC['scenes']
# quizzes (goa-agency / goa-academy `quiz`): the scene holds for its countdown after the question is read, unless the author set a hold
for _s in scenes:
    if _s.get('type') == 'quiz':
        _sec = float(_s.get('seconds', 10))
        if _s.get('narration') and 'hold' not in _s: _s['hold'] = _sec + 1.2
        elif not _s.get('narration'): _s['duration'] = max(float(_s.get('duration', 0)), _sec + 4.0)
# security classification: unclassified unless the requester says otherwise; shown on every frame and recorded with the job
CLASSIFICATION = str(SPEC.get('classification') or 'Unclassified').strip()[:40]
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import classification as _cls   # one policy for build, draft and check (pipeline/classification.py)
DATA_NOTICES, _stop = _cls.notices(SPEC)
if _stop: sys.exit('Data classification: ' + ' '.join(f"{n['rule']} ({n['fix']})" if n.get('fix') else n['rule'] for n in DATA_NOTICES if n['level'] == 'error'))
for _n in DATA_NOTICES:   # Protected A with narration, or an approved Protected B: recorded with the build, shown on the job
    if _n['level'] != 'error': warnings.append(f"data: {_n['rule']}")
for i, s in enumerate(scenes):
    s.setdefault('id', f's{i + 1:02d}')
    nar = norm(s.get('narration', ''))
    for kind in ('bullets', 'stats', 'steps', 'focus'):
        lst = s.get(kind)
        for it in (lst if isinstance(lst, list) else []):   # kits reuse these names for other shapes (goa-agency focus = a layer name)
            if isinstance(it, dict) and isinstance(it.get('cue'), str) and norm(it['cue']) not in nar: warnings.append(f"{s['id']}: cue \"{it['cue']}\" is not in the narration — staggered instead")
    for it in ((s.get('diagram') or {}).get('nodes') or []) if isinstance(s.get('diagram'), dict) else []:
        if isinstance(it, dict) and isinstance(it.get('cue'), str) and norm(it['cue']) not in nar: warnings.append(f"{s['id']}: cue \"{it['cue']}\" is not in the narration")
    if s.get('image') and s['image'] not in (SPEC.get('assets') or {}): sys.exit(f"Scene {s['id']} uses image \"{s['image']}\", which is not defined in assets")
# writing checks (pipeline/narration_check.py): Simplified Technical English + plain spoken narration. style_check: off | warn | strict
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from narration_check import check_spec, summary as style_summary, summary_by_group
mode = SPEC.get('style_check', 'warn')
style = [] if mode == 'off' else check_spec(SPEC)
json.dump({'mode': mode, 'counts': style_summary(style), 'by_group': summary_by_group(style), 'findings': style}, open(f'{J}/content/style-report.json', 'w'), indent=1)
for f in style:
    if f['level'] != 'info': warnings.append(f"{f['scene']} {f['field']}: {f['rule']} (\"{f['text'][:70]}\"): {f['fix']}")
if mode == 'strict' and any(f['level'] == 'error' for f in style):
    sys.exit('Writing check failed (style_check: strict):\n' + '\n'.join(f"- {f['scene']} {f['field']}: {f['rule']}: \"{f['text'][:90]}\" → {f['fix']}" for f in style if f['level'] == 'error'))
say('validate', 100, f'{len(scenes)} scenes' + (f' · {len(warnings)} warnings' if warnings else ''))

# ---------- theme colours (from the renderer's theme file, so vectors match the deck) ----------
sys.path.insert(0, os.path.join(ROOT, 'pipeline')); import vectors as VEC
def theme_colours(name, accent=None):
    pal = {'accent': '#1F4E9C', 'ink': '#14213D', 'surface': '#F4F6FA'}
    try:   # engine/deck-themes.js: T.<name> = { ... palette: { bg, surface, ink, ..., accent: '#...' } ... }
        src = open(os.path.join(ROOT, 'engine', 'deck-themes.js')).read()
        m = re.search(r'T\.' + re.escape(name) + r'\s*=\s*\{(.*?)(?=\n\s*T\.\w+\s*=|\Z)', src, re.S)
        blk = m.group(1) if m else ''
        pm = re.search(r'palette\s*:\s*\{(.*?)\}', blk, re.S); blk = pm.group(1) if pm else blk
        for k in ('accent', 'ink', 'surface'):
            mm = re.search(rf"(?<![\w-]){k}['\"]?\s*:\s*['\"](#[0-9A-Fa-f]{{6}})", blk)
            if mm: pal[k] = mm.group(1)
    except Exception: pass
    if accent: pal['accent'] = accent
    return pal
PAL = theme_colours(SPEC.get('theme', 'civic'), SPEC.get('accent'))
def vec_render(ref, out): return VEC.render(ref, PAL['accent'], PAL['ink'], PAL['surface'], out)

# ---------- 2. assets ----------
def private_host(h):
    try: return any(ipaddress.ip_address(a[4][0]).is_private or ipaddress.ip_address(a[4][0]).is_loopback or ipaddress.ip_address(a[4][0]).is_link_local for a in socket.getaddrinfo(h, None))
    except Exception: return True
def fetch(url, max_bytes=40e6):
    u = urllib.parse.urlparse(url)
    if u.scheme not in ('http', 'https') or private_host(u.hostname or ''): raise ValueError(f'image URL not allowed: {url}')
    with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'motion-video'}), timeout=60, context=ctx) as r:
        b = r.read(int(max_bytes) + 1)
    if len(b) > max_bytes: raise ValueError('image larger than 40 MB')
    return b
def ent(path, body):
    if not URL or not KEY: raise RuntimeError('ENT_TOOLS_URL / ENT_TOOLS_API_KEY are not set')
    for attempt in range(5):   # 429 / 5xx (e.g. too many parallel voice requests): back off and retry
        req = urllib.request.Request(f'{URL}{path}', data=json.dumps(body).encode(), headers={'X-API-Key': KEY, 'Content-Type': 'application/json'})
        try:
            with urllib.request.urlopen(req, context=ctx, timeout=600) as r: return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code not in (429, 500, 502, 503, 504) or attempt == 4: raise
            import time; time.sleep(2 * 2 ** attempt)
def sniff(b):
    if b[:8] == b'\x89PNG\r\n\x1a\n': return 'png'
    if b[:3] == b'\xff\xd8\xff': return 'jpg'
    if b[:4] == b'RIFF' and b[8:12] == b'WEBP': return 'webp'
    if b.lstrip()[:5] in (b'<?xml', b'<svg ') or b'<svg' in b[:400]: return 'svg'
    return 'png'
os.makedirs(f'{J}/assets', exist_ok=True)
# ---------- 3. voice (started first; runs alongside the assets) ----------
# provider (pipeline/classification.py): elevenlabs (Unclassified default) | google-ca (Montréal, the default for Protected A/B) | google (global)
# official voices (pipeline/official_voices.json): Verity and Tristan (fixed settings), Simon (the Agency narrator). A spec names one by
# name, or any other voice by voice.voice_id or voice.name; with no voice, a kit listed in a voice's defaults_for gets that voice (Academy: Simon)
OFFICIAL = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'official_voices.json')))['voices']
V = SPEC.get('voice') or {}
vname = V.get('voice_id') or V.get('name') or next((o['name'] for o in OFFICIAL if SPEC.get('kit') in o.get('defaults_for', [])), 'Matilda')
OV = next((o for o in OFFICIAL if str(vname).strip().lower() in (o['name'].lower(), o['voice_id'].lower())), None)
PROVIDER, _auto = _cls.voice_provider(SPEC)
import voice_google as VG
import eleven as EL
if PROVIDER != 'elevenlabs':
    GVOICE, _vnote = VG.voice_for(vname); GREGION = VG.region_of(PROVIDER)
    where = 'Google Cloud Text-to-Speech in Montréal (in Canada)' if PROVIDER == 'google-ca' else "Google's global endpoint (cross-border)"
    warnings.append(f"voice: narration by {where}, provider {PROVIDER}{' (chosen automatically for ' + CLASSIFICATION + ')' if _auto else ''}, voice {GVOICE}"
                    + (f'; {_vnote}' if _vnote else ''))
GMODELS = set()   # Google TTS models actually used (a preview model may fall back)
def voice_id(name):
    lv, ok = _cls.level(CLASSIFICATION), bool(SPEC.get('external_processing_ok'))
    def no_clone(v):   # a cloned ElevenLabs voice on Protected work needs the owner's approval (pipeline/classification.py)
        if lv >= 1 and not ok and str(v.get('category', '')).lower() in ('cloned', 'professional'):
            sys.exit(f'Data classification: "{CLASSIFICATION}": the voice "{v.get("name", name)}" is a cloned ElevenLabs voice (processed outside Canada). '
                     'Set "external_processing_ok": true once the content owner has approved it, or remove voice.provider to narrate with Google in Canada')
    if OV: return OV['voice_id']
    if re.fullmatch(r'[A-Za-z0-9]{18,24}', name):
        if lv >= 1 and not ok:
            try: no_clone(EL.call(f'/v1/voices/{name}', timeout=60))
            except urllib.error.HTTPError: pass
        return name
    vs = EL.call('/v1/voices', timeout=60)['voices']
    hit = next((v for v in vs if v['name'].split(' - ')[0].lower() == name.lower()), None) or next((v for v in vs if name.lower() in v['name'].lower()), None)
    if not hit: sys.exit(f'Unknown voice "{name}"')
    no_clone(hit)
    return hit['voice_id']
vid = None
os.makedirs(f'{J}/audio/scenes', exist_ok=True)
# what this build sent to paid services (cache hits cost nothing): content/usage.json, priced by the server.
# tts_chars: ElevenLabs characters; tts_chars_google: Google Cloud TTS (Gemini TTS) characters
USAGE = {'tts_chars': 0, 'tts_chars_google': 0, 'images': 0}
def tts_google(text):
    model = V.get('model') or None   # None: the preview model, falling back to gemini-2.5-flash-tts (voice_google.py)
    h = hashlib.sha256(json.dumps([text, GVOICE, V.get('speed', 1.0), PROVIDER, model or VG.PRIMARY]).encode()).hexdigest()[:20]
    mp3, wj = f'{J}/audio/scenes/{h}.mp3', f'{J}/audio/scenes/{h}.words.json'
    if not (os.path.exists(mp3) and os.path.exists(wj)):
        USAGE['tts_chars_google'] += len(text)
        audio, used = VG.synthesize(text, GVOICE, model=model, region=GREGION, speed=V.get('speed', 1.0))
        open(mp3 + '.part', 'wb').write(audio); os.replace(mp3 + '.part', mp3)
        json.dump({'model': used, 'align': VG.align_model()}, open(mp3 + '.meta.json', 'w'))
        json.dump(VG.align(mp3, text), open(wj, 'w'))   # Google gives no timings: heard back with faster-whisper, mapped onto the narration
    try: GMODELS.add(json.load(open(mp3 + '.meta.json'))['model'])
    except Exception: pass
    return mp3, wj
def tts(text):
    global vid
    if PROVIDER != 'elevenlabs': mp3, wj = tts_google(text)
    else:
        if vid is None: vid = voice_id(vname)
        fixed = bool(OV and OV.get('settings'))   # Verity, Tristan: their own settings (a spec's speed or style overrides that field)
        vs = ({**OV['settings'], **{k: V[k] for k in ('speed', 'style') if k in V}} if fixed else
              {'stability': 0.5, 'similarity_boost': 0.75, 'style': V.get('style', 0.2), 'use_speaker_boost': True, 'speed': V.get('speed', 1.0)})
        h = hashlib.sha256(json.dumps([text, vid, V.get('speed', 1.0), V.get('style', 0.2), MODEL] + ([vs] if fixed else [])).encode()).hexdigest()[:20]
        mp3, wj = f'{J}/audio/scenes/{h}.mp3', f'{J}/audio/scenes/{h}.words.json'
        if not (os.path.exists(mp3) and os.path.exists(wj)):
            USAGE['tts_chars'] += len(text)
            d = EL.call(f'/v1/text-to-speech/{vid}/with-timestamps?output_format=mp3_44100_128', {'text': text, 'model_id': MODEL,
                  'voice_settings': vs})
            open(mp3, 'wb').write(base64.b64decode(d['audio_base64']))
            a = d['alignment']; words, w, ws, we = [], '', None, None
            for c, s, e in zip(a['characters'] + [' '], a['character_start_times_seconds'] + [0], a['character_end_times_seconds'] + [0]):
                if c.isspace():
                    if w: words.append({'w': w, 's': round(ws, 3), 'e': round(we, 3)}); w = ''
                    continue
                if not w: ws = s
                w += c; we = e
            json.dump(words, open(wj, 'w'))
    pcm = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', mp3, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(pcm, dtype=np.float32), json.load(open(wj))
narrated = [s for s in scenes if (s.get('narration') or '').strip()]
clips = {}
if narrated and PROVIDER == 'elevenlabs': vid = voice_id(vname)
import concurrent.futures as cf   # scenes are voiced 4 at a time (ElevenLabs and Google allow several concurrent requests), while the images are fetched
voice_ex = cf.ThreadPoolExecutor(int(os.environ.get('MV_TTS_PARALLEL', 4)))
voice_futs = {voice_ex.submit(tts, s['narration'].strip()): s for s in narrated}
amap, regions = {}, {}
assets = SPEC.get('assets') or {}
def upload_digest(a):   # sha256 of the attached file(s) an asset reads from src/assets (None when it has no upload)
    ups = [a.get('upload')] + ([(a['video'] if isinstance(a['video'], dict) else {'upload': a['video']}).get('upload')] if a.get('video') else [])
    out = []
    for u in ups:
        if not u: continue
        p = os.path.join(J, 'src', 'assets', os.path.basename(str(u))); h = hashlib.sha256()
        if os.path.exists(p):
            with open(p, 'rb') as f:
                for chunk in iter(lambda: f.read(1 << 20), b''): h.update(chunk)
            out.append(h.hexdigest()[:20])
        else: out.append(None)
    return out or None
def fetch_asset(n, aid, a):   # one asset -> entry (run 6 at a time: AI illustrations and screenshots are slow)
    cache = f'{J}/assets/.{aid}.json'
    # the cache key covers the uploaded file's bytes too: re-sending a screenshot or clip under the same name must rebuild the asset
    key = hashlib.sha256(json.dumps([a, upload_digest(a)], sort_keys=True).encode()).hexdigest()[:16]
    if os.path.exists(cache) and json.load(open(cache)).get('key') == key:
        return json.load(open(cache))['entry']
    entry = {'kind': a.get('kind', 'screenshot'), 'alt': a.get('alt', ''), 'credit': a.get('credit', ''), 'generated': False}
    if a.get('video'):   # a screen recording or clip: frames extracted once, played inside the image frame (camera, callouts and all)
        v = a['video'] if isinstance(a['video'], dict) else {'upload': a['video']}
        if v.get('upload'):
            srcp = os.path.join(J, 'src', 'assets', os.path.basename(v['upload']))
            if not os.path.exists(srcp): sys.exit(f"Asset {aid}: video upload \"{v['upload']}\" was not attached")
        elif v.get('url'):
            u = urllib.parse.urlparse(v['url'])
            if u.scheme != 'https' or private_host(u.hostname or ''): sys.exit(f'Asset {aid}: video URL not allowed')
            srcp = f'{J}/assets/.{aid}.src'; open(srcp, 'wb').write(fetch(v['url']))
        else: sys.exit(f'Asset {aid}: video needs upload or url')
        fps = max(5, min(30, int(v.get('fps', 15)))); d = f'{J}/assets/{aid}'; shutil.rmtree(d, ignore_errors=True); os.makedirs(d)
        cmd = ['ffmpeg', '-loglevel', 'error', '-y'] + (['-ss', str(v['from'])] if v.get('from') is not None else []) + (['-to', str(v['to'])] if v.get('to') is not None else []) + \
              ['-i', srcp, '-vf', f"fps={fps},scale='min(1920,iw)':-2", '-q:v', '3', f'{d}/%05d.jpg']
        r = subprocess.run(cmd, capture_output=True, text=True)
        frames = len([f for f in os.listdir(d) if f.endswith('.jpg')])
        if r.returncode or not frames: sys.exit(f'Asset {aid}: could not read the video ({r.stderr[-200:]})')
        from PIL import Image
        with Image.open(f'{d}/00001.jpg') as im: entry['w'], entry['h'] = im.size
        entry.update(kind=a.get('kind', 'screenshot'), src=f'../../assets/{aid}/00001.jpg',
                     video={'dir': f'../../assets/{aid}/', 'frames': frames, 'fps': fps, 'ext': 'jpg', 'playback': v.get('playback', 'once'), 'speed': v.get('speed', 1), 'start': v.get('start', 0)})
        json.dump({'key': key, 'entry': entry}, open(cache, 'w')); return entry
    if a.get('url'): b = fetch(a['url'])
    elif a.get('data'): b = base64.b64decode(a['data'].split(',', 1)[1] if ',' in a['data'] else a['data'])
    elif a.get('upload'):
        p = os.path.join(J, 'src', 'assets', os.path.basename(a['upload']))
        if not os.path.exists(p): sys.exit(f"Asset {aid}: upload \"{a['upload']}\" was not attached")
        b = open(p, 'rb').read()
    elif a.get('generate'):
        say('assets', 100 * n / max(1, len(assets)), f'{aid}: generating an illustration')
        USAGE['images'] += 1
        d = ent('/v1/proxy/azure-openai-images/v1/images/generations', {'model': os.environ.get('MV_IMAGE_MODEL', 'gpt-image-2.5-sunburst-nexus'),
              'prompt': a['generate'] + ' Editorial illustration, no text, no logos, no real people.', 'size': '1536x1024', 'quality': os.environ.get('MV_IMAGE_QUALITY', 'medium')})
        b = base64.b64decode(d['data'][0]['b64_json']); entry.update(generated=True, kind='illustration')
    elif a.get('vector'):
        out = f'{J}/assets/{aid}.svg'; vec_render(a['vector'], out); entry.update(kind='vector'); b = open(out, 'rb').read()
    elif a.get('screenshot'):
        sc = a['screenshot']; u = urllib.parse.urlparse(sc['url'])
        if u.scheme not in ('http', 'https') or private_host(u.hostname or ''): sys.exit(f"Asset {aid}: screenshot URL not allowed")
        out = f'{J}/assets/{aid}.png'
        r = subprocess.run(['node', f'{ROOT}/pipeline/screenshot.mjs', sc['url'], str(sc.get('width', 1600)), str(sc.get('height', 1000)), json.dumps(sc.get('selectors', {})), out], capture_output=True, text=True, timeout=180)
        if r.returncode: sys.exit(f'Asset {aid}: screenshot failed: {r.stderr[-300:]}')
        entry['regions'] = json.loads(r.stdout.strip().split('\n')[-1]).get('regions', {}); b = open(out, 'rb').read()
    else: sys.exit(f'Asset {aid} has no source (url, data, upload, generate or screenshot)')
    ext = sniff(b); fn = f'{aid}.{ext}'; open(f'{J}/assets/{fn}', 'wb').write(b)
    if ext != 'svg':
        from PIL import Image
        with Image.open(f'{J}/assets/{fn}') as im: entry['w'], entry['h'] = im.size
    else:
        head = b[:2000].decode('utf8', 'ignore'); mw = re.search(r'\bwidth="([\d.]+)', head); mh = re.search(r'\bheight="([\d.]+)', head)
        entry['w'], entry['h'] = (int(float(mw.group(1))), int(float(mh.group(1)))) if mw and mh else (1600, 1000)
    entry['src'] = f'../../assets/{fn}'
    json.dump({'key': key, 'entry': entry}, open(cache, 'w')); return entry
import concurrent.futures as cf
with cf.ThreadPoolExecutor(6) as ex:
    futs = {ex.submit(fetch_asset, n, aid, a): aid for n, (aid, a) in enumerate(assets.items())}
    got = {}
    for k, f in enumerate(cf.as_completed(futs)):
        got[futs[f]] = f.result(); say('assets', 100 * (k + 1) / max(1, len(assets)), f'{k + 1}/{len(assets)} images · {futs[f]}')
for aid in assets: amap[aid] = got[aid]; regions[aid] = amap[aid].get('regions', {})
say('assets', 100, f'{len(amap)} images')

# ---------- 2b. regions by text or by pixels (pipeline/locate_text.py) ----------
# An action, focus, push, spotlight or zoom may give, instead of `region` ([x, y, w, h] fractions of the image):
#   region_px [x, y, w, h] in image pixels (a capture runner's getBoundingClientRect; x capture_scale when the capture used deviceScaleFactor != 1)
#   target    the on-screen text ("Submit claim"), found by OCR on the image the scene shows at that point; target_index n = n-th match in
#             reading order, near = the match closest to other text, pad = px (or [x, y]) around the text instead of snapping to the button.
# The page a walk action is on follows the actions in the order they are written (`page` image, a click's `then`). A base-engine focus
# `target` that names a screenshot selector region keeps that meaning. Every text match is listed in content/targets.json.
import locate_text as LT
TARGETS, _ocr_missing = [], []
def _img_path(aid):
    a = amap.get(aid) or {}; src = a.get('src') or ''
    if not src or src.endswith('.svg'): return None
    p = os.path.join(J, src.replace('../../', '', 1))
    return p if os.path.exists(p) else None
def resolve_region(item, aid, sid, where):
    if not isinstance(item, dict) or (isinstance(item.get('region'), list) and len(item['region']) == 4): return
    a = amap.get(aid) if aid else None
    if item.get('region_px') is not None:
        if not a or not a.get('w'): warnings.append(f"{sid} {where}: region_px needs the scene's image — skipped"); return
        rp = item['region_px']; sc = item.get('capture_scale', 1) or 1
        item['region'] = LT.px_to_region(rp, a['w'], a['h'], sc)
        if rp[0] * sc >= a['w'] or rp[1] * sc >= a['h'] or item['region'][2] <= 0 or item['region'][3] <= 0:
            warnings.append(f"{sid} {where}: region_px {rp} is outside the {a['w']} x {a['h']} image \"{aid}\""); item.pop('region', None)
        return
    tgt = item.get('target')
    if not isinstance(tgt, str) or not tgt.strip(): return
    if where.startswith('focus') and tgt in (regions.get(aid) or {}): return   # a named screenshot selector (base engine)
    path = _img_path(aid) if aid else None
    if not path: warnings.append(f"{sid} {where}: target \"{tgt}\" needs a raster image (PNG, JPG or WebP) — skipped"); return
    if not LT.available(): _ocr_missing.append(f'{sid} "{tgt}"'); return
    try: r = LT.locate(path, tgt, item.get('target_index'), item.get('near'), item.get('pad'), cache_dir=f'{J}/assets/.ocr')
    except Exception as e: warnings.append(f"{sid} {where}: target \"{tgt}\": OCR failed ({str(e)[:120]})"); return
    rec = {'scene': sid, 'where': where, 'image': aid, 'target': tgt, 'match': r.get('match'), 'score': r.get('score'), 'count': r.get('count'), 'snapped': r.get('snapped')}
    if not r['box']:
        why = f"has {r['count']} matches, not {item.get('target_index')}" if r.get('index_out_of_range') else 'not found'
        warnings.append(f"{sid} {where}: target \"{tgt}\" {why} on image \"{aid}\"" + (f" (closest: {', '.join(r['closest'])})" if r.get('closest') else ''))
        TARGETS.append({**rec, 'region': None}); item['_unfound'] = True; return
    item['region'] = LT.to_fraction(r['box'], r['w'], r['h']); TARGETS.append({**rec, 'region': item['region'], 'px': r['box']})
    if r['score'] < 1: warnings.append(f"{sid} {where}: target \"{tgt}\" matched \"{r['match']}\" (OCR, similarity {r['score']:.2f})")
    if r['count'] > 1 and item.get('target_index') is None and not item.get('near'):
        warnings.append(f"{sid} {where}: target \"{tgt}\" is on image \"{aid}\" {r['count']} times; the first in reading order is used (set target_index or near)")
REGION_ACTS = {'highlight', 'box', 'click', 'type', 'hover', 'move', 'scroll', 'pdf'}
_nt = sum(1 for s in scenes for it in ([*(s.get('actions') or []), *(s.get('focus') or [])] + [x for k in ('push', 'spotlight') for x in (s.get(k) if isinstance(s.get(k), list) else [s.get(k)])] + [s.get('zoom')])
          if isinstance(it, dict) and (it.get('target') or it.get('region_px') is not None) and not it.get('region'))
if _nt: say('assets', 100, f'{len(amap)} images · finding {_nt} regions by text or pixels')
for s in scenes:
    sid, img = s['id'], s.get('image')
    for k, f in enumerate(s.get('focus') if isinstance(s.get('focus'), list) else []):
        if isinstance(f, dict): resolve_region(f, img, sid, f'focus {k + 1}')
    cur = img
    for k, a in enumerate(s.get('actions') or []):
        if not isinstance(a, dict): continue
        if a.get('do') in REGION_ACTS: resolve_region(a, cur, sid, f"action {k + 1} ({a.get('do')})")
        if a.get('do') == 'page' and a.get('image'): cur = a['image']
        if a.get('do') in ('click', 'type') and a.get('then'): cur = a['then']
    for key in ('push', 'spotlight'):
        v = s.get(key)
        for k, p in enumerate(v if isinstance(v, list) else [v] if v else []): resolve_region(p, img, sid, f'{key} {k + 1}')
    if isinstance(s.get('zoom'), dict): resolve_region(s['zoom'], s['zoom'].get('image') or img, sid, 'zoom')
if _ocr_missing: warnings.append(f"target text needs OCR (Tesseract), which is not installed here — {len(_ocr_missing)} targets skipped: {', '.join(_ocr_missing[:6])}")
if TARGETS: json.dump(TARGETS, open(f'{J}/content/targets.json', 'w'), indent=1)
if _nt: say('assets', 100, f"{sum(1 for t in TARGETS if t['region'])} of {len(TARGETS)} text targets found" if TARGETS else 'pixel regions converted')

# inline icons on bullets / steps / stats / diagram nodes / scenes → tinted SVG assets
icons = {}
KIT_ANY_ICONS = SPEC.get('kit') in ('goa-agency', 'goa-academy')
def icon_src(name):
    if not name: return None
    if name not in icons:
        fn = 'vec-' + re.sub(r'[^a-z0-9-]', '-', name.lower().replace('icon:', '')) + '.svg'
        try: vec_render(name if ':' in name else 'icon:' + name, f'{J}/assets/{fn}'); icons[name] = f'../../assets/{fn}'
        except SystemExit as e: warnings.append(str(e)); icons[name] = None
    return icons[name]
for s in scenes:
    for k in ('bullets', 'stats', 'steps'):
        for it in (s.get(k) if isinstance(s.get(k), list) else []):
            if isinstance(it, dict) and isinstance(it.get('icon'), str): it['icon'] = icon_src(it['icon'])
    for it in ((s.get('diagram') or {}).get('nodes') or []):
        if it.get('icon'): it['icon'] = icon_src(it['icon'])
    if s.get('icon'): s['icon'] = icon_src(s['icon'])
    if KIT_ANY_ICONS:   # kits whose items take an icon anywhere (goa-agency: points, nodes, places, cards ...)
        def _walk(o):
            if isinstance(o, list):
                for x in o: _walk(x)
            elif isinstance(o, dict):
                for k, v in o.items():
                    if k == 'icon' and isinstance(v, str) and v and '/' not in v: o[k] = icon_src(v)
                    elif k not in ('words', 'narration'): _walk(v)
        _walk(s)

# ---------- 3. voice (per scene, cached) ----------
for n, f in enumerate(cf.as_completed(voice_futs)):
    s = voice_futs[f]; clips[s['id']] = f.result()
    say('voice', 100 * (n + 1) / len(narrated), f"{n + 1}/{len(narrated)} scenes voiced · {s['narration'][:50]}")
voice_ex.shutdown()
VOICE_USED = ({'provider': 'elevenlabs', 'name': vname, 'model': MODEL} if PROVIDER == 'elevenlabs' else
              {'provider': PROVIDER, 'name': GVOICE, 'model': ', '.join(sorted(GMODELS)) or (V.get('model') or VG.PRIMARY), 'region': GREGION, 'align': VG.align_model()})
if narrated and PROVIDER != 'elevenlabs' and GMODELS: warnings.append(f"voice: Google TTS model {VOICE_USED['model']}; word timings heard back with faster-whisper {VOICE_USED['align']}")
say('voice', 100, f"{len(narrated)} scenes narrated · {VOICE_USED['name']} · {VOICE_USED['model']}" + (f" · {PROVIDER}" if PROVIDER != 'elevenlabs' else ''))

# ---------- 4. timing ----------
def find_cue(words, cue, after=0.0):
    toks = norm(cue).split(); ws = [norm(w['w']) for w in words]
    for i in range(len(ws) - len(toks) + 1):
        if ws[i:i + len(toks)] == toks and words[i]['s'] >= after - 0.01: return words[i]['s']
    for i in range(len(ws) - len(toks) + 1):   # tolerate trailing punctuation differences
        if ' '.join(ws[i:i + len(toks)]).startswith(' '.join(toks)): return words[i]['s']
    return None
# chapter cards of the base engine and the kits (walkthrough chapters, story chapters, B27 sections, showcase parts) become video chapters
CHAPTER_TYPES = {'chapter', 'walk_chapter', 'story-chapter', 'section', 'part', 'chapter_card', 'lesson-title'}
t = 0.0; compiled = []; chapters = []; chapter = None; all_words = []
for i, s in enumerate(scenes):
    enter = s.get('transition', 'cut' if i == 0 else 'fade'); edur = {'cut': 0, 'fade': 0.5, 'slide': 0.6, 'wipe': 0.6, 'zoom': 0.7}.get(enter, 0.45)   # kit transitions (goa-agency sweep / rise / iris) run 0.45 s
    if s['type'] in CHAPTER_TYPES: chapter = s.get('title') or s.get('headline') or s.get('kicker') or f'Part {len(chapters) + 1}'; chapters.append({'t': round(t, 2), 'title': chapter})
    elif s.get('chapter') and s['chapter'] != chapter: chapter = s['chapter']; chapters.append({'t': round(t, 2), 'title': chapter})
    if s['id'] in clips:
        pcm, words = clips[s['id']]; vdur = len(pcm) / SR
        v0 = t + LEAD + (edur * 0.5); dur = (v0 - t) + vdur + TAIL + float(s.get('hold', 0))
        wabs = [{'w': w['w'], 's': round(v0 + w['s'], 3), 'e': round(v0 + w['e'], 3)} for w in words]
    else:
        pcm, wabs, v0, vdur = None, [], None, 0; dur = float(s.get('duration', 4.0)) + float(s.get('hold', 0))
    t0, t1 = t, t + dur
    def when(items, lo=0.12, hi=0.7, gap=0.6):
        out, last = [], (v0 if v0 is not None else t0) + 0.15
        span0, span1 = (v0, v0 + vdur) if v0 is not None else (t0 + 0.4, t1 - 0.6)
        for k, it in enumerate([x for x in (items if isinstance(items, list) else []) if isinstance(x, dict)]):
            ct = find_cue(wabs, it['cue'], last) if it.get('cue') and wabs else None
            if ct is None: ct = span0 + (span1 - span0) * (lo + (hi - lo) * (k / max(1, len(items) - 1) if len(items) > 1 else 0))
            if out and ct - out[-1]['t'] < gap: ct = min(out[-1]['t'] + gap, t1 - 0.8)   # never stack visual changes faster than people can read
            last = ct; out.append({**{k2: v for k2, v in it.items() if k2 != 'cue'}, 't': round(max(t0 + 0.2, ct - 0.12), 3)})
        return out
    c = {'id': s['id'], 'type': s['type'], 't0': round(t0, 3), 't1': round(t1, 3), 'enter': {'type': enter, 'dur': edur}, 'chapter': chapter, 'index': i + 1, 'count': len(scenes),
         'kicker': s.get('kicker'), 'title': s.get('title'), 'subtitle': s.get('subtitle'), 'voice': {'t0': round(v0, 3), 't1': round(v0 + vdur, 3)} if v0 is not None else None, 'words': wabs,
         'bullets': when(s.get('bullets')), 'stats': when(s.get('stats')), 'steps': when(s.get('steps')), 'image_side': s.get('image_side', 'right'), 'motion': s.get('motion', 'focus')}
    if s.get('image'):
        a = amap[s['image']]; c['image'] = {k: a.get(k) for k in ('src', 'w', 'h', 'kind', 'generated', 'credit', 'alt', 'video') if a.get(k) is not None}
        foc = []
        for f in (s.get('focus') if isinstance(s.get('focus'), list) else []):
            if not isinstance(f, dict): continue
            reg = f.get('region') or regions.get(s['image'], {}).get(f.get('target', ''))
            if not reg:
                if not f.get('_unfound'): warnings.append(f"{s['id']}: focus target \"{f.get('target')}\" has no region — skipped")
                continue
            foc.append({**{k: v for k, v in f.items() if k not in ('target', 'target_index', 'near', 'pad', 'region_px', 'capture_scale', '_unfound')}, 'region': reg})
        c['focus'] = when(foc, 0.15, 0.75, 1.5)
    c['icon'] = s.get('icon')
    if s.get('chart'): c['chart'] = {**s['chart'], 't': when([s['chart']])[0]['t']}
    if s.get('compare'): c['compare'] = {**s['compare'], 't': when([s['compare']])[0]['t']}
    if s.get('diagram'): c['diagram'] = {**s['diagram'], 'nodes': when(s['diagram'].get('nodes'), 0.05, 0.8)}
    if SPEC.get('kit'):   # kit scenes: every other field passes through; the kit resolves its own cues against the scene's words at render time
        for k, v in s.items():
            if k not in c and k not in ('narration', 'focus', 'duration', 'hold', 'transition', 'image'): c[k] = v
        if KIT_ANY_ICONS:   # goa-agency: its own list shapes with their cues (the base engine's timed copies drop them), a string focus, the scene's transition
            for k in ('bullets', 'stats', 'steps'):
                if s.get(k) is not None: c[k] = s[k]
            if s.get('focus') is not None and not isinstance(s.get('focus'), list): c['focus'] = s['focus']
            fx = s.get('focus')   # a focal point [x, y] (fractions of the image: goa-agency picture) passes as focus_xy; the camera's focus list is untouched
            if isinstance(fx, list) and len(fx) == 2 and all(isinstance(v, (int, float)) and not isinstance(v, bool) for v in fx): c['focus_xy'] = [float(fx[0]), float(fx[1])]
            if s.get('transition'): c['transition'] = s['transition']
    for k in ('quote', 'code', 'cta'):
        if s.get(k): c[k] = s[k]
    compiled.append(c); all_words += wabs; t = t1
DUR = round(t + 0.5, 3)

# ---------- 5. audio ----------
say('mix', 10, 'placing narration')
buf = np.zeros(int(DUR * SR) + SR, dtype=np.float32)
for c in compiled:
    if c['id'] in clips and c['voice']:
        pcm = clips[c['id']][0]; i0 = int(c['voice']['t0'] * SR); buf[i0:i0 + len(pcm)] += pcm
buf = np.clip(buf, -1, 1)
raw = f'{J}/audio/voice.wav'
import wave
with wave.open(raw, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((buf * 32767).astype('<i2').tobytes())
bed = None; M = SPEC.get('music') or {}
if M.get('url'): bed = f'{J}/src/bed.mp3'; open(bed, 'wb').write(fetch(M['url'], 60e6))
elif M.get('asset'): bed = os.path.join(J, 'src', 'assets', os.path.basename(M['asset']))
if bed and os.path.exists(bed):
    vol = M.get('volume_db', -24)
    fc = (f"[0:a]aformat=channel_layouts=stereo,asplit=2[v][sc];[1:a]aformat=channel_layouts=stereo,volume={vol}dB,afade=t=in:d=1.5,afade=t=out:st={DUR - 3}:d=3[b];"
          f"[b][sc]sidechaincompress=threshold=0.03:ratio=8:attack=20:release=400[bd];[v][bd]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=11[a]")
    cmd = ['ffmpeg', '-loglevel', 'error', '-y', '-i', raw, '-stream_loop', '-1', '-i', bed, '-filter_complex', fc, '-map', '[a]', '-t', str(DUR)]
else: cmd = ['ffmpeg', '-loglevel', 'error', '-y', '-i', raw, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-ac', '2', '-t', str(DUR)]
subprocess.run(cmd + ['-ar', '48000', '-c:a', 'libmp3lame', '-q:a', '2', f'{J}/audio/track.mp3'], check=True)
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', f'{J}/audio/track.mp3', '-ac', '1', '-ar', '22050', f'{J}/audio/track.wav'], check=True)
say('mix', 100, f'{DUR:.1f} s' + (' · music bed ducked' if bed else ''))
# the bed's beats, for kits that move with the music (goa-agency pulses its traces and titles on the downbeats); looped like the bed
MUSIC_BEATS = None
if bed and os.path.exists(bed) and SPEC.get('kit') and M.get('beats', True) is not False:
    try:
        r = subprocess.run([sys.executable, f'{ROOT}/engine/beats.py', bed], capture_output=True, text=True, timeout=180, check=True); BT = json.loads(r.stdout)
        bd = float(BT.get('duration') or 0); n = int(DUR // bd) + 1 if bd > 1 else 1
        loop = lambda xs: [round(x + k * bd, 3) for k in range(n) for x in xs if x + k * bd < DUR]
        MUSIC_BEATS = {'bpm': round(BT.get('bpm') or 0, 1), 'beats': loop(BT.get('beats') or []), 'downbeats': loop(BT.get('downbeats') or [])}
    except Exception as e: warnings.append(f'music: beat analysis failed ({str(e)[:120]}); the video does not move with the music')

# ---------- 6. timeline ----------
if 'fallback' in EL.used: warnings.append('voice: the Ent Tools ElevenLabs account is out of credits; this narration used the fallback ElevenLabs account (ELEVENLABS_API_KEY)')
TL = {'mode': 'deck', 'W': 1920, 'H': 1080, 'FPS': (SPEC.get('format') or {}).get('fps', 30), 'duration': DUR, 'type': SPEC.get('type', 'explainer'), 'title': SPEC.get('title', ''), 'subtitle': SPEC.get('subtitle'),
      'theme': SPEC.get('theme', 'civic'), 'accent': SPEC.get('accent'), 'captions': SPEC.get('captions', True), 'progress': SPEC.get('progress', True), 'footer': SPEC.get('footer'),
      'chapters': chapters, 'scenes': compiled, 'warnings': warnings, 'audio': '../../audio/track.mp3', 'classification': CLASSIFICATION, 'voice': VOICE_USED if narrated else None, 'data_notices': [n['rule'] for n in DATA_NOTICES], 'marking': SPEC.get('marking', True) is not False, 'marking_pos': SPEC.get('marking_pos'),
      **({'kit': SPEC['kit'], 'kit_options': SPEC.get('kit_options') or {}, 'assets': amap, 'music_beats': MUSIC_BEATS, 'meta': {k: SPEC.get(k) for k in ('title', 'subtitle', 'kicker', 'audience', 'type')}} if SPEC.get('kit') else {})}
open(f'{J}/content/timeline.js', 'w').write('window.TIMELINE=' + json.dumps(TL) + ';\n'); json.dump(TL, open(f'{J}/content/timeline.json', 'w'), indent=1)
json.dump([{**w, 'p': 1.0} for w in all_words], open(f'{J}/audio/words.json', 'w'))
# caption files (WebVTT + SRT): phrase chunks of <= 2 lines x 42 chars, split at punctuation or pauses
def chunks(words):
    cur, out = [], []
    for i, w in enumerate(words):
        cur.append(w); text = ' '.join(x['w'] for x in cur); nxt = words[i + 1] if i + 1 < len(words) else None
        if not nxt or len(text) > 70 or re.search(r'[.!?]$', w['w']) or (re.search(r'[,;:]$', w['w']) and len(text) > 30) or (nxt['s'] - w['e'] > 0.45 and len(text) > 20):
            out.append((cur[0]['s'], cur[-1]['e'], text)); cur = []
    return out
def ts(x, sep): h, r = divmod(max(0, x), 3600); m, s = divmod(r, 60); return f'{int(h):02d}:{int(m):02d}:{s:06.3f}'.replace('.', sep)
def wrap2(t):
    if len(t) <= 42: return t
    k = t.rfind(' ', 0, len(t) // 2 + 8); return t[:k] + '\n' + t[k + 1:] if k > 0 else t
cues = [c for sc in compiled for c in chunks(sc['words'])]
open(f'{J}/content/captions.vtt', 'w').write('WEBVTT\n\n' + '\n'.join(f'{ts(a, ".")} --> {ts(b + 0.25, ".")}\n{wrap2(t)}\n' for a, b, t in cues))
open(f'{J}/content/captions.srt', 'w').write('\n'.join(f'{i + 1}\n{ts(a, ",")} --> {ts(b + 0.25, ",")}\n{wrap2(t)}\n' for i, (a, b, t) in enumerate(cues)))
# chapter markers for players (WebVTT chapters): one cue per chapter card, to the next chapter or the end
if chapters: open(f'{J}/content/chapters.vtt', 'w').write('WEBVTT\n\n' + '\n'.join(f'{ts(c["t"], ".")} --> {ts((chapters[k + 1]["t"] if k + 1 < len(chapters) else DUR), ".")}\n{c["title"]}\n' for k, c in enumerate(chapters)))
beats = sorted({round(c['t0'], 3) for c in compiled} | {round(b['t'], 3) for c in compiled for k in ('bullets', 'stats', 'steps', 'focus') for b in (c.get(k) if isinstance(c.get(k), list) else []) if isinstance(b, dict) and isinstance(b.get('t'), (int, float))})
json.dump({'mode': 'deck', 'duration': DUR, 'bpm': 0, 'beats': beats, 'downbeats': [c['t0'] for c in compiled], 'hits': [], 'sections': [ch['t'] for ch in chapters] or [0], 'energy10hz': []}, open(f'{J}/audio/beats.json', 'w'))
lines = [{'text': ' '.join(w['w'] for w in c['words']), 't0': c['words'][0]['s'], 't1': c['words'][-1]['e'], 'words': c['words'], 'chorus': False, 'confidence': 1} for c in compiled if c['words']]
json.dump(lines, open(f'{J}/content/lines.json', 'w'))
json.dump(USAGE, open(f'{J}/content/usage.json', 'w'))
print(json.dumps({'scenes': len(compiled), 'chapters': len(chapters), 'duration': DUR, 'narrated': len(narrated), 'assets': len(amap), 'usage': USAGE,
                  'generated': sum(1 for a in amap.values() if a.get('generated')), 'voice': VOICE_USED if narrated else None, 'warnings': warnings}))
