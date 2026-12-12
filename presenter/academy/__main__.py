"""Alberta AI Academy presenter pipeline.

  python -m academy <lesson-dir> <step> [options]
  steps, in order:
    voice       narration from lesson.json (stop here and get the audio approved)  [--mvai: MVAI's voices, timings from the alignment, no timing step]
    timing      word timings and lip-sync pieces
    plan        where the presenter is on screen, and the cost estimate (no spending)
    presenter   lip-synced clips with gates and re-rolls  [--dry]
    stitch      one presenter track with dissolves
    build       graphics (scenes.py) into the HyperFrames project
    check       HyperFrames check on the project
    render      1080p60 film to out/lesson.mp4
    validate    presenter-leak and card-entrance checks on the film
  python -m academy join <out.mp4> <part.mp4> ...     join finished parts into one programme
"""
import json, os, subprocess, sys

# MVAI pins the CLI in its image (ACADEMY_HF_BIN = the installed hyperframes 0.9.49); elsewhere npx fetches the same version
HF = [os.environ["ACADEMY_HF_BIN"]] if os.environ.get("ACADEMY_HF_BIN") else ["npx", "--yes", "hyperframes@0.9.49"]


def main():
    a = sys.argv[1:]
    if len(a) < 2: raise SystemExit(__doc__)
    if a[0] == "join":
        from academy import join; return join.run(a[1], a[2:])
    from academy.lesson import Lesson
    L = Lesson(a[0]); step = a[1]
    if step == "voice" and "--mvai" in a:
        from academy import mvai_voice; mvai_voice.run(L)      # MVAI narration: official voices, word timings from the TTS alignment
    elif step == "voice":
        from academy import voice; voice.run(L)
    elif step == "timing":
        from academy import timing; timing.run(L)
    elif step == "plan":
        from academy import presenter
        on = sum(b - a_ for a_, b in L.segments())
        print(f"plan: {len(L.visible())} of {len(L.T['chunks'])} pieces on screen; presenter visible {on:.0f}s of {L.T['duration']:.0f}s; estimate ${presenter.estimate(L):.2f} before re-rolls")
    elif step == "presenter":
        from academy import presenter; presenter.run(L, dry="--dry" in a)
    elif step == "stitch":
        from academy import stitch; stitch.run(L)
    elif step == "build":
        from academy import kit; kit.build(L)
    elif step == "check":
        r = subprocess.run([*HF, "check", "--json"], cwd=L.film, capture_output=True, text=True); t = r.stdout
        d = json.loads(t[t.index("{"):]); errs = []
        def walk(o):
            if isinstance(o, dict):
                if o.get("severity") == "error": errs.append(f"{o.get('code')}: {str(o.get('message'))[:200]}"); return
                for v in o.values(): walk(v)
            elif isinstance(o, list):
                for v in o: walk(v)
        walk(d); print("check:", "PASS" if d["ok"] else "FAIL", *errs[:10], sep="\n  " if errs else " ")
        if not d["ok"]: raise SystemExit(1)
    elif step == "render":
        subprocess.run([*HF, "render", "--fps", "60", "--quality", "standard", "-o", str(L.dir / "out/lesson.mp4")], cwd=L.film, check=True)
    elif step == "validate":
        from academy import validate
        ok, _ = validate.run(L, edges=[tuple(e) for e in L.cfg.get("validate_edges", [])])
        if not ok: raise SystemExit(1)
    else: raise SystemExit(__doc__)


main()
