# eleven.py — every ElevenLabs call, with a fallback account.
# A call goes through Ent Tools first (ENT_TOOLS_URL, ENT_TOOLS_API_KEY). When Ent Tools' ElevenLabs account refuses for money (out of
# characters or credits, a payment or budget refusal), the same call goes straight to api.elevenlabs.io with ELEVENLABS_API_KEY, the
# fallback account. Any other error (an unknown voice, a bad request) is raised as it is: only a money refusal switches accounts.
# After one money refusal the rest of this process goes straight to the fallback. Both accounts are ElevenLabs, outside Canada: the data
# classification rules (pipeline/classification.py) apply the same way to either.
# The fallback can narrate any premade or library voice by its id; a voice cloned on the Ent Tools account exists only there.
import os, re, sys, json, ssl, time, urllib.request, urllib.error

URL, KEY = os.environ.get('ENT_TOOLS_URL'), os.environ.get('ENT_TOOLS_API_KEY')
DIRECT, DIRECT_URL = (os.environ.get('ELEVENLABS_API_KEY') or '').strip() or None, 'https://api.elevenlabs.io'   # a pasted secret may end in a newline
ctx = ssl.create_default_context()
if os.path.exists(os.environ.get('MV_CA_BUNDLE', '')): ctx.load_verify_locations(os.environ['MV_CA_BUNDLE'])   # Ent Tools uses the GoA internal CA
MONEY = re.compile(r'quota_exceeded|exceeds your quota|insufficient|credits? remaining|payment_required|billing|budget|out of (credits|money|funds)', re.I)
used = set()            # the accounts this process used: 'ent-tools', 'fallback'
_ent_refused = False    # Ent Tools refused for money once: go straight to the fallback


class Refused(Exception):
    pass


def configured():
    return bool((URL and KEY) or DIRECT)


def _open(base, path, data, headers, timeout):
    req = urllib.request.Request(base + path, data=data, headers=headers, method='POST' if data is not None else 'GET')
    with urllib.request.urlopen(req, context=ctx if base == URL else None, timeout=timeout) as r: return json.load(r)


def _try(base, path, data, headers, timeout):
    for attempt in range(5):   # 429 / 5xx (e.g. too many parallel voice requests): back off and retry
        try: return _open(base, path, data, headers, timeout)
        except urllib.error.HTTPError as e:
            body = e.read().decode('utf-8', 'replace')[:2000]
            if MONEY.search(body) or e.code == 402: raise Refused(f'HTTP {e.code}: {body[:300]}')
            if e.code not in (429, 500, 502, 503, 504) or attempt == 4:
                raise urllib.error.HTTPError(e.url, e.code, f'{e.reason}: {body[:300]}', e.headers, None)
            time.sleep(2 * 2 ** attempt)


def call(path, body=None, *, data=None, content_type='application/json', timeout=600):
    """path is ElevenLabs' own, e.g. /v1/voices; body is JSON (or data is raw bytes with content_type). Returns the JSON answer."""
    global _ent_refused
    if body is not None: data = json.dumps(body).encode()
    hdr = {'Content-Type': content_type} if data is not None else {}
    if URL and KEY and not _ent_refused:
        try:
            out = _try(URL, '/v1/proxy/elevenlabs' + path, data, {**hdr, 'X-API-Key': KEY}, timeout); used.add('ent-tools'); return out
        except Refused as e:
            if not DIRECT: raise RuntimeError(f'ElevenLabs through Ent Tools refused for money ({e}) and no fallback key is set (ELEVENLABS_API_KEY)')
            _ent_refused = True
            print('NOTE voice: the Ent Tools ElevenLabs account is out of credits; narrating with the fallback ElevenLabs account', file=sys.stderr, flush=True)
    if not DIRECT: raise RuntimeError('ElevenLabs is not configured: set ENT_TOOLS_URL / ENT_TOOLS_API_KEY or ELEVENLABS_API_KEY')
    try: out = _try(DIRECT_URL, path, data, {**hdr, 'xi-api-key': DIRECT}, timeout)
    except Refused as e: raise RuntimeError(f'Both ElevenLabs accounts are out of credits (Ent Tools and the fallback): {e}')
    used.add('fallback'); return out
