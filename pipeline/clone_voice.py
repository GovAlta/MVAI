# clone_voice.py <sample-audio> <name> [classification] [approved] — create an ElevenLabs instant voice clone through Ent Tools; prints {"voice_id": ...}.
# ElevenLabs only (processed outside Canada): for Protected A or B work it runs only with the content owner's approval (approved = "1"/"true",
# the job's external_processing_ok); above Protected B never (pipeline/classification.py).
# Only call this with documented consent from the person whose voice it is (the app requires the consent box).
# The sample is normalised to mono 44.1 kHz mp3 and trimmed to 3 minutes first (ElevenLabs wants 1–3 min of clean speech).
import sys, os, json, subprocess, tempfile, uuid, urllib.request, ssl
src, name = sys.argv[1], sys.argv[2][:60]
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import classification as CL
import eleven as EL
label = sys.argv[3] if len(sys.argv) > 3 else 'Unclassified'
approved = (sys.argv[4] if len(sys.argv) > 4 else '').strip().lower() in ('1', 'true', 'yes')
_, stop = CL.notices({'classification': label, 'text': 'voice sample', 'external_processing_ok': approved, 'voice': {'provider': 'elevenlabs', 'cloned': True}})
if stop: sys.exit(f'Data classification: "{label}": cloning a voice sends the sample to ElevenLabs, outside Canada. It needs the content owner\'s approval '
                  '(external_processing_ok) for Protected A and B, and is never allowed above Protected B. Narrate with a Google voice in Canada instead.')
if not EL.configured(): sys.exit('ENT_TOOLS_URL / ENT_TOOLS_API_KEY (or ELEVENLABS_API_KEY) are not set')
tmp = os.path.join(tempfile.mkdtemp(), 'sample.mp3')
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', src, '-t', '180', '-ac', '1', '-ar', '44100', '-c:a', 'libmp3lame', '-q:a', '2', tmp], check=True)
b = uuid.uuid4().hex
parts = [f'--{b}\r\nContent-Disposition: form-data; name="name"\r\n\r\n{name}\r\n'.encode(),
         f'--{b}\r\nContent-Disposition: form-data; name="description"\r\n\r\nCreated by motion-video with recorded consent\r\n'.encode(),
         f'--{b}\r\nContent-Disposition: form-data; name="files"; filename="sample.mp3"\r\nContent-Type: audio/mpeg\r\n\r\n'.encode(), open(tmp, 'rb').read(), f'\r\n--{b}--\r\n'.encode()]
# Ent Tools first; on a money refusal the fallback account (eleven.py). The voice then exists only on the account that made it.
print(json.dumps(EL.call('/v1/voices/add', data=b''.join(parts), content_type=f'multipart/form-data; boundary={b}', timeout=300)))
