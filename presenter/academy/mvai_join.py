"""One programme from the parts of a mixed lesson (MVAI): presenter parts (this track, glass) and lesson parts (MVAI's goa-academy deck films).

The bundle's join (academy/join.py: 60 fps, 1080p, a 0.5 s fade between parts) with one addition: each part's loudness is measured
(EBU R128) and moved to -16 LUFS by a plain gain, so the voice level never jumps between a presenter part and a deck part (the deck
masters to -16 LUFS; presenter narration is not mastered and measured -16.8 to -17.1 LUFS on 2026-11-16).

  python -m academy.mvai_join <out.mp4> <part.mp4> ...
"""
import json, re, subprocess, sys

TARGET = -16.0


def loudness(path):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", path, "-map", "0:a:0", "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True)
    m = re.findall(r"I:\s+(-?[\d.]+) LUFS", r.stderr)
    return float(m[-1]) if m else None


def run(out, parts, fade=0.5):
    durs = [float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p]).decode()) for p in parts]
    gains = [(round(TARGET - l, 2) if l is not None and l > -70 else 0.0) for l in map(loudness, parts)]
    f, ins = [], []
    for i, (p, d, g) in enumerate(zip(parts, durs, gains)):
        ins += ["-i", p]
        vf = "fps=60,scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2,setsar=1,format=yuv420p"
        af = f"aformat=sample_rates=48000:channel_layouts=stereo,volume={g}dB"
        if i > 0: vf += f",fade=t=in:d={fade}"; af += ",afade=t=in:d=0.3"
        if i < len(parts) - 1: vf += f",fade=t=out:st={d - fade - 0.1:.3f}:d={fade + 0.1}"; af += f",afade=t=out:st={d - fade - 0.1:.3f}:d={fade + 0.1}"
        f += [f"[{i}:v]{vf}[v{i}]", f"[{i}:a]{af}[a{i}]"]
    f.append("".join(f"[v{i}][a{i}]" for i in range(len(parts))) + f"concat=n={len(parts)}:v=1:a=1[v][a]")
    subprocess.run(["ffmpeg", "-v", "error", "-y", *ins, "-filter_complex", ";".join(f), "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-crf", "18", "-preset", "medium",
                    "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", out], check=True)
    res = {"parts": len(parts), "seconds": round(sum(durs), 2), "gains_db": gains, "loudness": loudness(out)}
    print(json.dumps(res)); return res


if __name__ == "__main__":
    run(sys.argv[1], sys.argv[2:])
