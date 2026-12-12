"""Acceptance test 1 of the presenter handover (no paid calls), for MVAI's copy of the presenter track.

  .venv/bin/python presenter/tests/run.py           fast: pieces, graphics build (character for character), cue and presenter refusals, HyperFrames check
  .venv/bin/python presenter/tests/run.py --slow    also: every stored take through MVAI's gate, compared with the bundle's gate logs;
                                                     MVAI's validate on the approved film

The reference lesson's script, plan, scenes and word timings are in presenter/lessons/already-moving. The stored takes, their gate logs,
the cut audio and the film's assets stay in the Academy presenter bundle (ACADEMY_BUNDLE, default ../academy-presenter):
this test only reads them, through symlinks in a scratch copy of the lesson, and writes nothing there.
"""
import json, os, pathlib, shutil, subprocess, sys, tempfile
from concurrent.futures import ProcessPoolExecutor

HERE = pathlib.Path(__file__).resolve().parent; PRES = HERE.parent; sys.path.insert(0, str(PRES))
for k in ("HYPERFRAMES_NO_TELEMETRY", "DO_NOT_TRACK", "HYPERFRAMES_NO_UPDATE_CHECK"): os.environ.setdefault(k, "1")   # no usage reports to the vendor
BUNDLE = pathlib.Path(os.environ.get("ACADEMY_BUNDLE", "../academy-presenter"))
SRC = BUNDLE / "lessons/already-moving"
from academy.lesson import Lesson
from academy import timing, kit

TMP = pathlib.Path(tempfile.mkdtemp(prefix="mvai-presenter-test-")); LD = TMP / "already-moving"
for d in ("work/takes", "work/chunks", "work/pres", "film", "out"): (LD / d).mkdir(parents=True)
for f in ("lesson.json", "plan.py", "scenes.py"): shutil.copy(PRES / "lessons/already-moving" / f, LD / f)
shutil.copy(PRES / "lessons/already-moving/timing.json", LD / "work/timing.json")
if SRC.exists():   # read-only links into the bundle: takes, cut audio, gate logs, the film's assets, the approved film
    for sub in ("takes", "chunks"):
        for f in (SRC / "work" / sub).iterdir(): (LD / "work" / sub / f.name).symlink_to(f)
    for f in (SRC / "work/pres").glob("*.json"): (LD / "work/pres" / f.name).symlink_to(f)
    (LD / "film/assets").symlink_to(SRC / "film/assets"); (LD / "out/lesson.mp4").symlink_to(SRC / "out/lesson.mp4")
L = Lesson(LD); results = []


def test(name, fn):
    try: detail = fn(); results.append((name, True, detail or ""))
    except Exception as e: results.append((name, False, f"{type(e).__name__}: {str(e)[:400]}"))


def t_chunks():
    got = timing.chunks_from_words(L.T["words"]); want = L.T["chunks"]
    assert len(want) == 56, f"{len(want)} stored pieces, expected 56"
    assert got == want, f"{len(got)} pieces vs {len(want)} stored"
    return f"chunks_from_words returns the {len(got)} stored pieces exactly"


def _same(got, want, what):
    assert got == want, f"{what} differs (first difference at character {next((i for i, (a, b) in enumerate(zip(got, want)) if a != b), min(len(got), len(want)))})"


def t_build():
    kit.build(L)
    got = (L.film / "compositions/gfx.html").read_text(); _same(got, (PRES / "tests/reference/gfx.html").read_text(), "gfx.html vs the approved lesson")
    out = [f"gfx.html identical to the approved lesson ({len(got):,} characters)"]
    if SRC.exists():   # the whole HyperFrames project against the bundle's own current build of the same lesson
        for name in ("index.html", "compositions/gfx.html", "compositions/bg.html", "compositions/under.html"):
            _same((L.film / name).read_text(), (SRC / "film" / name).read_text(), f"{name} vs the bundle's build")
        out.append("index, gfx, bg and under identical to the bundle's own build")
    # tests/reference/under.html predates the two-presenter name plates (#np became .np); the bundle's build differs from it the same way
    return "; ".join(out)


def t_json_spec():
    """The reference lesson written as MVAI's JSON spec (lessons/already-moving/spec.json) builds the same graphics as its scenes.py."""
    import re, collections
    D = TMP / "json-spec"; (D / "work").mkdir(parents=True)
    shutil.copy(PRES / "lessons/already-moving/spec.json", D / "spec.json"); shutil.copy(PRES / "lessons/already-moving/timing.json", D / "work/timing.json")
    J = Lesson(D); kit.build(J)
    got, want = (J.film / "compositions/gfx.html").read_text(), (PRES / "tests/reference/gfx.html").read_text()
    split = lambda s: (s[:s.index("<script>")], s[s.index("<script>"):s.index("</script>")])
    norm = lambda h: re.sub(r">\s+<", "><", h)
    stm = lambda js: [x.strip() for x in re.split(r";(?=tl\.|IN\(|OUT\(|count\(|words\(|glowN\(|draw\(|wave\(|document\.|\n)", js) if x.strip()]
    (gh, gj), (wh, wj) = split(got), split(want)
    assert norm(gh) == norm(wh), "the scenes' markup differs"
    a, b = stm(gj), stm(wj); assert collections.Counter(a) == collections.Counter(b), "the motion differs"
    tgt = lambda x: (re.findall(r'"(#[^" .]+)', x) or [x])[0]
    per = lambda L: {k: [x for x in L if tgt(x) == k] for k in {tgt(x) for x in L}}
    assert per(a) == per(b), "an element's animations run in a different order"
    for name in ("compositions/under.html", "compositions/bg.html", "index.html"):
        assert (J.film / name).read_text() == (L.film / name).read_text(), f"{name} differs"
    moved = sum(1 for x, y in zip(a, b) if x != y)
    return (f"28 scenes: markup identical (whitespace between tags aside), the same {len(a)} motion statements, every element's own animations in the same order "
            f"({moved} statements listed in a different place); cover plates, background and project identical")


def t_cue():
    try: L.cue(1, "zzzz")
    except SystemExit as e: assert "not heard" in str(e); return "an unknown cue stops the build with the transcript"
    raise AssertionError("unknown cue did not stop the build")


def t_presenter_refused():
    from academy.lesson import presenter
    try: presenter("_template")
    except SystemExit as e: return "a presenter without assets is refused"
    raise AssertionError("an unready presenter was accepted")


def t_check():
    hf = [os.environ["ACADEMY_HF_BIN"]] if os.environ.get("ACADEMY_HF_BIN") else ["npx", "--yes", "hyperframes@0.9.49"]
    r = subprocess.run([*hf, "check", "--json"], cwd=L.film, capture_output=True, text=True)
    d = json.loads(r.stdout[r.stdout.index("{"):]); assert d["ok"], "HyperFrames check failed"; return "HyperFrames 0.9.49 check passes"


def _gate_one(a):
    import torch; torch.set_num_threads(2)
    from academy import presenter as P
    cid, take, wav, slen, prof_name = a
    prof = P.presenter(prof_name)
    ok, m, _ = P.gate(pathlib.Path(take), pathlib.Path(wav), slen, prof=prof)
    ok0 = bool(m["framing_ok"] and m["audio_ok"] and m["sync_ok"])   # the gates the stored logs were made with (lighting came later)
    return cid, int(pathlib.Path(take).stem.split("_t")[1]), ok, ok0, m


def t_gates():
    jobs, logged = [], {}
    for c in L.T["chunks"]:
        f = L.work / "pres" / f"{c['id']}.json"
        if not f.exists(): continue
        for row in json.loads(f.read_text()):
            take, ok = (row[0], row[-1]) if isinstance(row, list) else (row["take"], row.get("ok"))
            logged[(c["id"], take)] = (bool(ok), row)
            jobs.append((c["id"], str(L.work / "takes" / f"{c['id']}_t{take}.mp4"), str(L.work / "chunks" / f"{c['id']}.wav"), c["len"], L.presenter_of(c)))
    with ProcessPoolExecutor(int(os.environ.get("GATE_PROCS", "4"))) as ex: got = list(ex.map(_gate_one, jobs))
    (TMP / "gates.json").write_text(json.dumps([{"piece": c, "take": t, "ok": ok, "ok_without_lighting": ok0, **m, "logged_ok": logged[(c, t)][0], "logged": logged[(c, t)][1]} for c, t, ok, ok0, m in got], indent=1))
    diff = [(c, t, logged[(c, t)][0], ok0) for c, t, ok, ok0, m in got if ok0 != logged[(c, t)][0]]
    light = [(c, t) for c, t, ok, ok0, m in got if ok0 and not ok]
    assert not diff, f"{len(diff)} of {len(got)} takes judged differently from the stored logs: {diff}"
    names = ["take", "seen", "face", "audio_corr", "drift", "conf", "ok"]
    off = {k: max(abs(m[k] - (dict(zip(names, logged[(c, t)][1])) if isinstance(logged[(c, t)][1], list) else logged[(c, t)][1])[k]) for c, t, ok, ok0, m in got) for k in names[1:6]}
    assert all(v < 1e-9 for v in off.values()), f"measurements differ from the stored logs: largest differences {off}"
    acc = sum(1 for *_x, ok0, _m in [(g[0], g[1], g[3], g[4]) for g in got] if ok0)
    return (f"all {len(got)} stored takes judged as in the logs, every measurement identical ({acc} accepted, {len(got) - acc} rejected); lighting gate (added after those logs) "
            + (f"would also reject {light}" if light else "passes every accepted take") + f"; measurements in {TMP / 'gates.json'}")


def t_validate():
    from academy import validate
    ok, res = validate.run(L, edges=[tuple(e) for e in L.cfg["validate_edges"]]); assert ok, res
    return f"MVAI's validate on the approved film: 0 presenter leaks in {res['leak_samples_checked']} samples; cards land without overshoot or reversal"


tests = [("lip-sync pieces", t_chunks), ("graphics build", t_build), ("the same lesson as a JSON spec", t_json_spec), ("unknown cue", t_cue), ("presenter without assets", t_presenter_refused), ("project check", t_check)]
if "--slow" in sys.argv:
    if not SRC.exists(): raise SystemExit(f"--slow needs the bundle's stored takes at {SRC}")
    tests += [("gate on every stored take", t_gates), ("validate the approved film", t_validate)]
for n, f in tests: test(n, f)
for n, ok, d in results: print(("PASS  " if ok else "FAIL  ") + n + ("  ·  " + d if d else ""))
print(f"scratch copy: {TMP}")
sys.exit(0 if all(ok for _, ok, _ in results) else 1)
