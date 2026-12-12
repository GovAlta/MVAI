"""Regression tests against the reference lesson (lessons/already-moving). No paid calls.

  python tests/run.py          fast tests
  python tests/run.py --slow   also the lip-sync gate on stored takes and the checks on the rendered film
"""
import json, pathlib, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parents[1]; sys.path.insert(0, str(ROOT))
from academy.lesson import Lesson
from academy import timing, kit
L = Lesson(ROOT / "lessons/already-moving"); results = []


def test(name, fn):
    try: detail = fn(); results.append((name, True, detail or ""))
    except Exception as e: results.append((name, False, f"{type(e).__name__}: {str(e)[:300]}"))


def t_chunks():
    got = timing.chunks_from_words(L.T["words"]); want = L.T["chunks"]
    assert got == want, f"{len(got)} pieces vs {len(want)} stored"
    ws = L.T["words"]; ends = {round(w["e"], 3) for w in ws}
    for a, b in zip(got, got[1:]):
        if a["p"] == b["p"]:  # a cut inside a paragraph must sit in a pause after a sentence end or a long pause
            before = max((w for w in ws if w["e"] <= a["end"] + 1e-6), key=lambda w: w["e"]); after = min((w for w in ws if w["s"] >= a["end"] - 1e-6), key=lambda w: w["s"])
            assert before["w"][-1:] in ".?!" or after["s"] - before["e"] >= 0.45, f"cut inside a sentence at {a['end']}"
    return f"{len(got)} pieces, all cuts between sentences, longest {max(c['len'] for c in got)}s"


def t_plan():
    v = L.visible(); assert len(v) == 36, len(v)
    assert all((L.work / "pres" / f"{c['id']}.mp4").exists() for c in v), "a visible piece has no accepted clip"
    return "36 pieces on screen, each with an accepted clip"


def t_logs():
    for c in L.visible():
        log = json.loads((L.work / "pres" / f"{c['id']}.json").read_text()); assert log[-1][-1] is True or log[-1].get("ok"), c["id"]
    return "every clip's accepted take passed its gates"


def t_build():
    kit.build(L); got = (L.film / "compositions/gfx.html").read_text(); want = (ROOT / "tests/reference/gfx.html").read_text()
    assert got == want, "graphics differ from the approved lesson (tests/reference/gfx.html)"
    return f"graphics identical to the approved lesson ({len(got):,} characters)"


def t_cue():
    try: L.cue(1, "zzzz")
    except SystemExit as e: assert "not heard" in str(e); return "an unknown cue stops the build with the transcript"
    raise AssertionError("unknown cue did not stop the build")


def t_presenter_gate():
    try:
        from academy.lesson import presenter; presenter("_template")
    except SystemExit as e: return "a presenter without assets is refused: " + str(e)[:60]
    raise AssertionError("an unready presenter was accepted")


def t_check():
    r = subprocess.run(["npx", "--yes", "hyperframes@0.9.49", "check", "--json"], cwd=L.film, capture_output=True, text=True)
    d = json.loads(r.stdout[r.stdout.index("{"):]); assert d["ok"], "HyperFrames check failed"; return "HyperFrames check passes"


def t_gate():
    from academy import presenter as P
    good = next(c for c in L.visible()); log = json.loads((L.work / "pres" / f"{good['id']}.json").read_text())
    take = L.work / "takes" / f"{good['id']}_t{log[-1][0] if isinstance(log[-1], list) else log[-1]['take']}.mp4"      # the accepted take
    ok, m, _ = P.gate(take, L.work / "chunks" / f"{good['id']}.wav", good["len"])
    assert ok, m
    # the same picture against the wrong audio must fail the gate
    other = L.visible()[5]; ok2, m2, _ = P.gate(take, L.work / "chunks" / f"{other['id']}.wav", good["len"])
    assert not ok2, m2
    return f"accepted take passes (drift {m['drift']}s, confidence {m['conf']}); same take against another line's audio fails (audio match {m2['audio_corr']}, confidence {m2['conf']})"


def t_validate():
    from academy import validate
    ok, res = validate.run(L, edges=[tuple(e) for e in L.cfg["validate_edges"]]); assert ok, res
    return f"0 presenter leaks in {res['leak_samples_checked']} samples; cards land without overshoot"


tests = [("lip-sync pieces cut between sentences", t_chunks), ("presenter plan", t_plan), ("gate logs", t_logs), ("graphics build", t_build),
         ("unknown cue", t_cue), ("presenter without assets", t_presenter_gate), ("project check", t_check)]
if "--slow" in sys.argv: tests += [("lip-sync gate", t_gate), ("rendered film", t_validate)]
for n, f in tests: test(n, f)
for n, ok, d in results: print(("PASS  " if ok else "FAIL  ") + n + ("  ·  " + d if d else ""))
sys.exit(0 if all(ok for _, ok, _ in results) else 1)
