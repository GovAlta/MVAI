"""MVAI narration for a presenter lesson: steps 1 and 2 (voice and timing) in one, replacing voice.py + timing.run.

Each paragraph is voiced by its presenter's official voice (pipeline/official_voices.json, matched by the presenter's voice id; its fixed
settings, as the bundle sent them) through pipeline/eleven.py (Ent Tools first, the fallback account on a money refusal). The rest is the
bundle's: paragraphs padded with the lesson's gap into one 48 kHz master and out/narration.mp3; then timing.run (faster-whisper medium.en)
for the word timings, the pieces and the cut audio.

Why Whisper and not the TTS alignment (measured 2026-11-15 on MVAI's narration of the reference script): ElevenLabs spreads a pause over
the space and punctuation characters, so the gaps between words nearly vanish; pieces cut from the alignment ran to 18.2 s (the model
takes 15 s at most) and some cuts fell inside speech, 1.8 dB below the loudest word. Whisper on the same audio: longest piece 9.8 s, every
cut at least 27.7 dB below the loudest speech (the approved lesson: 33.8 dB). Word starts agree within 60 ms (median).
The alignment is kept for one thing: each heard word also carries the script's spelling ("a"), so a cue may name a word as written
(Whisper hears "Fable" as "Fabel", "Kling" as "Cling").

  python -m academy <lesson-dir> voice --mvai        (then no separate timing step)
Prints "VOICE i n" progress lines and a final JSON summary (characters sent, duration, pieces).
"""
import hashlib, json, os, pathlib, subprocess, sys
from academy.lesson import presenter
from academy import timing

MVAI = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(MVAI / "pipeline"))
OFFICIAL = json.loads((MVAI / "pipeline/official_voices.json").read_text())["voices"]
MODEL = "eleven_v4"


def settings_for(voice):
    """The official voice's settings when the presenter's voice is official; otherwise exactly what the bundle sent (speed only)."""
    ov = next((o for o in OFFICIAL if o["voice_id"] == voice["voice_id"]), None)
    return dict(ov["settings"]) if ov and ov.get("settings") else {"speed": voice.get("speed", 1.0)}


def words_from_alignment(a, p, t0):
    out, w, ws, we = [], "", None, None
    for c, s, e in zip(a["characters"] + [" "], a["character_start_times_seconds"] + [0], a["character_end_times_seconds"] + [0]):
        if c.isspace():
            if w and any(ch.isalnum() for ch in w): out.append({"p": p, "w": w, "s": round(t0 + ws, 3), "e": round(t0 + we, 3)})
            w = ""; continue
        if not w: ws = s
        w += c; we = e
    return out


def spell(heard, written):
    """Give heard words the script's spelling ("a") where they differ, paragraph by paragraph: the two word lists are aligned in order
    by their text (difflib); a run of misheard words takes the written run it replaces (one to one when the runs have the same length,
    else the whole written run on the run's first heard word, e.g. "2026" -> "twenty twenty six")."""
    import difflib, re
    from academy.lesson import _n as n   # MVAI: the same word match as cues (accents folded)
    for p in sorted({w["p"] for w in heard}):
        H = [w for w in heard if w["p"] == p]; Wr = [w for w in written if w["p"] == p]
        for op, i1, i2, j1, j2 in difflib.SequenceMatcher(None, [n(w["w"]) for w in H], [n(w["w"]) for w in Wr], autojunk=False).get_opcodes():
            if op != "replace": continue
            if i2 - i1 == j2 - j1:
                for k in range(i2 - i1): H[i1 + k]["a"] = Wr[j1 + k]["w"]
            else: H[i1]["a"] = " ".join(w["w"] for w in Wr[j1:j2])


def pieces(ws, max_len=None, join=True):
    """The lip-sync pieces from the word timings. Defaults: exactly timing.chunks_from_words (sentences merged up to 7.5 s, never cut).
    MVAI options (mvai_opts): join=False keeps one sentence per piece; max_len set also cuts a sentence longer than it at its longest
    pause of at least SPLIT_PAUSE s (never inside a word: the cut is the middle of the silence between two words). Returns
    (pieces, sentences that are still longer than max_len)."""
    from academy import mvai_opts as MO
    from academy.lesson import MAX_CHUNK
    if max_len is None and join: return timing.chunks_from_words(ws), []
    ml = max_len or MAX_CHUNK
    units, a, k0 = [], None, 0   # as timing.chunks_from_words, keeping each unit's words
    for i, w in enumerate(ws):
        if a is None: a = max(0.0, w["s"] - 0.12); k0 = i
        last = i == len(ws) - 1; gap = (ws[i + 1]["s"] - w["e"]) if not last else 9
        newp = last or ws[i + 1]["p"] != w["p"]
        if newp or (w["w"][-1:] in ".?!" and gap >= 0.2) or gap >= 0.45:
            end = (w["e"] + 0.18) if newp else (w["e"] + ws[i + 1]["s"]) / 2
            units.append({"p": w["p"], "start": a, "end": end, "w": (k0, i)}); a = None if newp else end; k0 = i + 1
    long_left = []
    def split(u):
        if max_len is None or u["end"] - u["start"] <= ml: return [u]
        k0, k1 = u["w"]; best = None
        for k in range(k0, k1):
            g = ws[k + 1]["s"] - ws[k]["e"]; cut = (ws[k]["e"] + ws[k + 1]["s"]) / 2
            if g >= MO.SPLIT_PAUSE and cut - u["start"] >= 1.0 and u["end"] - cut >= 1.0 and (best is None or g > best[0]): best = (g, k, cut)
        if best is None: long_left.append({"p": u["p"], "start": round(u["start"], 3), "len": round(u["end"] - u["start"], 3)}); return [u]
        _, k, cut = best
        return split({"p": u["p"], "start": u["start"], "end": cut, "w": (k0, k)}) + split({"p": u["p"], "start": cut, "end": u["end"], "w": (k + 1, k1)})
    units = [x for u in units for x in split(u)]
    out = []
    for u in units:
        if join and out and out[-1]["p"] == u["p"] and u["end"] - out[-1]["start"] <= ml and abs(out[-1]["end"] - u["start"]) < 1e-6: out[-1]["end"] = u["end"]
        else: out.append(dict(u))
    for k, c in enumerate(out):
        c.update(id=f"w{k + 1:02d}", start=round(c["start"], 3), end=round(c["end"], 3)); c["len"] = round(c["end"] - c["start"], 3)
    return [{"p": c["p"], "start": c["start"], "end": c["end"], "id": c["id"], "len": c["len"]} for c in out], long_left


def timings(L, voiced=()):
    """timing.run, but a paragraph whose audio is unchanged keeps the word timings it had (MVAI, 2026-11-19). Whisper is not exactly
    repeatable from one machine to the next: transcribing the same audio again moved a word end by 10 ms in Copilot p3-lesson, which
    moved a cut, changed two pieces' audio and set aside their paid clips on a panel-only change. Word timings are cached by the
    paragraph's audio (work/vo/words.json, sha256 of pNN.wav); for jobs made before the cache, a paragraph that was not voiced again
    takes its words from the previous timing.json."""
    import hashlib, librosa
    from academy import mvai_opts as MO
    o = MO.opts(L.cfg); cf = L.work / "vo" / "words.json"
    cache = json.loads(cf.read_text()) if cf.exists() else {}
    old = json.loads((L.work / "timing.json").read_text()) if (L.work / "timing.json").exists() else None
    model = None; words, pstart, t0 = [], [], 0.0
    for i in range(1, len(L.paras) + 1):
        wav = L.work / "vo" / f"p{i:02d}.wav"; key = hashlib.sha256(wav.read_bytes()).hexdigest()
        y, sr = librosa.load(str(wav), sr=16000, mono=True); pstart.append(round(t0, 3))
        rel = cache.get(key)
        if rel is None and old and i not in voiced and i <= len(old.get("pstart", [])):
            o0 = old["pstart"][i - 1]; rel = [{"w": w["w"], "s": round(w["s"] - o0, 3), "e": round(w["e"] - o0, 3)} for w in old["words"] if w["p"] == i]
            rel = rel or None
        if rel is None:
            if model is None:   # English: medium.en, as the bundle; any other language: the multilingual medium model (MVAI, 2026-11-27)
                from faster_whisper import WhisperModel
                model = WhisperModel("medium.en" if o["language"] == "en" else "medium", device="cpu", compute_type="int8", cpu_threads=24)
            segs, _ = model.transcribe(y, language=o["language"], word_timestamps=True)
            rel = [{"w": w.word.strip(), "s": round(w.start, 3), "e": round(w.end, 3)} for s in segs for w in s.words]
        cache[key] = rel
        words += [{"p": i, "w": w["w"], "s": round(t0 + w["s"], 3), "e": round(t0 + w["e"], 3)} for w in rel]
        t0 += len(y) / sr
    cf.write_text(json.dumps(cache))
    chunks, long_left = pieces(words, o["max_piece_seconds"], o["join_short_sentences"])
    (L.work / "timing.json").write_text(json.dumps({"words": words, "chunks": chunks, "pstart": pstart, "duration": round(t0, 3), "long_sentences": long_left}, indent=1)); L._T = None
    timing.cut_audio(L)
    for f in (L.work / "vo").glob("p*.voiced"): f.unlink()
    ls = [c["len"] for c in chunks]; print(f"timing: {len(words)} words, {len(chunks)} pieces, longest {max(ls)}s, mean {sum(ls) / len(ls):.2f}s")


def run(L):
    import base64, eleven as EL
    gap, words, pstart, t0, parts, chars = L.cfg.get("gap", 1.0), [], [], 0.0, [], 0
    for i, para in enumerate(L.paras, 1):
        v = presenter(para["presenter"])["voice"]; vs = settings_for(v)
        key = hashlib.sha256(json.dumps([para["text"], v["voice_id"], vs, MODEL]).encode()).hexdigest()[:16]
        mp3, wj = L.work / "vo" / f"p{i:02d}.mp3", L.work / "vo" / f"p{i:02d}.json"
        meta = json.loads(wj.read_text()) if wj.exists() else {}
        if not (mp3.exists() and meta.get("key") == key):
            d = EL.call(f"/v1/text-to-speech/{v['voice_id']}/with-timestamps?output_format=mp3_44100_192", {"text": para["text"], "model_id": MODEL, "voice_settings": vs}, timeout=240)
            mp3.write_bytes(base64.b64decode(d["audio_base64"])); chars += len(para["text"]); (L.work / "vo" / f"p{i:02d}.voiced").touch()
            meta = {"key": key, "voice_id": v["voice_id"], "settings": vs, "alignment": d["alignment"]}; wj.write_text(json.dumps(meta))
        wav = mp3.with_suffix(".wav")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(mp3), "-af", f"apad=pad_dur={gap}", "-ar", "48000", "-ac", "1", str(wav)], check=True)
        d = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(wav)]).decode())
        pstart.append(round(t0, 3)); words += words_from_alignment(meta["alignment"], i, t0); parts.append(wav); t0 += d
        print(f"VOICE {i} {len(L.paras)} {para['presenter']}", flush=True)
    lst = L.work / "vo/list.txt"; lst.write_text("".join(f"file '{p}'\n" for p in parts))
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(lst), "-ar", "48000", "-ac", "1", str(L.work / "vo/master.wav")], check=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(L.work / "vo/master.wav"), "-c:a", "libmp3lame", "-b:a", "192k", str(L.assets / "narration.mp3")], check=True)
    subprocess.run(["cp", str(L.assets / "narration.mp3"), str(L.dir / "out/narration.mp3")], check=True)
    dur = round(float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(L.work / "vo/master.wav")]).decode()), 3)
    voiced = {i for i, para in enumerate(L.paras, 1) if (L.work / "vo" / f"p{i:02d}.voiced").exists()}
    timings(L, voiced)                               # the bundle's word timings (cached per paragraph audio), pieces and cut audio
    T = json.loads((L.work / "timing.json").read_text()); spell(T["words"], words)
    (L.work / "timing.json").write_text(json.dumps(T, indent=1)); L._T = None
    chunks = T["chunks"]; ls = [c["len"] for c in chunks]
    out = {"paragraphs": len(parts), "duration": dur, "words": len(words), "pieces": len(chunks), "longest": max(ls), "mean": round(sum(ls) / len(ls), 2), "tts_chars": chars,
           "accounts": sorted(EL.used)}
    print(json.dumps(out)); return out


if __name__ == "__main__":
    from academy.lesson import Lesson
    run(Lesson(sys.argv[1]))
