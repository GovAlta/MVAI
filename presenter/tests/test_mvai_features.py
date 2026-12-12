"""Tests of MVAI's presenter additions of 2026-11-19 (no paid calls, no network): pose and seams, take choice, review mode, retake,
panel-only updates, piece planning. Run in the presenter image (its MediaPipe, ffmpeg and Python):

  docker run --rm -v $PWD:/src -w /src/presenter <mv-presenter image> /app/.venv-presenter/bin/python tests/test_mvai_features.py
"""
import json, math, os, pathlib, shutil, subprocess, sys, tempfile
import numpy as np, cv2

HERE = pathlib.Path(__file__).resolve().parent; PRES = HERE.parent; sys.path.insert(0, str(PRES))
from academy.lesson import Lesson, presenter, W, H, LEAD
from academy import presenter as P, mvai_pose as MP, mvai_opts as MO, mvai_job as MJ, mvai_voice as MV, timing

RESULTS = []


def test(fn):
    try: fn(); RESULTS.append((fn.__name__, True, "")); print(f"PASS {fn.__name__}", flush=True)
    except Exception as e:
        import traceback; RESULTS.append((fn.__name__, False, repr(e))); print(f"FAIL {fn.__name__}: {e!r}"); traceback.print_exc()
    return fn


# ---------- synthetic presenter pictures ----------
PROF = presenter("tristan"); START = cv2.imread(str(PROF["dir"] / PROF["starter"]))


def moved(img, tilt=0.0, scale=1.0, dx=0.0, dy=0.0):
    """The starter turned by `tilt` degrees, scaled and shifted about the face (approximately the face centre of the starter)."""
    h, w = img.shape[:2]; c = (w * 0.735, h * 0.37)
    M = cv2.getRotationMatrix2D(c, -tilt, scale); M[0, 2] += dx; M[1, 2] += dy
    return cv2.warpAffine(img, M, (w, h), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)


def video(path, frames, fps=24):
    h, w = frames[0].shape[:2]
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{w}x{h}", "-r", str(fps), "-i", "-", "-c:v", "libx264", "-crf", "16", "-pix_fmt", "yuv420p", str(path)], stdin=subprocess.PIPE)
    for f in frames: p.stdin.write(f.tobytes())
    p.stdin.close(); p.wait(); return path


def framed(img):
    """A frame as the film shows it: the still-track warp (face at the presenter's framing)."""
    tr = (np.array([[0, 0, 0]], float), 24, img.shape[1], img.shape[0])
    import mediapipe as mp
    r = MP._landmarkers()["face"].detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=cv2.cvtColor(img, cv2.COLOR_BGR2RGB))); f = r.face_landmarks[0]; h, w = img.shape[:2]
    tr[0][0] = ((f[10].x + f[152].x) / 2 * w, (f[10].y + f[152].y) / 2 * h, abs(f[152].y - f[10].y) * h)
    return cv2.warpAffine(img, MP.warp(tr, PROF, 0), (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)


@test
def pose_measures_known_offsets():
    a = MP.pose_of(framed(START), "right")
    assert a and a["shoulders"] is not None, a
    for tilt in (4.0, 8.0, -6.0):
        b = MP.pose_of(framed(moved(START, tilt=tilt)), "right"); d = MP.seam(a, b)
        assert abs(d["tilt_deg"] - tilt) < 1.0, (tilt, d)
        assert d["ok"] == (abs(tilt) < 5), (tilt, d)
    # a still frame re-framed is re-centred on the face: a shift of the raw picture must not show as a seam shift after re-framing
    b = MP.pose_of(framed(moved(START, dx=80, dy=40)), "right"); d = MP.seam(a, b)
    assert d["shift_px"] < 8 and abs(d["scale_pct"]) < 2, d
    # the re-framing of a take removes slow drift, not a jump: a tilted frame still reads as tilted
    b = MP.pose_of(framed(moved(START, tilt=6.8)), "right"); assert not MP.seam(a, b)["ok"]


@test
def pose_of_takes_at_the_seam_frames():
    tmp = pathlib.Path(tempfile.mkdtemp()); n = 48
    frames = [moved(START, tilt=8.0 * i / (n - 1)) for i in range(n)]   # drifts from 0 to 8 degrees over 2 s
    take = video(tmp / "t.mp4", frames); tr = P.track(take)
    c = {"id": "w01", "start": 0.0, "len": 1.5}; nxt = {"id": "w02", "start": 1.5}
    pz = MP.take_pose(take, tr, PROF, c, nxt)
    assert pz["first_i"] == round(LEAD * 24) and pz["last_i"] == round((1.5 + LEAD) * 24), pz
    tilt_at = lambda i: 8.0 * i / (n - 1)
    assert abs((pz["last"]["tilt"] - pz["first"]["tilt"]) - (tilt_at(pz["last_i"]) - tilt_at(pz["first_i"]))) < 1.0, pz


def fake_lesson(n=3, who="tristan", lens=(4.0, 5.0, 4.0)):
    """A lesson folder with timing, cut audio and accepted takes for n pieces of one presenter, no video model involved."""
    d = pathlib.Path(tempfile.mkdtemp(prefix="mvai-feat-")); (d / "work").mkdir()
    words, chunks, t = [], [], 0.0
    for k in range(n):
        ln = lens[k]; chunks.append({"p": 1, "start": round(t, 3), "end": round(t + ln, 3), "id": f"w{k + 1:02d}", "len": ln})
        for j in range(int(ln * 2)): words.append({"p": 1, "w": f"word{k}{j}", "s": round(t + j * 0.5, 3), "e": round(t + j * 0.5 + 0.4, 3)})
        t += ln
    spec = {"kit": "academy-presenter", "title": "t", "presenter": who, "paragraphs": [{"presenter": who, "text": "x"}],
            "scenes": [{"type": "panel", "id": "a", "from": 0, "to": "END", "chip": "c", "title": "t", "blocks": [{"type": "text-card", "top": 230, "height": 150, "big": "one", "small": "two", "cue": "1:word00"}]}]}
    (d / "spec.json").write_text(json.dumps(spec))
    L = Lesson(d); (L.work / "timing.json").write_text(json.dumps({"words": words, "chunks": chunks, "pstart": [0.0], "duration": round(t, 3)})); L._T = None
    return L


def pose(tilt, cx=1411.0, cy=400.0, w=230.0):
    return {"cx": cx, "cy": cy, "w": w, "tilt": tilt, "shoulders": 0.0}


def entry(take, first, last, ok=True, **k):
    return {"take": take, "ok": ok, "ok_gates": ok, "audio_ok": True, "sync_ok": True, "framing_ok": True, "lighting_ok": True, "covers_ok": True, "edges_ok": True,
            "conf": 5.0, "drift": 0.0, "audio_corr": 0.99, "audio_lag": 0.0, **k, "pose": {"first": first, "last": last, "next_start": None}}


@test
def seam_scoring_and_take_choice():
    L = fake_lesson()
    c = L.T["chunks"]
    for i, x in enumerate(c): c[i]["next"] = c[i + 1]["start"] if i + 1 < len(c) else None
    logs = {"w01": [entry(1, pose(0), pose(6.5))],
            "w02": [entry(1, pose(0), pose(0)), entry(2, pose(6.0), pose(1.0)), entry(3, pose(1.0), pose(9.0), ok=False)],
            "w03": [entry(1, pose(0.5), pose(0))]}
    for cid, lg in logs.items():
        nx = next((x["next"] for x in c if x["id"] == cid), None)
        for e in lg: e["pose"]["next_start"] = nx
        (L.work / "pres" / f"{cid}.json").write_text(json.dumps(lg)); (L.work / "pres" / f"{cid}.mp4").write_bytes(b"clip " + cid.encode())
        for e in lg: (L.work / "takes" / f"{cid}_t{e['take']}.mp4").write_bytes(b"take")
    framed_calls = []
    P.reframe = lambda src, tr, prof, dst, zoom=1.0: framed_calls.append((pathlib.Path(src).name, zoom)) or pathlib.Path(dst).write_bytes(b"reframed " + pathlib.Path(src).name.encode())
    P.track = lambda p: (np.zeros((10, 3)), 24, 2048, 1152)
    # w02's take 1 starts at 0 degrees but w01 ends at 6.5: take 2 (starts at 6.0) meets w01; take 3 failed its gates and is never chosen
    res = MP.select(L)
    assert res["changed"] == ["w02"], res
    assert framed_calls == [("w02_t2.mp4", 1.0)], framed_calls
    s1 = next(s for s in res["seams"] if s["to"] == "w02"); s2 = next(s for s in res["seams"] if s["to"] == "w03")
    assert s1["ok"] and abs(s1["tilt_deg"] + 0.5) < 1e-6 and s1["to_take"] == 2, s1
    assert s2["ok"] and abs(s2["tilt_deg"] + 0.5) < 1e-6, s2
    assert MP.accepted(json.loads((L.work / "pres" / "w02.json").read_text()))[0] == 2
    # the seam gate's thresholds
    assert MP.seam(pose(0), pose(4.9))["ok"] and not MP.seam(pose(0), pose(5.0))["ok"]
    assert MP.seam(pose(0), pose(0, w=241.0))["ok"] and not MP.seam(pose(0), pose(0, w=242.0))["ok"]
    assert MP.seam(pose(0), pose(0, cx=1440.0))["ok"] and not MP.seam(pose(0), pose(0, cx=1442.0))["ok"]
    assert not MP.seam(pose(0), pose(3.0), {"tilt_deg": 2})["ok"]
    assert MP.cost(MP.seam(pose(0), pose(2))) < MP.cost(MP.seam(pose(0), pose(4)))


def m_of(**k):
    base = {"seen": 1.0, "face": 0.25, "face_peak": 0.27, "audio_corr": 0.99, "audio_lag": 0.0, "drift": 0.02, "conf": 5.0, "framing_ok": True, "audio_ok": True,
            "sync_ok": True, "lighting_ok": True, "covers_ok": True, "edges_ok": True, "edges": {"px": {"top": 70.0, "bottom": 0.0, "side": 0.0}, "streak": {"top": 4.0, "bottom": 0.0, "side": 0.0}}}
    base.update(k); base["ok_gates"] = all(base[g] for g in ("framing_ok", "audio_ok", "sync_ok", "lighting_ok", "covers_ok", "edges_ok")); return base


@test
def review_mode_never_passes_a_revoiced_take():
    P.edges = lambda take, tr, prof, step=10, zoom=1.0: {"px": {"top": 0.0, "bottom": 0.0, "side": 0.0}, "streak": {"top": 0.0, "bottom": 0.0, "side": 0.0}}   # the repair works
    review = MO.opts({"gate_mode": "review"}); strict = MO.opts({})
    edge = {"px": {"top": 70.0, "bottom": 30.0, "side": 0.0}, "streak": {"top": 4.0, "bottom": 40.0, "side": 0.0}}
    for corr in (0.13, 0.5, 0.80, 0.90, 0.92, 0.929):
        for extra in ({}, {"sync_ok": False, "conf": 2.8}, {"edges_ok": False, "edges": edge}, {"sync_ok": False, "conf": 2.9, "edges_ok": False, "edges": edge}):
            m = m_of(audio_corr=corr, audio_ok=False, **extra)
            for o in (review, strict, MO.opts({"auto_fix_edge_px": 150}), MO.opts({"gate_mode": "review", "auto_fix_edge_px": 150})):
                for final in (False, True):
                    assert P.judge("t.mp4", None, m, PROF, o, final)[0] is False, (corr, extra, o, final)
    m = m_of(audio_lag=0.06, audio_ok=False, sync_ok=False, conf=2.9)
    assert P.judge("t.mp4", None, m, PROF, review, True)[0] is False


@test
def review_mode_passes_only_the_named_near_misses():
    P.edges = lambda take, tr, prof, step=10, zoom=1.0: {"px": {"top": 0.0, "bottom": 0.0, "side": 0.0}, "streak": {"top": 0.0, "bottom": 0.0, "side": 0.0}}
    review = MO.opts({"gate_mode": "review"})
    # the zoom is about the face (so the face does not move): at most 5 per cent hides about 32 px at the bottom for Tristan (face at
    # 37 per cent of the height) and about 19 px at the top; a larger edge is not repaired
    small = {"px": {"top": 70.0, "bottom": 25.0, "side": 0.0}, "streak": {"top": 4.0, "bottom": 40.0, "side": 0.0}}
    big = {"px": {"top": 70.0, "bottom": 40.0, "side": 0.0}, "streak": {"top": 4.0, "bottom": 40.0, "side": 0.0}}
    ok, flag, z = P.judge("t", None, m_of(edges_ok=False, edges=small), PROF, review, final=True)
    assert ok and flag == "auto_fixed_edge" and 1.0 < z <= MO.EDGE_ZOOM_MAX, (ok, flag, z)
    assert P.judge("t", None, m_of(edges_ok=False, edges=small), PROF, review, final=False)[0] is False   # review waits for the last take
    assert P.judge("t", None, m_of(edges_ok=False, edges=big), PROF, review, final=True)[0] is False
    assert P.judge("t", None, m_of(edges_ok=False, edges=small, framing_ok=False), PROF, review, True)[0] is False
    ok, flag, _ = P.judge("t", None, m_of(sync_ok=False, conf=2.6), PROF, review, True); assert ok and flag == "needs_review_lipsync"
    assert P.judge("t", None, m_of(sync_ok=False, conf=2.4), PROF, review, True)[0] is False
    assert P.judge("t", None, m_of(sync_ok=False, conf=2.9, drift=0.2), PROF, review, True)[0] is False
    assert P.judge("t", None, m_of(sync_ok=False, conf=2.9, edges_ok=False, edges=small), PROF, review, True)[0] is False   # two near misses at once: no
    # the repair as its own option, in strict mode, on every take
    ok, flag, _ = P.judge("t", None, m_of(edges_ok=False, edges=small), PROF, MO.opts({"auto_fix_edge_px": 60}), final=False); assert ok and flag == "auto_fixed_edge"
    # an edge the zoom cannot hide, measured again on the scaled clip, fails
    P.edges = lambda take, tr, prof, step=10, zoom=1.0: {"px": {"top": 0.0, "bottom": 10.0, "side": 0.0}, "streak": {"top": 0.0, "bottom": 30.0, "side": 0.0}}
    assert P.judge("t", None, m_of(edges_ok=False, edges=small), PROF, review, True)[0] is False


@test
def strict_mode_is_unchanged():
    o = MO.opts({})
    assert o["gate_mode"] == "strict" and o["auto_fix_edge_px"] == 0 and o["pose_continuity"] == "starter" and o["seam_check"] == "report" and o["max_takes"] == 4
    import itertools
    edge = {"px": {"top": 70.0, "bottom": 30.0, "side": 0.0}, "streak": {"top": 4.0, "bottom": 40.0, "side": 0.0}}
    for bits in itertools.product([True, False], repeat=6):
        k = dict(zip(("framing_ok", "audio_ok", "sync_ok", "lighting_ok", "covers_ok", "edges_ok"), bits)); m = m_of(**k, conf=2.8 if not k["sync_ok"] else 5.0, edges=edge)
        for final in (False, True): assert P.judge("t", None, m, PROF, o, final) == (m["ok_gates"], None, 1.0), (k, final)
    assert P.GATES == {"seen": 0.97, "face_min": 0.13, "face_max": 0.34, "face_peak": 0.40, "audio_corr": 0.93, "audio_lag": 0.04, "drift": 0.085, "conf": 3.0}
    assert P.EDGE_STREAK == 16.0 and P.MAX_TAKES == 4


@test
def default_pieces_are_the_bundles():
    T = json.loads((PRES / "lessons/already-moving/timing.json").read_text())
    got, left = MV.pieces(T["words"])
    assert got == timing.chunks_from_words(T["words"]) == T["chunks"] and left == [], "default piece planning changed"


@test
def long_sentences_cut_at_their_longest_pause():
    ws, t = [], 0.0   # one 12 s sentence: words 0.4 s long, 0.1 s apart, a 0.35 s pause after word 9 and a 0.5 s pause after word 15
    for i in range(22):
        ws.append({"p": 1, "w": f"w{i}" + ("," if i in (9, 15) else "") + ("." if i == 21 else ""), "s": round(t, 3), "e": round(t + 0.4, 3)})
        t += 0.4 + (0.35 if i == 9 else 0.5 if i == 15 else 0.1)
    whole, _ = MV.pieces(ws); assert len(whole) == 2 and whole[0]["len"] == 8.4, whole   # default: the 8.4 s unit is never cut
    # the 0.5 s pause after word 15 already ends a unit (as today: any pause of 0.45 s); the 8.4 s unit before it is cut at its longest
    # pause (0.35 s after word 9), and the rest joins up to 7 s
    cut, left = MV.pieces(ws, max_len=7.0)
    assert len(cut) == 2 and left == [] and all(c["len"] <= 7.0 for c in cut), cut
    k = 9; mid = (ws[k]["e"] + ws[k + 1]["s"]) / 2
    assert abs(cut[0]["end"] - mid) < 1e-3 and cut[1]["start"] == cut[0]["end"], cut   # in the middle of the pause
    for c in cut:   # no cut inside a word, and 0.3 s of silence around every cut inside the sentence
        for w in ws: assert not (w["s"] < c["end"] < w["e"]), (c, w)
    gap = ws[k + 1]["s"] - ws[k]["e"]; assert gap >= MO.SPLIT_PAUSE
    cut2, left2 = MV.pieces(ws, max_len=4.0)
    assert all(c["len"] <= 7.0 for c in cut2) and left2, (cut2, left2)   # no pause left long enough: reported, not cut in speech
    one, _ = MV.pieces([{"p": 1, "w": "Hi.", "s": 0.1, "e": 0.5}, {"p": 1, "w": "Next.", "s": 0.8, "e": 1.2}], join=False); assert len(one) == 2


def lesson_with_audio(paras=("Hello there. This is one.", "And a second paragraph.")):
    d = pathlib.Path(tempfile.mkdtemp(prefix="mvai-panel-")); (d / "work/vo").mkdir(parents=True)
    spec = {"kit": "academy-presenter", "title": "t", "presenter": "verity", "gap": 0.8, "paragraphs": [{"presenter": "verity", "text": p} for p in paras],
            "scenes": [{"type": "panel", "id": "a", "from": 0, "to": "END", "chip": "c", "title": "t", "blocks": [{"type": "text-card", "top": 230, "height": 150, "big": "One line", "small": "and another", "cue": 0.5}]}]}
    (d / "spec.json").write_text(json.dumps(spec)); L = Lesson(d)
    wavs = []
    for i in range(1, len(paras) + 1):
        w = L.work / "vo" / f"p{i:02d}.wav"; subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", f"sine=frequency={300 + 40 * i}:duration=3", "-ar", "48000", "-ac", "1", str(w)], check=True); wavs.append(w)
    lst = L.work / "vo/list.txt"; lst.write_text("".join(f"file '{p}'\n" for p in wavs))
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(lst), "-ar", "48000", "-ac", "1", str(L.work / "vo/master.wav")], check=True)
    return L


@test
def panel_only_update_keeps_every_paid_piece():
    """A finished job's panels change (a card line removed, a headline changed), the narration does not: no piece to make, cost 0."""
    import types
    L = lesson_with_audio()
    calls = {"n": 0}
    def fake_whisper(*a, **k):   # a first transcription, then a different one: what an unrepeatable transcriber would give
        calls["n"] += 1; jitter = 0.01 * calls["n"]
        class Wd:
            def __init__(s, w, a, b): s.word, s.start, s.end = w, a, b
        class Sg: pass
        class M:
            def transcribe(self, y, **k):
                sg = Sg(); n = len(y) / 16000; sg.words = [Wd(" Hello.", 0.1, 0.6 + jitter), Wd(" there", 0.9, 1.3), Wd(" one.", 1.5, 2.2)] if n > 0 else []
                return [sg], None
        return M()
    sys.modules["faster_whisper"] = types.SimpleNamespace(WhisperModel=fake_whisper)
    MV.timings(L); before = MJ.piece_keys(L); sig0 = MJ.pieces_sig(L)
    vis = L.visible(); assert vis
    for c in vis:   # the paid run: every piece has its accepted take
        (L.work / "pres" / f"{c['id']}.json").write_text(json.dumps([{"take": 1, "ok": True}])); (L.work / "pres" / f"{c['id']}.mp4").write_bytes(b"paid")
        (L.work / "takes" / f"{c['id']}_t1.mp4").write_bytes(b"paid take")
    spec = json.loads((L.dir / "spec.json").read_text())   # the panel-only update
    spec["scenes"][0]["title"] = "A new *headline*"; spec["scenes"][0]["blocks"][0]["small"] = ""; (L.dir / "spec.json").write_text(json.dumps(spec))
    L2 = Lesson(L.dir); MV.timings(L2, voiced=set())
    assert calls["n"] == 1, f"the transcriber ran again on unchanged audio ({calls['n']} times)"
    sig1 = MJ.pieces_sig(L2); res = MJ.supersede(L2, sig0, before) if sig1 != sig0 else {"moved": []}
    assert sig1 == sig0 and res["moved"] == [], (sig0, sig1, res)
    from academy import hf
    hf.RATES.setdefault("minimax/h3/reference-to-video", 0.13)
    plan = MJ.plan_summary(L2)
    assert plan["to_make"] == [] and plan["estimate_to_make_usd"] == 0, plan
    # a job made before the cache (no words.json): unchanged paragraphs take their words from the previous timing.json
    (L2.work / "vo/words.json").unlink(); MV.timings(Lesson(L.dir), voiced=set())
    assert calls["n"] == 1 and MJ.pieces_sig(Lesson(L.dir)) == sig0
    # a paragraph voiced again is transcribed again
    MV.timings(Lesson(L.dir), voiced={2}); assert calls["n"] == 1   # same audio bytes: the cache by audio wins
    w = L.work / "vo/p02.wav"; subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", "sine=frequency=500:duration=3.2", "-ar", "48000", "-ac", "1", str(w)], check=True)
    MV.timings(Lesson(L.dir), voiced={2}); assert calls["n"] == 2


@test
def single_piece_retake_leaves_the_rest_alone():
    L = fake_lesson()
    for cid, tilt in (("w01", 6.5), ("w02", 0.0), ("w03", 0.0)):
        e = entry(1, pose(0), pose(tilt if cid == "w01" else 0.0)); e["pose"]["next_start"] = next((x["start"] for x in L.T["chunks"] if x["start"] > next(c["start"] for c in L.T["chunks"] if c["id"] == cid)), None)
        (L.work / "pres" / f"{cid}.json").write_text(json.dumps([e])); (L.work / "pres" / f"{cid}.mp4").write_bytes(b"clip " + cid.encode()); (L.work / "takes" / f"{cid}_t1.mp4").write_bytes(b"take")
    (L.work / "ledger.jsonl").write_text(json.dumps({"request_id": "r1", "tag": "x|w01|t1", "est_usd": 0.91, "status": "completed"}) + "\n")
    keep = {f: (L.work / f).read_bytes() for f in ("pres/w01.json", "pres/w01.mp4", "pres/w03.json", "pres/w03.mp4", "takes/w01_t1.mp4", "takes/w03_t1.mp4", "timing.json", "ledger.jsonl")}
    made = []
    def fake_take(L_, c, take, prof, wav, text, o, attempt=None):   # new takes: the second one starts where w01 ends
        made.append((c["id"], take, attempt)); (L_.work / "takes" / f"{c['id']}_t{take}.mp4").write_bytes(b"new take")
        e = entry(take, pose(6.0 if take == 3 else 0.0), pose(1.0)); e["pose"]["next_start"] = 9.0
        return e, (np.zeros((10, 3)), 24, 2048, 1152)
    P.one_take = fake_take
    P.reframe = lambda src, tr, prof, dst, zoom=1.0: pathlib.Path(dst).write_bytes(b"reframed " + pathlib.Path(src).name.encode())
    P.track = lambda p: (np.zeros((10, 3)), 24, 2048, 1152)
    out, res = MJ.retake(L, {"pieces": ["w02"], "max_new_takes": 4, "reason": "pose"}, MO.opts(L.cfg))
    assert [m[0] for m in made] == ["w02", "w02"] and [m[1] for m in made] == [2, 3] and [m[2] for m in made] == [1, 2], made   # stops when the seams pass
    for f, b in keep.items(): assert (L.work / f).read_bytes() == b, f"{f} changed"
    assert MP.accepted(json.loads((L.work / "pres/w02.json").read_text()))[0] == 3
    assert (L.work / "pres/w02.mp4").read_bytes() == b"reframed w02_t3.mp4"
    s = next(x for x in res["seams"] if x["to"] == "w02"); assert s["ok"], s
    try: MJ.retake(L, {"pieces": ["w09"]}, MO.opts(L.cfg)); raise AssertionError("an unknown piece was accepted")
    except SystemExit as e: assert "no piece" in str(e)


@test
def continuity_starts_from_the_previous_cut_frame():
    L = fake_lesson(); tmp = L.work / "takes"
    frames = [moved(START, tilt=8.0 * i / 47) for i in range(48 * 3)]
    video(tmp / "w01_t1.mp4", frames); (L.work / "pres/w01.json").write_text(json.dumps([{"take": 1, "ok": True}]))
    o = MO.opts({"pose_continuity": "previous"}); c2 = L.T["chunks"][1]
    img, what = P.start_image(L, c2, PROF, 1, o)
    assert what.startswith("previous:w01_t1@") and pathlib.Path(img).exists(), what
    i = round((c2["start"] - 0.0 + LEAD) * 24); assert abs(float(what.split("@")[1][:-1]) - i / 24) < 0.006
    assert P.start_image(L, c2, PROF, 3, o)[1] == "starter"                      # later takes go back to the starter
    assert P.start_image(L, L.T["chunks"][0], PROF, 1, o)[1] == "starter"        # a first piece has nothing before it
    assert P.start_image(L, c2, PROF, 1, MO.opts({}))[1] == "starter"           # default: the starter


@test
def levels_pick_each_presenters_look():
    import academy.lesson as AL
    for n in ("verity", "tristan"):
        base = presenter(n, 1)
        assert base["starter"] == {"verity": "starters/a_neutral.png", "tristan": "starters/a_lit.png"}[n] and base["level"] == 1
        seen = {base["starter"]}
        for lv in (2, 3, 4):
            p = presenter(n, lv); assert (p["dir"] / p["starter"]).exists() and p["starter"] not in seen and p["level"] == lv, p["starter"]
            assert p["face_luma"] >= base["face_luma"] - 1, (n, lv, p["face_luma"])   # a look never loosens the lighting gate
            assert p["framing"] == base["framing"] and p["voice"] == base["voice"] and p["prompt"] == base["prompt"]
            seen.add(p["starter"])
    L = fake_lesson(); spec = json.loads((L.dir / "spec.json").read_text()); spec["level"] = 3; (L.dir / "spec.json").write_text(json.dumps(spec))
    L3 = Lesson(L.dir); assert AL.LEVEL == 3 and presenter("tristan")["starter"] == "starters/level3.png"
    spec.pop("level"); (L.dir / "spec.json").write_text(json.dumps(spec)); Lesson(L.dir); assert presenter("tristan")["starter"] == "starters/a_lit.png"
    try: presenter("verity", 5); raise AssertionError("level 5 accepted")
    except SystemExit: pass


@test
def a_level_change_sets_the_clips_aside():
    L = lesson_with_audio(); import types
    class M:
        def transcribe(self, y, **k):
            class Wd:
                def __init__(s, w, a, b): s.word, s.start, s.end = w, a, b
            class Sg: pass
            sg = Sg(); sg.words = [Wd(" Hello.", 0.1, 0.6), Wd(" there", 0.9, 1.3)]; return [sg], None
    sys.modules["faster_whisper"] = types.SimpleNamespace(WhisperModel=lambda *a, **k: M())
    MV.timings(L); sig1 = MJ.pieces_sig(L); before = MJ.piece_keys(L, 1)
    for c in L.visible(): (L.work / "pres" / f"{c['id']}.json").write_text("[]"); (L.work / "pres" / f"{c['id']}.mp4").write_bytes(b"level 1 clip")
    spec = json.loads((L.dir / "spec.json").read_text()); spec["level"] = 2; (L.dir / "spec.json").write_text(json.dumps(spec))
    L2 = Lesson(L.dir); assert MJ.pieces_sig(L2) != sig1
    res = MJ.supersede(L2, sig1, before); assert res["kept"] == [] and len(res["moved"]) == len(L.visible()), res
    spec.pop("level"); (L.dir / "spec.json").write_text(json.dumps(spec)); assert MJ.pieces_sig(Lesson(L.dir)) == sig1   # level 1 jobs keep their hash


@test
def a_zero_take_retake_repairs_without_generating():
    L = fake_lesson(n=1, lens=(3.2,))
    edge = {"px": {"top": 80.0, "bottom": 18.0, "side": 0.0}, "streak": {"top": 7.0, "bottom": 46.0, "side": 0.0}}
    log = [dict(entry(k, pose(0), pose(0), ok=False), edges=edge, edges_ok=False, ok_gates=False, conf=6.0 - k * 0.1, failed=["edges"]) for k in (1, 2)]
    log.append({**log[0], "chosen": 1}); (L.work / "pres/w01.json").write_text(json.dumps(log)); (L.work / "pres/w01.mp4").write_bytes(b"best take, streaked")
    for k in (1, 2): (L.work / "takes" / f"w01_t{k}.mp4").write_bytes(b"take")
    P.one_take = lambda *a, **k: (_ for _ in ()).throw(AssertionError("a take was generated"))
    P.edges = lambda take, tr, prof, step=10, zoom=1.0: {"px": {"top": 0.0, "bottom": 0.0, "side": 0.0}, "streak": {"top": 0.0, "bottom": 0.0, "side": 0.0}}
    P.track = lambda p: (np.zeros((10, 3)), 24, 2048, 1152); framed = []
    P.reframe = lambda src, tr, prof, dst, zoom=1.0: framed.append((pathlib.Path(src).name, zoom)) or pathlib.Path(dst).write_bytes(b"repaired")
    spec = json.loads((L.dir / "spec.json").read_text()); spec["auto_fix_edge_px"] = 30; (L.dir / "spec.json").write_text(json.dumps(spec)); L = Lesson(L.dir)
    out, res = MJ.retake(L, {"pieces": ["w01"], "max_new_takes": 0, "reason": "gates"}, MO.opts(L.cfg))
    lg = json.loads((L.work / "pres/w01.json").read_text()); last = lg[-1]
    assert last.get("flag") == "auto_fixed_edge" and last["chosen"] == 1 and 1.0 < last["zoom"] <= MO.EDGE_ZOOM_MAX, last
    assert framed == [("w01_t1.mp4", last["zoom"])], framed
    assert not [e for e in lg if e.get("take", 0) > 2], "a new take number appeared"


@test
def an_unheard_cue_is_reported_not_fatal():
    L = fake_lesson(); spec = json.loads((L.dir / "spec.json").read_text()); spec["scenes"][0]["blocks"][0]["cue"] = "1:notsaid-0.2"; (L.dir / "spec.json").write_text(json.dumps(spec))
    rep = MJ.cue_report(Lesson(L.dir)); bad = [c for c in rep if c.get("error")]
    assert bad and "not heard" in bad[0]["error"], rep


@test
def french_cues_and_language():
    from academy.lesson import _n
    assert _n("Étape") == _n("etape") == "etape" and _n("français") == "francais" and _n("Welcome,") == "welcome" and _n("AI-generated") == "aigenerated"
    assert MO.opts({})["language"] == "en" and MO.opts({"language": "fr"})["language"] == "fr"
    try: MO.opts({"language": "de"}); raise AssertionError("de accepted")
    except SystemExit: pass
    for n in ("marie-pierre", "michel"):
        p = presenter(n); assert p["language"] == "fr" and p["voice"]["voice_id"] and (p["dir"] / p["starter"]).exists()
        for lv in (2, 3): assert (p["dir"] / presenter(n, lv)["starter"]).exists()
    assert presenter("verity").get("language", "en") == "en"
    from academy.lesson import said
    assert said(["Bonjour,", "je", "m", "'appelle", "Marie", "-Pierre."]) == "Bonjour, je m'appelle Marie-Pierre."
    assert said(["Hi,", "I'm", "Verity."]) == "Hi, I'm Verity." and said(["one", ",", "two"]) == "one, two"


@test
def options_are_checked():
    for bad in ({"gate_mode": "loose"}, {"pose_continuity": "next"}, {"seam_check": "always"}, {"auto_fix_edge_px": 400}, {"max_piece_seconds": 20}, {"max_takes": 0}):
        try: MO.opts(bad); raise AssertionError(f"accepted {bad}")
        except SystemExit: pass


if __name__ == "__main__":
    bad = [r for r in RESULTS if not r[1]]
    print(f"\n{len(RESULTS) - len(bad)} of {len(RESULTS)} passed" + ("" if not bad else ": FAILED " + ", ".join(r[0] for r in bad)))
    sys.exit(1 if bad else 0)
