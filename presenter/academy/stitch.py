"""Step 4: one continuous presenter track for the film, with a short dissolve at every cut between clips."""
import subprocess
from academy.lesson import FPS, W, H, LEAD, XF


def run(L):
    """One track per side of the frame (left: presenter_track.mp4, right: presenter_track_right.mp4). A side holds its nearest frame
    while the other side's presenter speaks; the film fades between the two tracks at a change of presenter."""
    from academy.lesson import presenter
    allc = L.visible(); side = lambda c: presenter(L.presenter_of(c)).get("side", "left")
    for sd, name in (("left", "presenter_track.mp4"), ("right", "presenter_track_right.mp4")):
        ch = [c for c in allc if side(c) == sd]
        if ch: _track(L, ch, L.assets / name)


def _track(L, ch, dst):
    import cv2
    N = int(round(L.DUR * FPS))
    out = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                            "-c:v", "libx264", "-crf", "15", "-preset", "medium", "-g", "30", "-pix_fmt", "yuv420p", str(dst)], stdin=subprocess.PIPE)

    class Clip:
        def __init__(self, c):
            self.c = c; self.cap = cv2.VideoCapture(str(L.work / "pres" / f"{c['id']}.mp4")); self.f = self.cap.get(cv2.CAP_PROP_FPS); self.i = -1; self.fr = None
        def at(self, t):
            k = max(0, int((t - self.c["start"] + LEAD) * self.f + 1e-6))
            while self.i < k:
                ok, fr = self.cap.read()
                if not ok: break
                self.fr, self.i = fr, self.i + 1
            return self.fr

    clips = [Clip(c) for c in ch]; bounds = [c["start"] for c in ch]; ci = 0
    for n in range(N):
        t = n / FPS
        while ci + 1 < len(ch) and t >= bounds[ci + 1] + XF / 2: ci += 1
        fr = clips[ci].at(t)
        if ci + 1 < len(ch) and t >= bounds[ci + 1] - XF / 2:
            w = (t - (bounds[ci + 1] - XF / 2)) / XF; w = w * w * (3 - 2 * w); nxt = clips[ci + 1].at(t)
            if nxt is not None: fr = cv2.addWeighted(fr, 1 - w, nxt, w, 0)
        out.stdin.write(fr.tobytes())
    out.stdin.close(); out.wait(); print(f"stitch: {dst.name}: {N} frames at {FPS} fps, {len(ch)} clips")
