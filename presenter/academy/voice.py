"""Step 1: narration. One audio file per paragraph (ElevenLabs through Ent Tools), then one master track."""
import os, subprocess, requests, urllib3
from academy.lesson import presenter
urllib3.disable_warnings()


def run(L):
    gap, parts, total = L.cfg.get("gap", 1.0), [], 0.0
    for i, p in enumerate(L.paras, 1):
        v = presenter(p["presenter"])["voice"]; mp3 = L.work / "vo" / f"p{i:02d}.mp3"
        if not mp3.exists():
            url = f"{os.environ['ENT_TOOLS_URL']}/v1/proxy/elevenlabs/v1/text-to-speech/{v['voice_id']}?output_format=mp3_44100_192"
            hdr = {"X-API-Key": os.environ["ENT_TOOLS_API_KEY"], "Content-Type": "application/json"}
            body = {"text": p["text"], "model_id": v.get("model", "eleven_v4")}
            r = requests.post(url, headers=hdr, json={**body, "voice_settings": {"speed": v.get("speed", 1.0)}}, verify=False, timeout=240)
            if r.status_code != 200: r = requests.post(url, headers=hdr, json=body, verify=False, timeout=240)
            r.raise_for_status(); mp3.write_bytes(r.content)
        wav = mp3.with_suffix(".wav")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(mp3), "-af", f"apad=pad_dur={gap}", "-ar", "48000", "-ac", "1", str(wav)], check=True)
        d = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(wav)]).decode())
        parts.append(wav); total += d
    lst = L.work / "vo/list.txt"; lst.write_text("".join(f"file '{p}'\n" for p in parts))
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(lst), "-ar", "48000", "-ac", "1", str(L.work / "vo/master.wav")], check=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(L.work / "vo/master.wav"), "-c:a", "libmp3lame", "-b:a", "192k", str(L.assets / "narration.mp3")], check=True)
    subprocess.run(["cp", str(L.assets / "narration.mp3"), str(L.dir / "out/narration.mp3")], check=True)
    print(f"narration: {len(parts)} paragraphs, {total:.1f}s = {int(total // 60)}:{total % 60:04.1f}  ->  out/narration.mp3  (send this for approval before any lip-sync)")
