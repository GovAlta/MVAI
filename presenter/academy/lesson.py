"""A lesson: its folder, script, presenters, timing and where the presenter is on screen."""
import importlib.util, json, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parents[1]
FPS, W, H = 60, 1920, 1080
LEAD, TAIL, XF = 0.275, 1.6, 0.30        # s of picture before the first word; silent tail per clip; dissolve between clips
MAX_CHUNK = 7.5                          # s: sentences are merged up to this length; cuts fall only between sentences
import unicodedata as _ud
_n = lambda s: re.sub(r"[^a-z0-9]", "", "".join(ch for ch in _ud.normalize("NFKD", s.lower()) if not _ud.combining(ch)))   # MVAI: accents folded (é = e), so French cue words match


LEVEL = None   # MVAI: the Academy level the current lesson is for (spec "level", 1-4; set by Lesson): it picks each presenter's look


def said(words):
    """MVAI: heard words as one line of text. Whisper splits French elisions and hyphenated names ("m" + "'appelle", "Marie" + "-Pierre"):
    a token that starts with an apostrophe or a hyphen joins the word before it. English text comes out as before."""
    out = ""
    for w in words:
        if out and not (w[:1] in "'’-" or out[-1:] in "'’-"): out += " "
        out += w
    return out.replace(" ,", ",").replace('"', "")


def presenter(name, level=None):
    """A presenter's profile; for an Academy level above 1, with that level's look (presenter.json "looks": starter, look, face_luma)."""
    d = ROOT / "presenters" / name
    p = json.loads((d / "presenter.json").read_text()); p["dir"] = d
    if p.get("status") != "ready":
        raise SystemExit(f"presenter '{name}' is not ready: {p.get('status')}. See presenters/{name}/presenter.json")
    lv = int(level if level is not None else (LEVEL or 1))
    if lv != 1:
        look = (p.get("looks") or {}).get(str(lv))
        if not look: raise SystemExit(f"presenter '{name}' has no look for level {lv} (looks: 1, {', '.join(sorted(p.get('looks') or {}))})")
        p.update(look)
    p["level"] = lv
    return p


class Lesson:
    def __init__(self, path):
        self.dir = pathlib.Path(path).resolve()
        self.cfg = json.loads((self.dir / ("lesson.json" if (self.dir / "lesson.json").exists() else "spec.json")).read_text())   # spec.json: MVAI's JSON lesson
        global LEVEL
        LEVEL = self.cfg.get("level")   # MVAI: one lesson per process; every presenter() call after this uses its level's looks
        self.work, self.film, self.assets = self.dir / "work", self.dir / "film", self.dir / "film/assets"
        for d in ("work/vo", "work/chunks", "work/takes", "work/pres", "film/compositions", "film/assets", "out"):
            (self.dir / d).mkdir(parents=True, exist_ok=True)
        self.paras = [({"text": p} if isinstance(p, str) else p) for p in self.cfg["paragraphs"]]
        last = self.cfg.get("presenter", "verity")   # a paragraph that names nobody is spoken by the last speaker (the owner, 2026-11-16)
        for p in self.paras: last = p.setdefault("presenter", last)
        self._T = None

    @property
    def T(self):
        if self._T is None: self._T = json.loads((self.work / "timing.json").read_text())
        return self._T

    @property
    def PS(self): return self.T["pstart"] + [self.T["duration"]]

    @property
    def DUR(self): return round(self.T["duration"] + self.cfg.get("end_hold", 1.6), 2)

    def cue(self, p, word, nth=0, lead=0.0):
        """Time (s) of the nth word starting with `word` in paragraph p (1-based), as the voice says it."""
        hits = [w["s"] for w in self.T["words"] if w["p"] == p and (_n(w["w"]).startswith(_n(word)) or _n(w.get("a", "-")).startswith(_n(word)))]   # "a": the script's spelling (MVAI)
        if len(hits) <= nth:
            said = " ".join(w["w"] for w in self.T["words"] if w["p"] == p)
            raise SystemExit(f"cue({p}, {word!r}, {nth}): not heard in paragraph {p}. The timing transcript heard: {said}")
        return round(hits[nth] - lead, 3)

    def segments(self):
        """Stretches (start, end) where the presenter is on screen. plan.py may define segments(cue, PS, T); default: always."""
        f = self.dir / "plan.py"
        if not f.exists() and "presenter_on" in self.cfg:
            from academy import spec as S; return S.build_plan(self.cfg, self.cue, self.PS, self.T)
        if not f.exists(): return [(0.0, self.T["duration"])]
        spec = importlib.util.spec_from_file_location("plan", f); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
        return m.segments(self.cue, self.PS, self.T)

    def visible(self):
        segs = self.segments()
        return [c for c in self.T["chunks"] if any(a < c["end"] and b > c["start"] for a, b in segs)]

    def presenter_of(self, chunk): return self.paras[chunk["p"] - 1]["presenter"]
