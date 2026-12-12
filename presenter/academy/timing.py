"""Step 2: word timings of the approved narration, and the lip-sync pieces (cut only between sentences)."""
import json, subprocess
from academy.lesson import MAX_CHUNK, TAIL


def chunks_from_words(ws, max_len=MAX_CHUNK):
    """Sentence units (a full stop, question mark or exclamation mark followed by a pause, or any long pause), merged inside a
    paragraph up to max_len. A single sentence longer than max_len stays whole: a cut never falls inside a sentence."""
    units, a = [], None
    for i, w in enumerate(ws):
        if a is None: a = max(0.0, w["s"] - 0.12)
        last = i == len(ws) - 1; gap = (ws[i + 1]["s"] - w["e"]) if not last else 9
        newp = last or ws[i + 1]["p"] != w["p"]
        if newp or (w["w"][-1:] in ".?!" and gap >= 0.2) or gap >= 0.45:
            end = (w["e"] + 0.18) if newp else (w["e"] + ws[i + 1]["s"]) / 2
            units.append({"p": w["p"], "start": a, "end": end}); a = None if newp else end
    out = []
    for u in units:
        if out and out[-1]["p"] == u["p"] and u["end"] - out[-1]["start"] <= max_len and abs(out[-1]["end"] - u["start"]) < 1e-6: out[-1]["end"] = u["end"]
        else: out.append(dict(u))
    for k, c in enumerate(out):
        c.update(id=f"w{k + 1:02d}", start=round(c["start"], 3), end=round(c["end"], 3)); c["len"] = round(c["end"] - c["start"], 3)
    return [{"p": c["p"], "start": c["start"], "end": c["end"], "id": c["id"], "len": c["len"]} for c in out]


def run(L):
    import librosa
    from faster_whisper import WhisperModel
    m = WhisperModel("medium.en", device="cpu", compute_type="int8", cpu_threads=24)
    words, pstart, t0 = [], [], 0.0
    for i in range(1, len(L.paras) + 1):
        y, sr = librosa.load(str(L.work / "vo" / f"p{i:02d}.wav"), sr=16000, mono=True); pstart.append(round(t0, 3))
        segs, _ = m.transcribe(y, language="en", word_timestamps=True)
        words += [{"p": i, "w": w.word.strip(), "s": round(t0 + w.start, 3), "e": round(t0 + w.end, 3)} for s in segs for w in s.words]
        t0 += len(y) / sr
    chunks = chunks_from_words(words)
    (L.work / "timing.json").write_text(json.dumps({"words": words, "chunks": chunks, "pstart": pstart, "duration": round(t0, 3)}, indent=1)); L._T = None
    cut_audio(L)
    ls = [c["len"] for c in chunks]; print(f"timing: {len(words)} words, {len(chunks)} pieces, longest {max(ls)}s, mean {sum(ls) / len(ls):.2f}s")


def cut_audio(L):
    for c in L.T["chunks"]:
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{c['start']:.3f}", "-t", f"{c['len']:.3f}", "-i", str(L.work / "vo/master.wav"),
                        "-af", f"adelay=250:all=1,apad=pad_dur={TAIL}", "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le", str(L.work / "chunks" / f"{c['id']}.wav")], check=True)
