# tts.py <jobdir> — narrate content/script.json: ElevenLabs (always the eleven_v4 engine, through Ent Tools) or Google TTS (voice_google.py).
# script.json: {"text": "...", "voice_id": "...", "voice_name": "...", "stability": 0.5, "similarity": 0.75, "style": 0.2, "speed": 1.0,
#               "classification": "Unclassified", "provider": null | "elevenlabs" | "google-ca" | "google", "google_voice": "Kore",
#               "model": <Google TTS model, optional>, "cloned": false, "external_processing_ok": false}
# Provider: as for deck specs (pipeline/classification.py): elevenlabs for Unclassified, google-ca (Montréal) for Protected A/B when none is named.
# Writes audio/voice.mp3 and audio/words.json ([{w,s,e,p,seg}], seg = paragraph index): from ElevenLabs' character alignment, or for Google
# heard back with faster-whisper and mapped onto the script. Long scripts are split on paragraph boundaries and stitched with exact offsets.
# content/usage.json: {"tts_chars": ElevenLabs characters, "tts_chars_google": Google characters}.
# Env: ENT_TOOLS_URL, ENT_TOOLS_API_KEY (pre-loaded in SHELL; injected by publish-app); ELEVENLABS_API_KEY, the fallback account when Ent Tools'
# ElevenLabs is out of credits (eleven.py); Google: see voice_google.py.
import sys, os, json, base64, re, subprocess, urllib.request, ssl
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import classification as CL
import eleven as EL
MODEL = 'eleven_v4'           # fixed by policy: every ElevenLabs narration uses the v4 engine
J = sys.argv[1]; S = json.load(open(f'{J}/content/script.json'))
LABEL = str(S.get('classification') or 'Unclassified').strip()[:40]
POLICY = {'classification': LABEL, 'text': S.get('text', ''), 'external_processing_ok': bool(S.get('external_processing_ok')),
          'voice': {'provider': S.get('provider'), 'name': S.get('voice_name') or '', 'cloned': bool(S.get('cloned'))}}
PROVIDER, AUTO = CL.voice_provider(POLICY)
NOTES, STOP = CL.notices(POLICY)
if STOP: sys.exit('Data classification: ' + ' '.join(f"{n['rule']} ({n['fix']})" if n.get('fix') else n['rule'] for n in NOTES if n['level'] == 'error'))
for n in NOTES: print(f"NOTE data: {n['rule']}", file=sys.stderr, flush=True)
URL, KEY = os.environ.get('ENT_TOOLS_URL'), os.environ.get('ENT_TOOLS_API_KEY')
if PROVIDER == 'elevenlabs' and not EL.configured(): sys.exit('ENT_TOOLS_URL / ENT_TOOLS_API_KEY (or ELEVENLABS_API_KEY) are not set: cannot reach ElevenLabs')
if PROVIDER == 'elevenlabs' and not S.get('voice_id'): sys.exit('No voice selected')
USAGE = {'tts_chars': 0, 'tts_chars_google': 0}
ctx = ssl.create_default_context()
if os.path.exists(os.environ.get('MV_CA_BUNDLE', '')): ctx.load_verify_locations(os.environ['MV_CA_BUNDLE'])   # Ent Tools uses the GoA internal CA

paras = [p.strip() for p in re.split(r'\n\s*\n', S['text'].strip()) if p.strip()]
LIMIT = 4500 if PROVIDER == 'elevenlabs' else 3500   # Google: voice_google.py sends at most 1,200 chars per request, cut at sentences
chunks, cur = [], []
for p in paras:
    if cur and sum(len(x) for x in cur) + len(p) > LIMIT: chunks.append(cur); cur = []
    cur.append(p)
if cur: chunks.append(cur)

if PROVIDER != 'elevenlabs':
    import voice_google as VG
    gv, note = VG.voice_for(S.get('google_voice') or S.get('voice_name') or '')
    region = VG.region_of(PROVIDER); used = set()
    print(f"NOTE voice: provider {PROVIDER}{' (chosen automatically for ' + LABEL + ')' if AUTO else ''}, voice {gv}" + (f'; {note}' if note else ''), file=sys.stderr, flush=True)
    os.makedirs(f'{J}/audio/parts', exist_ok=True)
    words, offset, files, seg = [], 0.0, [], 0
    for ci, ch in enumerate(chunks):
        text = '\n\n'.join(ch)
        print(f'PROGRESS {ci} {len(chunks)} narrating part {ci + 1}/{len(chunks)} ({len(text)} chars, Google {gv})', file=sys.stderr, flush=True)
        audio, m = VG.synthesize(text, gv, model=S.get('model') or None, region=region, speed=S.get('speed', 1.0)); used.add(m)
        USAGE['tts_chars_google'] += len(text)
        f = f'{J}/audio/parts/p{ci:03d}.mp3'; open(f, 'wb').write(audio); files.append(f)
        ww = VG.align(f, text); k = 0
        for p in ch:   # paragraph segments: the words of each paragraph, in order
            for _ in p.split():
                w = ww[k]; words.append({'w': w['w'], 's': round(w['s'] + offset, 3), 'e': round(w['e'] + offset, 3), 'p': 1.0, 'seg': seg}); k += 1
            seg += 1
        offset += VG.duration_of(f) or (ww[-1]['e'] if ww else 0)
    lst = f'{J}/audio/parts/list.txt'; open(lst, 'w').write('\n'.join(f"file '{os.path.abspath(f)}'" for f in files))
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lst, '-c:a', 'libmp3lame', '-q:a', '2', f'{J}/audio/voice.mp3'], check=True)
    json.dump(words, open(f'{J}/audio/words.json', 'w')); json.dump(USAGE, open(f'{J}/content/usage.json', 'w'))
    mod = ', '.join(sorted(used))
    print(f'PROGRESS {len(chunks)} {len(chunks)} {len(words)} words · {offset:.1f}s · {gv} · {mod}', file=sys.stderr, flush=True)
    print(json.dumps({'words': len(words), 'duration': round(offset, 2), 'model': mod, 'parts': len(chunks), 'provider': PROVIDER, 'voice': gv,
                      'region': region, 'align': VG.align_model(), 'usage': USAGE}))
    sys.exit(0)

# an official voice (official_voices.json: Verity, Tristan) keeps its fixed settings; the job's speed or style overrides that one field
OV = next((v for v in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'official_voices.json')))['voices'] if v['voice_id'] == S.get('voice_id') and v.get('settings')), None)
def speak(text):
    vs = ({**OV['settings'], **{k: S[k] for k in ('speed', 'style') if S.get(k) is not None}} if OV else {
        'stability': S.get('stability', 0.5), 'similarity_boost': S.get('similarity', 0.75), 'style': S.get('style', 0.2), 'use_speaker_boost': True, 'speed': S.get('speed', 1.0)})
    return EL.call(f"/v1/text-to-speech/{S['voice_id']}/with-timestamps?output_format=mp3_44100_128", {'text': text, 'model_id': MODEL, 'voice_settings': vs})

os.makedirs(f'{J}/audio/parts', exist_ok=True)
words, offset, files, seg = [], 0.0, [], 0
for ci, ch in enumerate(chunks):
    text = '\n\n'.join(ch)
    print(f'PROGRESS {ci} {len(chunks)} narrating part {ci + 1}/{len(chunks)} ({len(text)} chars)', file=sys.stderr, flush=True)
    d = speak(text); USAGE['tts_chars'] += len(text); f = f'{J}/audio/parts/p{ci:03d}.mp3'; open(f, 'wb').write(base64.b64decode(d['audio_base64'])); files.append(f)
    a = d['alignment']; chars, st, en = a['characters'], a['character_start_times_seconds'], a['character_end_times_seconds']
    # characters → words; a blank line in the text starts a new paragraph segment
    w, ws, we, nl = '', None, None, 0
    for c, s, e in zip(chars + [' '], st + [st[-1] if st else 0], en + [en[-1] if en else 0]):
        if c.isspace():
            if w: words.append({'w': w, 's': round(ws + offset, 3), 'e': round(we + offset, 3), 'p': 1.0, 'seg': seg}); w = ''
            nl = nl + 1 if c == '\n' else nl
            if nl >= 2: seg += 1; nl = 0
            continue
        nl = 0
        if not w: ws = s
        w += c; we = e
    seg += 1
    dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], capture_output=True, text=True).stdout)
    offset += dur
lst = f'{J}/audio/parts/list.txt'; open(lst, 'w').write('\n'.join(f"file '{os.path.abspath(f)}'" for f in files))
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lst, '-c:a', 'libmp3lame', '-q:a', '2', f'{J}/audio/voice.mp3'], check=True)
json.dump(words, open(f'{J}/audio/words.json', 'w')); json.dump(USAGE, open(f'{J}/content/usage.json', 'w'))
print(f'PROGRESS {len(chunks)} {len(chunks)} {len(words)} words · {offset:.1f}s · {MODEL}', file=sys.stderr, flush=True)
print(json.dumps({'words': len(words), 'duration': round(offset, 2), 'model': MODEL, 'parts': len(chunks), 'provider': 'elevenlabs', 'account': sorted(EL.used), 'usage': USAGE}))
