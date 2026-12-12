"""A presenter lesson written as JSON (MVAI's academy-presenter spec): the equivalent of lesson.json + plan.py + scenes.py.

Agents and the API write this; MVAI never runs Python from a caller. Each scene type below emits the same markup and the same GSAP motion
as the reference lesson's scenes.py does for that component (lessons/already-moving), through the same kit helpers (sc, head, IN, strip,
media, cap, dia, bars, J), so the look and the motion are the glass system's own. The reference lesson rebuilt from its JSON form
(presenter/lessons/already-moving/spec.json) is compared with the approved graphics in presenter/tests/run.py.

Spec (the parts lesson.json had keep their names):
  title, badge, gap, end_hold, presenter, paragraphs[ "text" | {presenter, text} ], validate_edges
  presenter_on   "always" (default) or [[from, to], ...]: where the presenter is on screen (plan.py)
  scenes         [{type, id, from, to, ...}]
Times: a number of seconds, or a string of terms joined by + and -:
  "P3" the start of paragraph 3 (P4 is where paragraph 3 ends), "END" the end of the narration, "DUR" the end of the film,
  "5:handful" when paragraph 5 says the word starting "handful" ("5:every#2" the second time), or a number: "5:handful-0.35".
Text fields are plain text (escaped); in a title, *word* takes the accent colour.
"""
import html, math, re

TERM = re.compile(r"\s*([+-])?\s*(P\d+|END|DUR|\d+:[^+\-#\s]+(?:#\d+)?|\d+(?:\.\d+)?)")
FORMATS = {   # count-up number formats (the JS the reference used)
    "int": 'v=>String(Math.round(v))', "plus": 'v=>Math.round(v)+"+"', "thousands_plus": 'v=>Math.round(v).toLocaleString("en-CA")+"+"',
    "approx": 'v=>"≈ "+Math.round(v)', "approx_dollars": 'v=>"≈ $"+Math.round(v)', "signed_seconds": 'v=>"+"+v.toFixed(2)+" s"',
    "thousands": 'v=>Math.round(v).toLocaleString("en-CA")', "percent": 'v=>Math.round(v)+"%"', "times": 'v=>Math.round(v)+"x"', "dollars": 'v=>"$"+Math.round(v)', "one_decimal": 'v=>v.toFixed(1)'}
COLORS = {"teal": "var(--teal)", "gold": "var(--gold)", "blue": "var(--blue)", "rose": "var(--rose)", "slate": "#5b6676"}


class SpecError(ValueError):
    pass


def esc(s): return html.escape(str(s), quote=False)


def jsn(x):   # a number as the reference wrote it in JS (.82, not 0.82)
    v = str(x)
    return v[1:] if v.startswith("0.") else v


def title_html(s):   # *word* -> <b>word</b> (the accent), everything else escaped
    return re.sub(r"\*([^*]+)\*", r"<b>\1</b>", esc(s))


def attr(s): return html.escape(str(s), quote=True)


def asset(name):
    if not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9._-]{0,80}", str(name or "")): raise SpecError(f"asset name {name!r}: use the file name of an uploaded asset")
    return name


def check_id(s):
    if not re.fullmatch(r"[a-z][a-z0-9-]{0,24}", str(s or "")): raise SpecError(f"scene id {s!r}: lower-case letters, digits and hyphens, starting with a letter")
    return s


class Times:
    def __init__(self, cue, PS, T, DUR): self.cue, self.PS, self.T, self.DUR = cue, PS, T, DUR

    def term(self, t):
        if t.startswith("P"):
            k = int(t[1:])
            if not 1 <= k <= len(self.PS): raise SpecError(f"time {t}: there are {len(self.PS) - 1} paragraphs (P1 .. P{len(self.PS)})")
            return self.PS[k - 1]
        if t == "END": return self.T["duration"]
        if t == "DUR": return self.DUR
        if ":" in t:
            p, w = t.split(":", 1); nth = 0
            if "#" in w: w, n = w.split("#"); nth = int(n) - 1
            return self.cue(int(p), w, nth)
        return float(t) if "." in t else int(t)

    def __call__(self, x, what="time"):
        """Left to right, as Python evaluates the reference's expressions (so the same floats come out)."""
        if isinstance(x, (int, float)) and not isinstance(x, bool): return x
        if not isinstance(x, str) or not x.strip(): raise SpecError(f"{what}: a number of seconds or a time like \"P3\", \"5:handful-0.35\"")
        pos, v = 0, None
        while pos < len(x):
            m = TERM.match(x, pos)
            if not m or m.end() == pos: raise SpecError(f"{what} {x!r}: cannot read it from {x[pos:]!r}")
            sign, t = m.group(1), m.group(2); val = self.term(t); pos = m.end()
            if v is None:
                if sign == "-": raise SpecError(f"{what} {x!r}: starts with a minus")
                v = val
            else:
                if not sign: raise SpecError(f"{what} {x!r}: join terms with + or -")
                v = v + val if sign == "+" else v - val
        return v


def build_plan(spec, cue, PS, T):
    on = spec.get("presenter_on", "always")
    if on in (None, "always"): return [(0.0, T["duration"])]
    t = Times(cue, PS, T, None)
    return [(t(a, "presenter_on"), t(b, "presenter_on")) for a, b in on]


def apply(spec, ns):
    """Run the spec's scenes with the kit helpers in ns (what scenes.py gets)."""
    t = Times(ns["cue"], ns["PS"], ns["T"], ns["DUR"]); seen = set()
    for i, s in enumerate(spec.get("scenes") or []):
        kind = s.get("type"); fn = SCENES.get(kind)
        if not fn: raise SpecError(f"scene {i + 1}: unknown type {kind!r}; types: {', '.join(sorted(SCENES))}")
        sid = check_id(s.get("id"))
        if sid in seen: raise SpecError(f"scene id {sid!r} is used twice")
        seen.add(sid)
        try:
            fn(s, ns, t)
            if s.get("hold"): ns["J"][:] = ["" if j.startswith(f'OUT("#{sid}i",') else j for j in ns["J"]]   # stays up to the end (the last scene of a part)
        except SpecError as e: raise SpecError(f"scene {sid} ({kind}): {e}")
        except KeyError as e: raise SpecError(f"scene {sid} ({kind}): missing field {e}")
    for j in spec.get("blank_motion", []): ns["J"][j] = ""   # the reference blanks its last OUT (the end card stays up): {"blank_motion": [-2]}


# ---------- blocks inside a panel scene: each returns (html, motion), motion run after the scene is placed ----------
def _in(ns, sel, at, dur=None): ns["IN"](sel, at, "{duration:%s}" % dur if dur is not None else "")


def _dur(b, d=None):
    v = b.get("duration", d)
    return None if v is None else (f"{v}".lstrip("0") if isinstance(v, float) and v < 1 else str(v))


def b_text_card(b, sid, ns, t, k):
    cid = f"{sid}-{b.get('key', 'c' + str(k))}"
    h = (f'<div class="card glass" id="{cid}" style="top:{int(b["top"])}px;height:{int(b["height"])}px">'
         + (f'<div class="big">{esc(b["big"])}</div>' if b.get("big") else "") + (f'<div class="small">{esc(b["small"])}</div>' if b.get("small") else "") + '</div>')
    return h, [lambda: _in(ns, f"#{cid}", t(b["cue"]), _dur(b))]


def b_quote_card(b, sid, ns, t, k):
    cid = f"{sid}-{b.get('key', 'l')}"
    return (f'<div class="card glass lyr" id="{cid}" style="top:{int(b["top"])}px;height:{int(b["height"])}px"><div class="small">{esc(b["text"])}</div></div>',
            [lambda: _in(ns, f"#{cid}", t(b["cue"]), _dur(b))])


def b_request_card(b, sid, ns, t, k):
    cid = f"{sid}-{b.get('key', 'p')}"
    return (f'<div class="card glass prompt" id="{cid}" style="top:{int(b["top"])}px;height:{int(b["height"])}px"><span class="mono">{esc(b.get("label", "Request"))}</span><div class="small">{esc(b["text"])}</div></div>',
            [lambda: _in(ns, f"#{cid}", t(b["cue"]), _dur(b))])


def b_reveal_card(b, sid, ns, t, k):   # words appear one by one
    cid = f"{sid}-{b.get('key', 'd')}"; wid = f"{sid}-{b.get('words_key', 'w')}"
    h = (f'<div class="card glass" id="{cid}" style="top:{int(b["top"])}px;height:{int(b["height"])}px"><div class="small wr" id="{wid}">'
         + " ".join(f"<span>{esc(w)}</span>" for w in str(b["text"]).split()) + '</div></div>')
    return h, [lambda: _in(ns, f"#{cid}", t(b["cue"]), _dur(b)), lambda: ns["J"].append(f'words("#{wid} span",{t(b["words_cue"])},{b.get("step", 0.22)});'.replace(",0.22)", ",.22)"))]


def b_count_card(b, sid, ns, t, k):   # a big number counting up, its label, an optional bar filling under it
    cid, nid, bid = f"{sid}-{b.get('key', 'c')}", f"{sid}-{b.get('number_key', 'n')}", f"{sid}-{b.get('bar_key', 'b')}"
    h = (f'<div class="card glass" id="{cid}" style="top:{int(b["top"])}px;height:{int(b["height"])}px"><div class="huge" id="{nid}">0</div><div class="small">{esc(b["label"])}</div>'
         + (f'<div class="bar neu"><i id="{bid}"></i></div>' if b.get("bar", True) else "") + '</div>')
    def motion():
        tc = t(b["count_cue"]); _in(ns, f"#{cid}", t(b["cue"]))
        ns["J"].append(f'count("#{nid}",{b["to"]},{tc},{FORMATS[b.get("format", "int")]});' + (f'tl.fromTo("#{bid}",{{scaleX:0}},{{scaleX:1,duration:1.6,ease:"power3.out"}},{tc});' if b.get("bar", True) else ""))
    return h, [motion]


def b_tiles(b, sid, ns, t, k):   # duo / trio / row4: label + value, optional image (tall)
    lay = b.get("layout", "duo"); items = b["items"]; pre = b.get("key", "t")
    if lay not in ("duo", "trio", "row4"): raise SpecError("tiles layout: duo, trio or row4")
    cls = "tile glass" + (" tall" if any(i.get("image") for i in items) else "") + (" sq" if b.get("square") else "")
    cells = []
    for i, it in enumerate(items):
        tid = f"{sid}-{it.get('key', pre + str(i + 1))}"
        img = f'<img src="assets/{asset(it["image"])}" alt="">' if it.get("image") else ""
        cells.append(f'<div class="{cls}" id="{tid}">{img}<div class="k">{esc(it["k"])}</div><div class="v">{esc(it["v"])}</div></div>')
    h = f'<div class="{lay}" style="top:{int(b["top"])}px">' + "".join(cells) + '</div>'
    return h, [(lambda i=i, it=it: _in(ns, f"#{sid}-{it.get('key', pre + str(i + 1))}", t(it["cue"]), _dur(it))) for i, it in enumerate(items)]


def b_pills(b, sid, ns, t, k):
    pre = b.get("key", "n"); items = b["items"]
    pid = lambda i, it: f"{sid}-{it.get('key', pre + str(i))}"
    h = f'<div class="pills" style="top:{int(b["top"])}px">' + "".join(f'<span class="pill glass{" dark" if it.get("dark") else ""}" id="{pid(i, it)}">{esc(it["text"])}</span>' for i, it in enumerate(items)) + '</div>'
    return h, [(lambda i=i, it=it: _in(ns, f"#{pid(i, it)}", t(it["cue"]), _dur(it, b.get("duration")))) for i, it in enumerate(items)]


def b_flow(b, sid, ns, t, k):   # pills joined by arrows, left to right; each pill and arrow on its own cue
    items, out, mv = b["items"], [], []
    for i, it in enumerate(items):
        fid = f"{sid}-f{i + 1}"; out.append(f'<span class="pill glass{" dark" if it.get("dark") else ""}" id="{fid}">{esc(it["text"])}</span>')
        mv.append((t(it["cue"]), f"#{fid}", _dur(it, 0.4)))
        if i < len(items) - 1:
            aid = f"{sid}-a{i + 1}"; out.append(f'<em id="{aid}">→</em>'); mv.append((t(it["arrow_cue"]), f"#{aid}", _dur({"duration": it.get("arrow_duration", 0.3)})))
    h = f'<div class="flow" style="top:{int(b["top"])}px">' + "".join(out) + '</div>'
    return h, [(lambda a=a, s=s, d=d: _in(ns, s, a, d)) for a, s, d in mv]


def b_steps(b, sid, ns, t, k):   # numbered rows in a column, the last one dark
    items = b["items"]; lid = lambda i: f"{sid}-{i}"
    h = f'<div class="flow col" style="top:{int(b["top"])}px">' + "".join(
        f'<span class="pill glass wide{" dark" if it.get("dark", i == len(items) - 1) else ""}" id="{lid(i)}">{i + 1} · {esc(it["text"])}</span>' for i, it in enumerate(items)) + '</div>'
    return h, [(lambda i=i, it=it: _in(ns, f"#{lid(i)}", t(it["cue"]), _dur(it, 0.4))) for i, it in enumerate(items)]


def b_photo_grid(b, sid, ns, t, k):   # four tall photos
    imgs = b["images"]; h = f'<div class="quad" style="top:{int(b["top"])}px">' + "".join(f'<div class="ph glass" id="{sid}-i{i}"><img src="assets/{asset(n)}" alt=""></div>' for i, n in enumerate(imgs)) + '</div>'
    return h, [(lambda i=i: _in(ns, f"#{sid}-i{i}", t(b["cue"]) + i * b.get("step", 0.25))) for i in range(len(imgs))]


def b_track_tiles(b, sid, ns, t, k):   # three audio takes: name, length, a waveform; rings mark the ones kept
    items = b["items"]
    h = '<div class="trio" style="top:%dpx">' % int(b["top"]) + "".join(
        f'<div class="tile glass trk" id="{sid}-t{i}"><div class="k">{esc(it["name"])}</div><div class="v">{esc(it["value"])}</div><div class="wave">{ns["bars"](16, COLORS.get(it.get("color", "teal"), "var(--teal)"), i)}</div><b class="ring"></b></div>' for i, it in enumerate(items)) + '</div>'
    def motion():
        for i in range(len(items)): _in(ns, f"#{sid}-t{i}", t(b["cue"]) + i * 0.2)
        rings = "".join(f'tl.fromTo("#{sid}-t{r["index"]} .ring",{{opacity:0}},{{opacity:1,duration:.2}},{t(r["cue"])});' for r in b.get("rings", []))
        ns["J"].append(f'wave("#{sid} .wave i",{t(b["cue"]) + 0.4},{b.get("waves", 9)});' + rings)
    return h, [motion]


def b_window(b, sid, ns, t, k):   # an app window with a clip playing inside it
    wid = f"{sid}-w"
    h = f'<div class="win glass" id="{wid}" style="top:{int(b["top"])}px;height:{int(b["height"])}px"><div class="dots"><i></i><i></i><i></i></div></div>'
    return h, [lambda: _in(ns, f"#{wid}", t(b["cue"]))]


def b_key_row(b, sid, ns, t, k):   # a secret shown as dots, with what it is
    cid = f"{sid}-k"
    h = (f'<div class="card glass key" id="{cid}" style="top:{int(b["top"])}px;height:{int(b["height"])}px"><span class="mono">{esc(b.get("label", "API key"))}</span><span class="dotsrow" id="{sid}-d">'
         + "".join("<i></i>" for _ in range(int(b.get("dots", 12)))) + f'</span><span class="small" id="{sid}-t">{esc(b["text"])}</span></div>')
    def motion():
        tc = t(b["cue"]); _in(ns, f"#{cid}", tc)
        ns["J"].append(f'document.querySelectorAll("#{sid}-d i").forEach((d,i)=>tl.fromTo(d,{{scale:0}},{{scale:1,duration:.12,ease:"power2.out"}},{t(b["dots_cue"])}+i*.07));tl.fromTo("#{sid}-t",{{opacity:0}},{{opacity:1,duration:.3}},{t(b["text_cue"])});')
    return h, [motion]


def b_terminal(b, sid, ns, t, k):   # a terminal listing files as they are added
    cid = f"{sid}-t"; files = b["files"]
    h = (f'<div class="card glass term" id="{cid}" style="top:{int(b["top"])}px;height:{int(b["height"])}px"><div class="tbar"><i></i><i></i><i></i><span class="mono">{esc(b["title"])}</span></div>'
         + "".join(f'<div class="file" id="{sid}-f{i}"><b>+</b>{esc(f["text"])}</div>' for i, f in enumerate(files)) + '</div>')
    def motion():
        _in(ns, f"#{cid}", t(b["cue"]))
        for i, f in enumerate(files): ns["J"].append(f'tl.fromTo("#{sid}-f{i}",{{opacity:0,x:-40}},{{opacity:1,x:0,duration:.35,ease:"expo.out"}},{t(f["cue"])});')
    return h, [motion]


def b_drift(b, sid, ns, t, k):   # words and lips: one long bar drifting apart, then short segments that stay together
    a, s, n = b["long"], b["short"], b["count"]
    h = (f'<div class="card glass drift" id="{sid}-a" style="top:{int(a["top"])}px;height:{int(a["height"])}px"><span class="mono">{esc(a["label"])}</span>'
         f'<div class="dr"><span>{esc(b.get("words", "Words"))}</span><div class="trk2"><i class="w1"></i></div></div><div class="dr"><span>{esc(b.get("lips", "Lips"))}</span><div class="trk2"><i class="l1" id="{sid}-l"></i></div></div><b class="gap" id="{sid}-g">{esc(a["gap_label"])}</b></div>'
         f'<div class="card glass drift" id="{sid}-b" style="top:{int(s["top"])}px;height:{int(s["height"])}px"><span class="mono">{esc(s["label"])}</span>'
         f'<div class="dr"><span>{esc(b.get("words", "Words"))}</span><div class="trk2 seg">' + "<i></i>" * int(s.get("segments", 7)) + f'</div></div><div class="dr"><span>{esc(b.get("lips", "Lips"))}</span><div class="trk2 seg lp">' + "<i></i>" * int(s.get("segments", 7)) + '</div></div></div>'
         f'<div class="tile glass" id="{sid}-n" style="position:absolute;top:{int(n["top"])}px;width:900px;padding:18px 28px"><div class="v"><span id="{sid}-c">0</span> {esc(n["text"])}</div></div>')
    def motion():
        tl1 = t(a["cue"]); _in(ns, f"#{sid}-a", tl1 - 0.3)
        ns["J"].append(f'tl.fromTo("#{sid}-l",{{x:0}},{{x:120,duration:3.2,ease:"power1.in"}},{tl1 + 0.4});tl.fromTo("#{sid}-g",{{opacity:0}},{{opacity:1,duration:.3}},{t(a["gap_cue"])});')
        ts1 = t(s["cue"]); _in(ns, f"#{sid}-b", ts1 - 0.3)
        ns["J"].append(f'document.querySelectorAll("#{sid}-b .seg i").forEach((d,i)=>tl.fromTo(d,{{scaleX:0}},{{scaleX:1,duration:.2,ease:"power2.out"}},{ts1}+(i%{int(s.get("segments", 7))})*.12));')
        tn = t(n["cue"]); _in(ns, f"#{sid}-n", tn - 0.4); ns["J"].append(f'count("#{sid}-c",{n["to"]},{tn - 0.1},{FORMATS[n.get("format", "int")]});')
    return h, [motion]


def b_stats(b, sid, ns, t, k):   # stat tiles counting up; from the fourth on they are wider
    items = b["items"]
    h = f'<div class="stats" style="top:{int(b["top"])}px">' + "".join(
        f'<div class="tile glass stat{" wide2" if i >= b.get("wide_from", 3) else ""}" id="{sid}-{i + 1}"><div class="n" id="{sid}-{i + 1}n">0</div><div class="k">{esc(it["label"])}</div></div>' for i, it in enumerate(items)) + '</div>'
    def motion():
        for i, it in enumerate(items):
            tc = t(it["cue"]); _in(ns, f"#{sid}-{i + 1}", tc - 0.3); ns["J"].append(f'count("#{sid}-{i + 1}n",{it["to"]},{round(tc - 0.05, 3)},{FORMATS[it.get("format", "int")]});')
    return h, [motion]


def b_sheet(b, sid, ns, t, k):   # a contact sheet that scrolls slowly
    h = f'<div class="card glass sheet" id="{sid}-s" style="top:{int(b["top"])}px;height:{int(b["height"])}px" data-layout-ignore><img src="assets/{asset(b["image"])}" id="{sid}-si" alt=""></div>'
    def motion():
        tc = t(b["cue"]); _in(ns, f"#{sid}-s", tc); ns["J"].append(f'tl.fromTo("#{sid}-si",{{y:0}},{{y:{b.get("scroll", -110)},duration:{b.get("scroll_duration", 11)},ease:"none"}},{tc});')
    return h, [motion]


def b_tray(b, sid, ns, t, k):   # a row of images scrolling slowly (strip)
    return ns["strip"](f"{sid}-{b.get('key', 's')}", [asset(i) for i in b["images"]], int(b["top"]), t(b["cue"]), b["duration"]), []


def b_end_card(b, sid, ns, t, k):
    cid = f"{sid}-c"
    h = (f'<div class="card glass endc" id="{cid}" style="top:{int(b.get("top", 250))}px;height:{int(b.get("height", 400))}px"><div class="mono">{esc(b.get("label", "Alberta AI Academy"))}</div>'
         f'<div class="huge" style="font-size:96px;margin-top:18px">{esc(b["title"])}</div>' + (f'<div class="small" style="margin-top:20px">{esc(b["small"])}</div>' if b.get("small") else "") + '</div>')
    return h, [lambda: _in(ns, f"#{cid}", t(b["cue"]))]


BLOCKS = {"text-card": b_text_card, "quote-card": b_quote_card, "request-card": b_request_card, "reveal-card": b_reveal_card, "count-card": b_count_card,
          "tiles": b_tiles, "pills": b_pills, "flow": b_flow, "steps": b_steps, "photo-grid": b_photo_grid, "track-tiles": b_track_tiles, "window": b_window,
          "key-row": b_key_row, "terminal": b_terminal, "drift": b_drift, "stats": b_stats, "sheet": b_sheet, "tray": b_tray, "end-card": b_end_card}
CONSTRUCT_TIME = {"tray"}   # blocks whose motion is placed while the scene's markup is made (the reference's strip())


def s_panel(s, ns, t):
    """A glass panel beside the presenter: optional chip and headline, then blocks top to bottom."""
    sid = s["id"]; parts, motions = [], []
    if s.get("title"): parts.append(ns["head"](sid, esc(s.get("chip", "")), title_html(s["title"]), t(s.get("at", s["from"]))))
    for k, b in enumerate(s.get("blocks") or []):
        fn = BLOCKS.get(b.get("type"))
        if not fn: raise SpecError(f"unknown block {b.get('type')!r}; blocks: {', '.join(sorted(BLOCKS))}")
        h, mv = fn(b, sid, ns, t, k); parts.append(h); motions += mv
    media = s.get("media")   # a clip inside a window block (the reference's Higgsfield window)
    if media: ns["media"](asset(media["video"]), t(media["from"]), t(media["to"]), style=media.get("style", "left:960px;top:392px;width:860px;height:430px;border-radius:22px"), z=45)
    ns["sc"](sid, t(s["from"]), t(s["to"]), "".join(parts))
    for m in motions: m()


# ---------- full-frame scenes (the presenter is hidden by a cover plate wherever presenter_on leaves a gap) ----------
def overlay(o, sid, ns, t, i):
    """An element placed on a full-frame clip: a tile, a pill, a meter, a row of tiles, a before/after pair."""
    k = o.get("type"); oid = f"{sid}-{o.get('key', 'o' + str(i))}"
    pos = ";".join(f"{p}:{int(o[p])}px" for p in ("left", "top", "bottom", "width") if p in o)
    if k == "tile":
        return (f'<div class="tile glass ffl" id="{oid}" style="{pos}"><div class="k">{esc(o["k"])}</div><div class="v">{esc(o["v"])}</div></div>', [lambda: _in(ns, f"#{oid}", t(o["cue"]), _dur(o))])
    if k == "pill":
        return (f'<span class="pill glass{" dark" if o.get("dark") else ""} ffl" id="{oid}" style="{pos}">{esc(o["text"])}</span>', [lambda: _in(ns, f"#{oid}", t(o["cue"]), _dur(o))])
    if k == "row":
        cells = "".join(f'<div class="tile glass" id="{sid}-{it.get("key", "t" + str(j))}"><div class="k">{esc(it["k"])}</div><div class="v">{esc(it["v"])}</div></div>' for j, it in enumerate(o["items"]))
        return (f'<div class="row4 ffl" style="{pos}">{cells}</div>', [(lambda j=j, it=it: _in(ns, f"#{sid}-{it.get('key', 't' + str(j))}", t(it["cue"]), _dur(it))) for j, it in enumerate(o["items"])])
    if k == "meter":
        n = o.get("n", 1); col = o.get("color", "rose"); vc = {"rose": "#c93a5b", "teal": "#0c8f89"}.get(col, "#0c8f89")
        vid = f' id="{sid}-v{n}"' if o.get("count_to") is not None else ""
        h = (f'<div class="meter glass ffl" id="{sid}-m{n}" style="{pos}"><span class="l">{esc(o["label"])}</span><div class="trk neu"><i id="{sid}-f{n}" style="background:var(--{col})"></i></div>'
             f'<span class="v"{vid} style="color:{vc}">{esc(o["value"])}</span></div>')
        def motion():
            tc = t(o["cue"]); _in(ns, f"#{sid}-m{n}", tc - 0.2)
            fill = f'tl.fromTo("#{sid}-f{n}",{{scaleX:0}},{{scaleX:{jsn(o["fill"])},duration:{o.get("fill_duration", 1)},ease:"power3.out"}},{tc + 0.3});' if o.get("fill_duration", 1) == 1 else f'tl.fromTo("#{sid}-f{n}",{{scaleX:0}},{{scaleX:{jsn(o["fill"])},duration:{jsn(o["fill_duration"])}}},{tc + 0.3});'
            cnt = f'count("#{sid}-v{n}",{o["count_to"]},{tc + 0.3},{FORMATS[o.get("format", "signed_seconds")]});' if o.get("count_to") is not None else ""
            return fill, cnt
        return h, [motion]
    raise SpecError(f"overlay type {k!r}: tile, pill, row or meter")


def s_clip(s, ns, t):
    """A full-frame clip with a caption chip, and optional overlays (tiles, pills, meters, before/after)."""
    sid = s["id"]; a, b = t(s["from"]), t(s["to"])
    if s.get("video"): ns["media"](asset(s["video"]), a, b)
    parts, motions = [], []
    for i, o in enumerate(s.get("overlays") or []): h, mv = overlay(o, sid, ns, t, i); parts.append(h); motions += mv
    if s.get("before_after"):
        ba = s["before_after"]; parts.append(f'<span class="pill glass ffl" style="left:40px;top:815px" id="{sid}-b">{esc(ba.get("before", "Before"))}</span><span class="pill glass dark ffl" style="left:980px;top:815px" id="{sid}-a">{esc(ba.get("after", "After"))}</span>')
    ns["cap"](sid, a, b, esc(s["caption"]), "".join(parts))
    if s.get("before_after"): _in(ns, f"#{sid}-b", a + 0.25, ".35"); _in(ns, f"#{sid}-a", a + 0.45, ".35")
    pend = []
    for m in motions:
        r = m()
        if r: pend.append(r)
    if pend:   # meters: the reference puts every fill and count on one line after the meters' entrances
        ns["J"].append("".join(f + c for f, c in pend))
    for o in s.get("after") or []: _in(ns, f"#{sid}-{o['key']}", t(o["cue"]), _dur(o))


def s_shot(s, ns, t):
    """A full-frame still that pushes in slowly, a caption chip, and a banner line."""
    sid = s["id"]; a, b = t(s["from"]), t(s["to"]); bn = s.get("banner")
    h = (f'<div class="shot" id="{sid}-w" data-layout-ignore><img src="assets/{asset(s["image"])}" id="{sid}-img" alt=""></div><span class="chip glass cap" id="{sid}-c"><i></i>{esc(s["caption"])}</span>'
         + (f'<div class="banner glass" id="{sid}-b"><span>{esc(bn["text"])}</span> <b>{esc(bn["accent"])}</b></div>' if bn else ""))
    ns["sc"](sid, a, b, h, "full")
    z = s.get("zoom", {"scale": 1.12, "x": -60, "y": -30})
    ns["J"].append(f'tl.fromTo("#{sid}-w",{{opacity:0}},{{opacity:1,duration:.25}},{round(a, 3)});tl.fromTo("#{sid}-img",{{scale:1.0,x:0,y:0}},{{scale:{z["scale"]},x:{z["x"]},y:{z["y"]},duration:{round(b - a, 2)},ease:"power1.inOut"}},{round(a, 3)});')
    _in(ns, f"#{sid}-c", a + 0.3, ".4")
    if bn: _in(ns, f"#{sid}-b", t(bn["cue"]))


def s_stages(s, ns, t):
    """Diagram: numbered stages along a line that draws itself; each stage lights up when it is named."""
    sid = s["id"]; st = s["stages"]
    inner = ('<svg class="dsvg" viewBox="0 0 1920 1080" data-layout-ignore><path id="%s-line" pathLength="100" stroke-dasharray="100 120" d="M150 560 L1770 560" fill="none" stroke="#0c8f89" stroke-width="6" stroke-linecap="round"/></svg>' % sid
             + "".join(f'<div class="stage glass" id="{sid}-n{i}" style="left:{96 + i * 350}px;top:400px"><span class="num neu-out">{i + 1}</span><div class="v">{esc(x["title"])}</div><div class="k">{esc(x["label"])}</div><i class="glow"></i></div>' for i, x in enumerate(st)))
    ns["dia"](sid, t(s["from"]), t(s["to"]), esc(s["chip"]), title_html(s["title"]), inner, t=t(s["at"]) if s.get("at") is not None else None)
    first, last = t(st[0]["cue"]), t(st[-1]["cue"]); line = t(s.get("line_cue", st[0]["cue"]))
    ns["J"].append(f'draw("#{sid}-line",{line},{round(last - line + 0.4, 2)});')
    for i, x in enumerate(st): c = t(x["cue"]); _in(ns, f"#{sid}-n{i}", c - 0.1); ns["J"].append(f'glowN("#{sid}-n{i}",{c + 0.25});')


def s_fanout(s, ns, t):
    """Diagram: a few reference photos on the left, lines fanning out to the frames made from them."""
    sid = s["id"]; refs, frames = s["refs"], s["frames"]
    lines = "".join(f'<path id="{sid}-l{i}" pathLength="100" stroke-dasharray="100 120" d="M470 {360 + (i % 3) * 240} C 620 {360 + (i % 3) * 240}, 640 {445 + (i // 4) * 260}, {790 + (i % 4) * 270} {445 + (i // 4) * 260}" fill="none" stroke="#0c8f89" stroke-width="3" opacity=".7"/>' for i in range(len(frames)))
    inner = (f'<svg class="dsvg" viewBox="0 0 1920 1080" data-layout-ignore>{lines}</svg>'
             + "".join(f'<div class="ph glass refp" id="{sid}-p{i}" style="left:250px;top:{250 + i * 240}px"><img src="assets/{asset(n)}" alt=""><b class="ring"></b></div>' for i, n in enumerate(refs))
             + "".join(f'<div class="ph glass frm" id="{sid}-f{i}" style="left:{790 + (i % 4) * 270}px;top:{370 + (i // 4) * 260}px"><img src="assets/{asset(f)}" alt=""></div>' for i, f in enumerate(frames))
             + f'<span class="pill glass dark ffl" id="{sid}-k" style="left:790px;top:910px">{esc(s["pill"])}</span><span class="mono ffl" id="{sid}-m" style="left:250px;top:990px">{esc(s["label"])}</span>')
    ns["dia"](sid, t(s["from"]), t(s["to"]), esc(s["chip"]), title_html(s["title"]), inner)
    for i in range(len(refs)):
        _in(ns, f"#{sid}-p{i}", t(s["refs_cue"]) + i * 0.2); ns["J"].append(f'tl.fromTo("#{sid}-p{i} .ring",{{opacity:0}},{{opacity:1,duration:.2}},{t(s["rings_cue"]) + i * 0.12});')
    _in(ns, f"#{sid}-m", t(s["rings_cue"]), ".3")
    for i in range(len(frames)):
        ns["J"].append(f'draw("#{sid}-l{i}",{t(s["frames_cue"]) + i * 0.12},.6);'); _in(ns, f"#{sid}-f{i}", t(s["frames_cue"]) + 0.35 + i * 0.12, ".4")
    _in(ns, f"#{sid}-k", t(s["pill_cue"]), ".4")


def s_lanes(s, ns, t):
    """Diagram: a song splits into lanes (voice, instruments), sung words drop in, a beat grid draws, a tempo counts up, frames land on the cuts."""
    sid = s["id"]; X0, XW = s.get("x0", 180), s.get("width", 1560); words = s["words"]; frames = s["frames"]
    beatl = "".join(f'<i class="beat{" cutl" if k % 4 == 0 else ""}" id="{sid}-b{k}" style="left:{X0 + k * XW / 16:.0f}px"></i>' for k in range(17))
    lane = lambda key, label, color, seed: f'<div class="lane2 glass" id="{sid}-{key}" style="top:250px"><span class="mono">{esc(label)}</span><div class="wv">{ns["bars"](120, color, seed)}</div></div>'
    L = s["lanes"]
    inner = (f'<div class="lanes" style="left:{X0}px;width:{XW}px">' + lane("mix", L[0], "#5b6676", 1) + lane("vox", L[1], "var(--teal)", 2) + lane("ins", L[2], "var(--gold)", 3) + '</div>'
             + "".join(f'<span class="wchip ffl" id="{sid}-w{i}" style="left:{X0 + 250 + i * 160}px;top:386px">{esc(w)}</span>' for i, w in enumerate(words))
             + f'<div class="beats2" data-layout-ignore>{beatl}</div>'
             f'<div class="tile glass ffl" id="{sid}-bpm" style="left:1380px;top:96px;width:360px"><div class="k">{esc(s["tempo_label"])}</div><div class="v"><span id="{sid}-n">0</span> {esc(s["tempo_unit"])}</div></div>'
             + "".join(f'<div class="ph glass ffl cutf" id="{sid}-c{i}" style="left:{X0 + i * XW / 4 + 8:.0f}px;top:700px"><img src="assets/{asset(f)}" alt=""></div>' for i, f in enumerate(frames))
             + f'<span class="pill glass dark ffl" id="{sid}-k" style="left:180px;top:965px">{esc(s["pill"])}</span>')
    ns["dia"](sid, t(s["from"]), t(s["to"]), esc(s["chip"]), title_html(s["title"]), inner, t=t(s["at"]))
    _in(ns, f"#{sid}-mix", t(s["mix_cue"]))
    ts = t(s["split_cue"])
    ns["J"].append(f'tl.fromTo("#{sid}-vox",{{opacity:0,y:0}},{{opacity:1,y:0,duration:.3}},{ts});tl.fromTo("#{sid}-ins",{{opacity:0,y:0}},{{opacity:1,y:190,duration:.6,ease:"power3.out"}},{ts});tl.to("#{sid}-mix",{{opacity:0,duration:.3}},{ts});')
    for i in range(len(words)):
        ns["J"].append(f'tl.fromTo("#{sid}-w{i}",{{opacity:0,y:-16,scale:.8}},{{opacity:1,y:0,scale:1,duration:.25,ease:"power3.out"}},{t(s["words_cue"]) + i * 0.14});')
    tt = t(s["beats_cue"])
    for k in range(17): ns["J"].append(f'tl.fromTo("#{sid}-b{k}",{{scaleY:0}},{{scaleY:1,duration:.25,ease:"power2.out"}},{round(tt + k * 0.07, 3)});')
    _in(ns, f"#{sid}-bpm", tt); ns["J"].append(f'count("#{sid}-n",{s["tempo"]},{t(s["tempo_cue"])},{FORMATS["int"]});')
    tc = t(s["cut_cue"])
    ns["J"].append(f'tl.to("#{sid} .cutl",{{backgroundColor:"#f4a81d",scaleX:3,duration:.25}},{tc});')
    for i in range(len(frames)): _in(ns, f"#{sid}-c{i}", tc + 0.3 + i * 0.22, ".4")
    _in(ns, f"#{sid}-k", t(s["pill_cue"]), ".4")


def s_storyboard(s, ns, t):
    """Diagram: a contact sheet revealed by a wipe, with a row of pills."""
    sid = s["id"]; P = s["pills"]
    inner = (f'<div class="card glass sheetbig" id="{sid}-s" data-layout-ignore><img src="assets/{asset(s["image"])}" alt=""><div class="wipe" id="{sid}-w"></div></div>'
             f'<div class="row3 ffl" style="left:80px;top:850px">' + "".join(f'<span class="pill glass{" dark" if p.get("dark") else ""}" id="{sid}-p{i + 1}">{esc(p["text"])}</span>' for i, p in enumerate(P)) + '</div>')
    ns["dia"](sid, t(s["from"]), t(s["to"]), esc(s["chip"]), title_html(s["title"]), inner, t=t(s["at"]))
    _in(ns, f"#{sid}-s", t(s["sheet_cue"])); ns["J"].append(f'tl.fromTo("#{sid}-w",{{scaleX:1}},{{scaleX:0,duration:{s.get("wipe_duration", 5.5)},ease:"power1.inOut"}},{t(s["wipe_cue"])});')
    for i, p in enumerate(P): _in(ns, f"#{sid}-p{i + 1}", t(p["cue"]), ".4")


def s_loop(s, ns, t):
    """Diagram: a ring that draws itself through four steps, then a dot orbiting it; the idea in the middle."""
    sid = s["id"]; CX, CY, R = 960, 612, 310; nodes = s["steps"]
    angles = [-90, 0, 90, 180][:len(nodes)]
    inner = (f'<svg class="dsvg" viewBox="0 0 1920 1080" data-layout-ignore><circle id="{sid}-ring" cx="{CX}" cy="{CY}" r="{R}" pathLength="100" stroke-dasharray="100 120" fill="none" stroke="#0c8f89" stroke-width="7" stroke-linecap="round" transform="rotate(-90 {CX} {CY})"/></svg>'
             + "".join(f'<div class="lnode glass" id="{sid}-n{i}" style="left:{CX + R * math.cos(math.radians(a)) - 150:.0f}px;top:{CY + R * math.sin(math.radians(a)) - 56:.0f}px">{esc(n["text"])}<i class="glow"></i></div>' for i, (n, a) in enumerate(zip(nodes, angles)))
             + f'<div class="orb" id="{sid}-o" style="left:{CX}px;top:{CY}px" data-layout-ignore><i style="left:{-14}px;top:{-R - 14}px"></i></div>'
             f'<div class="lcore ffl" id="{sid}-c" style="left:{CX - 170}px;top:{CY - 70}px"><div class="mono">{esc(s["core_label"])}</div><div class="big">{esc(s["core"])}</div></div>')
    ns["dia"](sid, t(s["from"]), t(s["to"]), esc(s["chip"]), title_html(s["title"]), inner, t=t(s["at"]))
    f0, f1 = t(nodes[0]["cue"]), t(nodes[-1]["cue"])
    ns["J"].append(f'draw("#{sid}-ring",{f0 - 0.3},{round(f1 - f0 + 0.8, 2)});')
    for i, n in enumerate(nodes): c = t(n["cue"]); _in(ns, f"#{sid}-n{i}", c - 0.15, ".4"); ns["J"].append(f'glowN("#{sid}-n{i}",{c + 0.2});')
    te = t(s["orbit_cue"]); b = t(s["to"])
    ns["J"].append(f'tl.fromTo("#{sid}-o",{{opacity:0}},{{opacity:1,duration:.2}},{te});tl.fromTo("#{sid}-o",{{rotation:0}},{{rotation:720,duration:{round(b - te - 0.5, 2)},ease:"power1.inOut"}},{te});')
    _in(ns, f"#{sid}-c", te + 0.3)


def s_duet(s, ns, t):
    """Both presenters on screen (layout 2, inside a together stretch): a centred chip and headline at the top, a glass band across the bottom
    between them (a bold line and a smaller line), and optional pills in the band."""
    sid = s["id"]; parts = []
    if s.get("title"):
        parts.append(f'<div class="duet-h" style="position:absolute;left:620px;top:120px;width:680px;text-align:center">{ns["head"](sid, esc(s.get("chip", "")), title_html(s["title"]), t(s.get("at", s["from"])))}</div>')
    bd = s.get("band"); mv = []
    if bd:
        bid = f"{sid}-band"
        parts.append(f'<div class="card glass" id="{bid}" style="position:absolute;left:510px;top:{int(bd.get("top", 720))}px;width:900px;height:{int(bd.get("height", 150))}px;padding:30px 40px">'
                     + (f'<div class="big">{esc(bd["big"])}</div>' if bd.get("big") else "") + (f'<div class="small">{esc(bd["small"])}</div>' if bd.get("small") else "") + '</div>')
        mv.append(lambda: _in(ns, f"#{bid}", t(bd["cue"]), _dur(bd)))
    ns["sc"](sid, t(s["from"]), t(s["to"]), "".join(parts), "full")
    for m in mv: m()


SCENES = {"duet": s_duet, "panel": s_panel, "clip": s_clip, "shot": s_shot, "stages": s_stages, "fanout": s_fanout, "lanes": s_lanes, "storyboard": s_storyboard, "loop": s_loop}
