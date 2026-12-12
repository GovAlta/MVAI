"""Join finished parts into one programme (for example presenter intro, MVAI academy-lesson section, presenter outro)."""
import subprocess


def run(out, parts, fade=0.5):
    durs = [float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p]).decode()) for p in parts]
    f, ins = [], []
    for i, (p, d) in enumerate(zip(parts, durs)):
        ins += ["-i", p]
        vf = "fps=60,scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2,setsar=1,format=yuv420p"
        af = "aformat=sample_rates=48000:channel_layouts=stereo"
        if i > 0: vf += f",fade=t=in:d={fade}"; af += ",afade=t=in:d=0.3"
        if i < len(parts) - 1: vf += f",fade=t=out:st={d - fade - 0.1:.3f}:d={fade + 0.1}"; af += f",afade=t=out:st={d - fade - 0.1:.3f}:d={fade + 0.1}"
        f += [f"[{i}:v]{vf}[v{i}]", f"[{i}:a]{af}[a{i}]"]
    f.append("".join(f"[v{i}][a{i}]" for i in range(len(parts))) + f"concat=n={len(parts)}:v=1:a=1[v][a]")
    subprocess.run(["ffmpeg", "-v", "error", "-y", *ins, "-filter_complex", ";".join(f), "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-crf", "18", "-preset", "medium",
                    "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", out], check=True)
    print(f"join: {len(parts)} parts, {sum(durs):.1f}s -> {out}")
