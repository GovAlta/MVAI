# mix.py <jobdir> [tail=3.0] — final narration track: voice (+ optional music bed, ducked under the voice).
# In: audio/voice.mp3 (TTS or the uploaded voice-over), optional src/bed.* (music bed).
# Out: audio/track.mp3 (the film's audio) and audio/track.wav (22 kHz mono, for analysis).
# Bed: looped to length, -20 dB under the voice with sidechain ducking, 1 s fade in, 2.5 s fade out.
# Master: two-pass-free loudnorm to -16 LUFS / -1.5 dBTP (the long-form / narrated target in doctrine/rules.md).
import sys, os, glob, subprocess
J = sys.argv[1]; tail = float(sys.argv[2]) if len(sys.argv) > 2 else 4.0   # closing card hold after the last word
voice = f'{J}/audio/voice.mp3'
vd = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', voice], capture_output=True, text=True).stdout)
D = vd + tail + 0.6   # 0.6 s of lead-in before the first word
bed = next(iter(glob.glob(f'{J}/src/bed.*')), None)
if bed:
    fc = (f"[0:a]adelay=600|600,apad=whole_dur={D},aformat=channel_layouts=stereo,asplit=2[v][sc];"
          f"[1:a]aformat=channel_layouts=stereo,volume=-20dB,afade=t=in:d=1,afade=t=out:st={D - 2.5}:d=2.5[b];"
          f"[b][sc]sidechaincompress=threshold=0.03:ratio=8:attack=20:release=350[bd];"
          f"[v][bd]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=11[a]")
    cmd = ['ffmpeg', '-loglevel', 'error', '-y', '-i', voice, '-stream_loop', '-1', '-i', bed, '-filter_complex', fc, '-map', '[a]', '-t', f'{D:.3f}', '-ar', '48000']
else:
    cmd = ['ffmpeg', '-loglevel', 'error', '-y', '-i', voice, '-af', f'adelay=600|600,apad=whole_dur={D},loudnorm=I=-16:TP=-1.5:LRA=11', '-t', f'{D:.3f}', '-ar', '48000']
subprocess.run(cmd + ['-c:a', 'libmp3lame', '-q:a', '2', f'{J}/audio/track.mp3'], check=True)
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', f'{J}/audio/track.mp3', '-ac', '1', '-ar', '22050', f'{J}/audio/track.wav'], check=True)
print(f'{{"duration": {D:.2f}, "bed": {"true" if bed else "false"}, "lead_in": 0.6}}')
# shift word timings by the lead-in so they match the mixed track (words.voice.json keeps the originals)
import json
wf, wv = f'{J}/audio/words.json', f'{J}/audio/words.voice.json'
if os.path.exists(wf):
    if not os.path.exists(wv): os.replace(wf, wv)
    W = json.load(open(wv)); json.dump([dict(w, s=round(w['s'] + 0.6, 3), e=round(w['e'] + 0.6, 3)) for w in W], open(wf, 'w'))
