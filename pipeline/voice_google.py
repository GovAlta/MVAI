"""voice_google.py: narration with Google voices (Cloud Text-to-Speech, Gemini TTS models) and word timings for them.

Providers (spec.voice.provider, see pipeline/classification.py for the policy):
  google-ca   the regional endpoint northamerica-northeast1-texttospeech.googleapis.com: processed in Canada (Montréal)
  google      the global endpoint texttospeech.googleapis.com: cross-border Google, allowed up to Protected B (owner decision)
Same request shape as Atlas (atlas-alone/service/lib/voice/google.js): voice {languageCode, name, modelName}, audioConfig MP3.

Auth: the access token of the runtime identity. On Cloud Run the metadata server; locally MV_GOOGLE_ACCESS_TOKEN, else
`gcloud auth print-access-token` (with `--account $MV_GOOGLE_ACCOUNT` when it is set).
Billing/quota project: x-goog-user-project = MV_GCP_PROJECT (or GOOGLE_CLOUD_PROJECT); none is sent when neither is set.

Google TTS returns no word timings, so align() hears the synthesized audio with faster-whisper (word_timestamps) and maps the
recognised words onto the known narration words (difflib alignment; unmatched words are interpolated by their length). Deterministic.
"""
import os, re, sys, json, time, base64, difflib, threading, subprocess, urllib.request, urllib.error

REGION = os.environ.get('MV_GOOGLE_REGION', 'northamerica-northeast1')
PROJECT = os.environ.get('MV_GCP_PROJECT') or os.environ.get('GOOGLE_CLOUD_PROJECT') or ''
ACCOUNT = os.environ.get('MV_GOOGLE_ACCOUNT', '')
PRIMARY = os.environ.get('MV_GOOGLE_TTS_MODEL', 'gemini-3.1-flash-tts-preview')   # a preview: a refusal falls back to FALLBACK
FALLBACK = 'gemini-2.5-flash-tts'
LANGUAGE = os.environ.get('MV_GOOGLE_VOICE_LANGUAGE', 'en-US')
MAX_CHARS = int(os.environ.get('MV_GOOGLE_TTS_CHUNK', 1200))   # per request: Google ends a request at 60 s (502); 1,000 chars took 25 s, 2,000 took 43 s, 3,000 failed (2026-10-18)
PROVIDERS = ('elevenlabs', 'google-ca', 'google')

# The Gemini voices offered (Atlas VOICE_CHOICES; all served in Montréal by the TTS models), with Google's description of each.
VOICE_CHOICES = [
    {'name': 'Charon', 'gender': 'male', 'style': 'informative'},
    {'name': 'Kore', 'gender': 'female', 'style': 'firm'},
    {'name': 'Puck', 'gender': 'male', 'style': 'upbeat'},
    {'name': 'Aoede', 'gender': 'female', 'style': 'breezy'},
    {'name': 'Iapetus', 'gender': 'male', 'style': 'clear'},
    {'name': 'Sulafat', 'gender': 'female', 'style': 'warm'},
    {'name': 'Achird', 'gender': 'male', 'style': 'friendly'},
    {'name': 'Zephyr', 'gender': 'female', 'style': 'bright'},
    {'name': 'Orus', 'gender': 'male', 'style': 'firm'},
    {'name': 'Leda', 'gender': 'female', 'style': 'youthful'},
    {'name': 'Gacrux', 'gender': 'female', 'style': 'mature'},
    {'name': 'Sadaltager', 'gender': 'male', 'style': 'knowledgeable'},
]
DEFAULT = {'female': 'Kore', 'male': 'Charon'}
# ElevenLabs premade voices by gender, so an ElevenLabs name in a Protected spec gets a sensible Google voice
_EL_MALE = set('adam antoni arnold bill brian callum charlie chris clyde daniel dave drew eric ethan fin george giovanni harry james jeremy '
               'joseph josh liam michael patrick paul roger sam thomas will'.split())
_EL_FEMALE = set('matilda rachel sarah charlotte alice lily jessica laura aria domi dorothy emily elli freya grace mimi nicole serena glinda river'.split())


def voices():
    """The Google voices with their provider tags (for list_voices)."""
    return [{**v, 'id': v['name'], 'providers': ['google-ca', 'google']} for v in VOICE_CHOICES]


def voice_for(name):
    """(Google voice name, note or None). A Google name is kept; an ElevenLabs name is mapped by gender (female → Kore, male → Charon)."""
    n = str(name or '').split(' - ')[0].strip()
    hit = next((v['name'] for v in VOICE_CHOICES if v['name'].lower() == n.lower()), None)
    if hit: return hit, None
    g = 'male' if n.lower() in _EL_MALE else 'female'
    known = n.lower() in _EL_MALE or n.lower() in _EL_FEMALE
    why = f'the ElevenLabs voice "{n}" is {g}' if known else (f'"{n}" is not a Google voice' if n else 'no voice was named')
    return DEFAULT[g], f'{why}, so the Google voice {DEFAULT[g]} ({g}) is used'


# ---------- auth ----------
_tok = {'value': None, 'exp': 0}
_tok_lock = threading.Lock()


def access_token():
    with _tok_lock:
        if _tok['value'] and time.time() < _tok['exp'] - 120: return _tok['value']
        v, ttl = None, 3000
        try:   # Cloud Run / GCE: the runtime service account
            req = urllib.request.Request('http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token', headers={'Metadata-Flavor': 'Google'})
            with urllib.request.urlopen(req, timeout=2) as r: j = json.load(r)
            v, ttl = j['access_token'], int(j.get('expires_in', 3000))
        except Exception: pass
        if not v and os.environ.get('MV_GOOGLE_ACCESS_TOKEN'): v, ttl = os.environ['MV_GOOGLE_ACCESS_TOKEN'].strip(), 1800
        if not v:
            try: v = subprocess.run(['gcloud', 'auth', 'print-access-token'] + (['--account', ACCOUNT] if ACCOUNT else []), capture_output=True, text=True, timeout=60).stdout.strip() or None
            except Exception: v = None
        if not v: raise RuntimeError('no Google credentials: not on Cloud Run (metadata server), MV_GOOGLE_ACCESS_TOKEN unset and gcloud gave no token')
        _tok.update(value=v, exp=time.time() + ttl)
        return v


def endpoint(region):
    return 'https://texttospeech.googleapis.com' if region in ('global', None, '') else f'https://{region}-texttospeech.googleapis.com'


def region_of(provider):
    return 'global' if provider == 'google' else REGION


# ---------- synthesis ----------
class Refused(Exception): pass


def _refused(code, msg):   # the model was refused (not supported / not found / withdrawn): only then fall back, never for a network error
    return code in (400, 403, 404) and re.search(r'model|not supported|not found|unsupported|INVALID_ARGUMENT|NOT_FOUND|PERMISSION_DENIED', msg or '', re.I)


def _post(url, body, timeout=180):
    user_project = True
    for attempt in range(6):
        h = {'Authorization': f'Bearer {access_token()}', 'Content-Type': 'application/json'}
        if user_project and PROJECT: h['x-goog-user-project'] = PROJECT
        req = urllib.request.Request(url, data=json.dumps(body).encode(), headers=h)
        try:
            with urllib.request.urlopen(req, timeout=timeout) as r: return json.load(r)
        except urllib.error.HTTPError as e:
            msg = e.read().decode('utf8', 'replace')[:600]
            if e.code == 403 and user_project and re.search(r'USER_PROJECT_DENIED|serviceusage', msg):   # no right to bill PROJECT: use the identity's own project
                user_project = False; continue
            if e.code == 401 and attempt < 5: _tok['value'] = None; continue
            if e.code in (429, 500, 502, 503, 504) and attempt < 5:
                print(f'google tts {e.code}: retry {attempt + 1}', file=sys.stderr, flush=True); time.sleep(2 * 2 ** attempt); continue
            if _refused(e.code, msg): raise Refused(f'google tts {e.code}: {msg}')
            raise RuntimeError(f'google tts {e.code}: {msg}')
        except (urllib.error.URLError, TimeoutError) as e:
            if attempt < 5: time.sleep(2 * 2 ** attempt); continue
            raise RuntimeError(f'google tts: {e}')


def chunks(text, n=MAX_CHARS):
    """Text in pieces of at most n characters, cut at sentence ends (then at spaces for a very long sentence)."""
    text = re.sub(r'\s+', ' ', str(text or '')).strip()
    if len(text) <= n: return [text] if text else []
    out, cur = [], ''
    for s in re.split(r'(?<=[.!?;:])\s+', text):
        while len(s) > n:
            cut = s.rfind(' ', 0, n); cut = cut if cut > 0 else n
            if cur: out.append(cur); cur = ''
            out.append(s[:cut].strip()); s = s[cut:].strip()
        if cur and len(cur) + 1 + len(s) > n: out.append(cur); cur = ''
        cur = f'{cur} {s}'.strip()
    if cur: out.append(cur)
    return out


_fallback_until = [0.0]


def model_for(model=None):
    if model: return model
    return FALLBACK if time.time() < _fallback_until[0] else PRIMARY


def synthesize(text, voice_name='Kore', model=None, region=REGION, speed=None, prompt=None):
    """text → (MP3 bytes, model used). region: 'northamerica-northeast1' (in Canada) or 'global' (cross-border).
    A long text goes as several requests at once (MV_GOOGLE_TTS_PARALLEL, default 4); the MP3s are joined in order."""
    import concurrent.futures as cf
    url = f'{endpoint(region)}/v1/text:synthesize'; pieces = chunks(text)
    def one(piece, m):
        inp = {'text': piece, **({'prompt': prompt} if prompt else {})}
        cfg = {'audioEncoding': 'MP3', **({'speakingRate': float(speed)} if speed and abs(float(speed) - 1) > 1e-6 else {})}
        return base64.b64decode(_post(url, {'input': inp, 'voice': {'languageCode': LANGUAGE, 'name': voice_name, 'modelName': m}, 'audioConfig': cfg})['audioContent'])
    def all_with(m):
        if len(pieces) == 1: return [one(pieces[0], m)]
        with cf.ThreadPoolExecutor(min(len(pieces), int(os.environ.get('MV_GOOGLE_TTS_PARALLEL', 4)))) as ex: return list(ex.map(lambda p: one(p, m), pieces))
    want = model_for(model)
    try: out = all_with(want)
    except Refused:
        if model or want == FALLBACK: raise   # an explicitly chosen model is not swapped silently
        _fallback_until[0] = time.time() + 3600; want = FALLBACK; out = all_with(want)   # every piece on one model, so the voice is the same
    return b''.join(out), want


# ---------- word timings ----------
_wm, _wm_lock = {}, threading.Lock()


def _whisper(size):
    from faster_whisper import WhisperModel
    if size not in _wm: _wm[size] = WhisperModel(size, device='cpu', compute_type='int8', cpu_threads=int(os.environ.get('MV_ALIGN_THREADS', 4)))
    return _wm[size]


_key = lambda w: re.sub(r'[^a-z0-9]+', '', w.lower().replace('%', 'percent').replace('&', 'and'))


def pcm16k(audio_path):
    """The audio as 16 kHz mono float32 (decoded by ffmpeg, so it does not depend on the PyAV build)."""
    import numpy as np
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', audio_path, '-f', 'f32le', '-ac', '1', '-ar', '16000', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32)


def _cached(size):
    hub = os.path.join(os.environ.get('HF_HOME') or os.path.expanduser('~/.cache/huggingface'), 'hub')
    return os.path.isdir(os.path.join(hub, f'models--Systran--faster-whisper-{size}'))


def align_model():
    """faster-whisper size for word timings: MV_ALIGN_MODEL, else 'base' when it is cached (6x faster than medium, as accurate once its
    0.15 s early bias is corrected), else 'medium' (pre-downloaded in Dockerfile.base). Measured 2026-10-18 against ElevenLabs' own
    alignment on 303 words: medium 0.076 s mean start error, base 0.086 s (corrected), small 0.086 s (corrected); see docs/WALKTHROUGHS.md."""
    return os.environ.get('MV_ALIGN_MODEL') or ('base' if _cached('base') else 'medium')


# whisper's word starts come early on the smaller models (measured: base -0.157 s, small -0.150 s, medium -0.003 s on average)
SHIFT = {'tiny': 0.15, 'base': 0.15, 'small': 0.15}


def heard(audio_path, text='', size=None):
    """faster-whisper words [{w,s,e}] of an audio file (deterministic: temperature 0, no VAD)."""
    audio = pcm16k(audio_path)
    with _wm_lock:   # one transcription at a time (scenes are voiced in parallel; the model is shared)
        size = size or align_model(); m = _whisper(size)
        segs, _ = m.transcribe(audio, language='en', word_timestamps=True, temperature=0.0, beam_size=5, vad_filter=False,
                               condition_on_previous_text=False)   # no initial_prompt: with the narration as prompt, tiny/base/small loop and skip words
        sh = float(os.environ.get('MV_ALIGN_SHIFT', SHIFT.get(size, 0.0)))
        return [{'w': w.word.strip(), 's': max(0.0, float(w.start) + sh), 'e': max(0.0, float(w.end) + sh)} for g in segs for w in g.words if w.word.strip()]


def map_words(text, rec, duration=None):
    """Narration words (text split on whitespace, as the ElevenLabs alignment gives them) with times from the recognised words rec.
    Matched words take the recogniser's times; a run of unmatched words shares the time span of the recognised words it replaced (or
    the gap between its neighbours) by character length. Times only go forward."""
    words = str(text or '').split()
    if not words: return []
    dur = duration or (rec[-1]['e'] if rec else 0.4 * len(words))
    a, b = [_key(w) for w in words], [_key(r['w']) for r in rec]
    t = [None] * len(words)
    sm = difflib.SequenceMatcher(None, a, b, autojunk=False)
    ops = sm.get_opcodes()
    for tag, i1, i2, j1, j2 in ops:
        if tag == 'equal':
            for k in range(i2 - i1): t[i1 + k] = (rec[j1 + k]['s'], rec[j1 + k]['e'])
        elif tag == 'replace':   # e.g. "2026" heard as "twenty twenty six": the narration words share those recognised words' span
            s0, e0 = rec[j1]['s'], rec[j2 - 1]['e']; spread(t, words, i1, i2, s0, e0)
    # runs still unset (inserted words): the gap between the neighbours
    i = 0
    while i < len(words):
        if t[i] is None:
            j = i
            while j < len(words) and t[j] is None: j += 1
            s0 = t[i - 1][1] if i else (rec[0]['s'] if rec and j < len(words) and t[j] and rec[0]['s'] < t[j][0] else 0.0)
            e0 = t[j][0] if j < len(words) else max(s0, dur)
            if e0 - s0 < 0.06 * (j - i):   # no room between the neighbours: borrow a little of the neighbouring words
                e0 = min(max(e0, s0 + 0.12 * (j - i)), dur) if j >= len(words) else e0
                s0 = max(0.0, min(s0, e0 - 0.12 * (j - i)))
            spread(t, words, i, j, s0, e0); i = j
        else: i += 1
    out, last = [], 0.0
    for w, (s, e) in zip(words, t):
        s = max(s, last); e = max(e, s + 0.02); last = s
        out.append({'w': w, 's': round(s, 3), 'e': round(e, 3)})
    return out


def spread(t, words, i1, i2, s0, e0):
    L = [max(1, len(_key(w)) or 1) for w in words[i1:i2]]; tot = sum(L); acc = 0
    for k, l in enumerate(L):
        t[i1 + k] = (s0 + (e0 - s0) * acc / tot, s0 + (e0 - s0) * (acc + l) / tot); acc += l


def duration_of(path):
    try: return float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path], capture_output=True, text=True).stdout)
    except Exception: return None


def onset(pcm, sr=16000, db=-35):
    """Seconds of leading silence (first 10 ms window within `db` of the loudest one). Google's MP3s start with about 0.3 s of it."""
    import numpy as np
    n = sr // 100; fr = pcm[:len(pcm) // n * n].reshape(-1, n)
    if not len(fr): return 0.0
    r = np.sqrt((fr.astype(np.float64) ** 2).mean(1)); loud = r > r.max() * 10 ** (db / 20)
    return float(np.argmax(loud)) * n / sr if loud.any() else 0.0


def align(audio_path, text, size=None):
    """[{w,s,e}] for the narration text, timed from the audio itself. Whisper puts the first word at 0 s; it is moved to the speech onset."""
    words = map_words(text, heard(audio_path, text, size), duration_of(audio_path))
    t0 = round(onset(pcm16k(audio_path)), 3)
    for w in words:
        if w['s'] >= t0: break
        w['s'] = t0; w['e'] = max(w['e'], round(t0 + 0.05, 3))
    return words


def match_rate(text, rec):
    a, b = [_key(w) for w in str(text).split()], [_key(r['w']) for r in rec]
    return sum(x.size for x in difflib.SequenceMatcher(None, a, b, autojunk=False).get_matching_blocks()) / max(1, len(a))


if __name__ == '__main__':   # python voice_google.py "text" [voice] [region|global] > out.mp3 ; words on stderr
    import sys
    txt = sys.argv[1]; vn = sys.argv[2] if len(sys.argv) > 2 else 'Kore'; rg = sys.argv[3] if len(sys.argv) > 3 else REGION
    mp3, used = synthesize(txt, vn, region=rg)
    p = '/dev/stdout' if not sys.stdout.isatty() else 'voice_google.mp3'
    open(p, 'wb').write(mp3)
    print(json.dumps({'model': used, 'bytes': len(mp3)}), file=sys.stderr)
