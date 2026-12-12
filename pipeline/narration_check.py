"""narration_check.py — writing checks for walkthrough / explainer / briefing / story specs.

Two rule sets, both measurable approximations (a person still reads the final script):
  * ASD-STE100 Simplified Technical English: descriptive sentences <= 25 words, instructions <= 20, active voice, no -ing
    sentence openers, no semicolons joining sentences, no em or en dashes, approved simple words (utilize -> use, ...).
  * Spoken narration (plain language for a listener who hears it once): complete sentences (no fragments), no softeners or
    hype words, no rhetorical questions, no parenthetical aside between a subject and its verb, "select" not "click",
    numbers in words, a "these/those <noun>" must repeat a noun the listener already heard, acronyms are spelled out once.

On-screen text (every string a scene shows: titles, bullets, steps, labels, chips, captions, notes, footer, CTA...) gets the
word-level rules only (dashes, approved words, hype) at warn level, since slides use short phrases by design.

    python3 narration_check.py spec.json [--strict]       prints findings; exit 1 on errors (with --strict, on warnings too)
    from narration_check import check_spec               -> [{level, rule, scene, field, path, text, fix, group, kind}]
"""
import json
import re
import sys

UNAPPROVED = {
    "utilize": "use", "utilise": "use", "approximately": "about", "additional": "more", "ensure": "make sure",
    "commence": "start", "facilitate": "help", "demonstrate": "show", "obtain": "get", "inform": "tell", "assist": "help",
    "sufficient": "enough", "numerous": "many", "prior to": "before", "subsequent": "next", "subsequently": "then",
    "in order to": "to", "terminate": "stop", "modify": "change", "indicate": "show", "perform": "do", "initiate": "start",
    "purchase": "buy", "via": "through", "regarding": "about", "leverage": "use", "robust": "strong", "seamless": "smooth",
    "seamlessly": "smoothly", "comprehensive": "complete", "a number of": "some", "at this point in time": "now",
    "due to the fact that": "because", "in the event that": "if", "whereas": "but", "thus": "so", "therefore": "so",
    "moreover": "also", "furthermore": "also", "carry out": "do", "point out": "show", "look into": "examine",
}
SOFTENERS = ["just", "simply", "really", "quietly", "honestly", "basically", "actually", "very", "truly"]
HYPE = ["game-changer", "game changer", "revolutionary", "revolutionize", "cutting-edge", "cutting edge", "world-class",
        "best-in-class", "next-generation", "supercharge", "unlock", "unleash", "empower", "magic", "magical", "effortless",
        "effortlessly", "powerful", "transformative", "synergy", "paradigm"]
# passive voice: be + past participle. "is done", "is ready", "is Unclassified" describe a state (be + adjective), so they are not
# flagged; a participle followed by "by <actor>" always is.
PASSIVE = re.compile(r"\b(is|are|was|were|be|been|being|am|isn't|aren't|wasn't|weren't)\s+(?:not\s+)?(\w+ly\s+)?([a-z]+)\b(\s+by\b)?", re.I)
IRREGULAR_PP = {"built", "made", "done", "given", "kept", "left", "held", "known", "shown", "taken", "written", "found", "sent", "set", "put",
                "run", "read", "seen", "paid", "told", "brought", "got", "gotten", "chosen", "drawn", "met", "sold", "bought", "taught",
                "caught", "thrown", "driven", "broken", "spoken", "stolen", "frozen", "hidden", "forgotten", "begun", "won", "lost", "cut",
                "hit", "shut", "spent", "lent", "meant", "heard", "said", "understood", "led", "fed", "struck", "worn", "torn", "sworn", "grown"}
# participles used as adjectives (a state, not an action): not flagged unless "by" follows
ADJECTIVAL_PP = {"done", "finished", "unclassified", "classified", "protected", "open", "opened", "closed", "required", "complete",
                 "completed", "based", "located", "supposed", "used", "tired", "excited", "pleased", "interested", "concerned",
                 "involved", "prepared", "married", "gone", "connected", "disconnected", "enabled", "disabled",
                 "selected", "highlighted", "unchecked", "expanded", "collapsed", "locked", "unlocked", "filled", "allowed",
                 "experienced", "qualified", "skilled", "detailed", "advanced", "limited", "focused", "dedicated", "related",
                 "designed", "intended", "expected", "scheduled", "due", "set", "left", "lost", "worried", "surprised", "satisfied",
                 "confused", "frustrated", "bored", "amazed", "relieved", "ashamed", "embarrassed", "scared", "armed", "aged",
                 "automated", "sorted", "registered", "subscribed", "attached", "included"}
NOT_PP = {"red", "bed", "shed", "need", "feed", "seed", "speed", "weed", "hundred", "sacred", "naked", "wicked", "rugged", "ragged",
          "wretched", "beloved", "kindred", "indeed", "breed", "deed", "greed", "creed", "embed", "bled", "fled", "sled", "wed"}


def is_passive(s):
    """True when the sentence has a real passive: be + past participle that is an action, not a state."""
    for m in PASSIVE.finditer(s):
        w, by = m.group(3).lower(), bool(m.group(4))
        if w in NOT_PP or not (w in IRREGULAR_PP or (w.endswith("ed") and len(w) >= 4)):
            continue
        if by:
            return True
        if w in ADJECTIVAL_PP or w.startswith("un"):    # "is unchanged", "is unclassified": a state
            continue
        return True
    return False


IMPERATIVE = re.compile(r"^(add|apply|approve|ask|build|check|choose|confirm|copy|create|decide|delete|deploy|do|drag|drop|enter|"
                        r"examine|fill|find|fix|get|give|go|keep|let|load|make|move|open|paste|pick|prepare|press|publish|put|read|"
                        r"record|remove|review|run|save|select|send|set|start|stop|test|tell|try|type|upload|use|write)\b", re.I)
ING_OK = re.compile(r"^(During|Nothing|Something|Anything|Everything|Morning|Evening|Spring|Bring|Sing|Swing|Sting|Ring|King|Thing|Things|Wing|String|Ceiling|Building|Meeting|Training|Funding|Housing|Spending|Planning|Reading|Morning)\b")
NUM_WORD_OK = re.compile(r"\b(19|20)\d\d\b")      # years may stay as digits


def sentences(t):
    t = re.sub(r"\b(e\.g|i\.e|etc|vs|No|approx|Mr|Ms|Dr)\.", lambda m: m.group(1).replace(".", ""), t or "")
    return [s.strip() for s in re.split(r"(?<=[.!?])\s+(?=[\"'“A-Z0-9])", t.strip()) if s.strip()]


def words(s):
    return re.findall(r"[A-Za-z0-9$%][\w$%,.'’/-]*", s)


_TERMS = []   # spec.terms of the spec being checked: accepted names ("Clerk Assist") are not word-checked


def _word_rules(text, add, where, dash_level="error"):
    low = " " + text.lower() + " "
    for t in _TERMS:
        low = low.replace(t, " ")
    # on screen, an en dash between numbers is a range ("P10–P90", "$0.02 – 0.05", "2026–27"): correct typography, not a dash splice
    dashes = re.sub(r"(?<=[\d%])\s?–\s?(?=\$?\d|[A-Z]\d)", "", text) if dash_level != "error" else text
    if re.search("[—–]", dashes):
        add(dash_level, "em or en dash", where, text, "use a comma, a full stop or the word \"to\"")
    for w, alt in UNAPPROVED.items():
        if re.search(r"(?<![a-z])" + re.escape(w) + r"(?![a-z])", low):
            add("warn", f'unapproved word "{w}"', where, text, f'use "{alt}"')
    for w in HYPE:
        if re.search(r"(?<![a-z-])" + re.escape(w) + r"(?![a-z-])", low):
            add("warn", f'hype word "{w}"', where, text, "state the fact plainly")


def check_narration(text, add, where, heard, asks=False, card=False):   # card: a title or chapter card, where a short label line ("Part one.") is fine   # asks: a scene whose job is to ask (quiz, knowledge-check, question, reflect)
    ss = sentences(text)
    if len(ss) > 6:
        add("warn", "more than 6 sentences in one scene", where, text[:90], "split the scene in two")
    for i, s in enumerate(ss):
        n = len(words(s))
        limit = 20 if IMPERATIVE.match(s) else 25
        if n > limit:
            add("error", f"sentence has {n} words (limit {limit}{' for an instruction' if limit == 20 else ''})", where, s,
                "split it into two sentences")
        elif n < 4 and not asks and not card and not IMPERATIVE.match(s) and not re.match(r"^(And|Nothing|That's it|Thank you)", s):   # "Open Ledgerline." is a complete instruction
            add("warn", "sentence fragment", where, s, "write a complete sentence")
        if is_passive(s):
            add("info", "passive voice", where, s, "name who does it, unless the actor does not matter")
        if re.match(r"^\w+ing\b", s) and not ING_OK.match(s):
            add("warn", "starts with an -ing form", where, s, "start with the actor or the verb")
        if re.search(r";\s+[a-z]", s):
            add("warn", "semicolon joins two sentences", where, s, "write two sentences")
        if s.endswith("?") and not asks:
            add("warn", "question in narration", where, s, "state the point instead of asking it")
        if re.search(r"\bclick(s|ed|ing)?\b", s, re.I):
            add("warn", '"click"', where, s, 'say "select"')
        if re.search(r"\d", NUM_WORD_OK.sub("", s)):
            add("warn", "digits in narration", where, s, "write numbers as words; the voice reads them reliably (slides may keep digits)")
        m = re.search(r", ((more|fewer|less) than [^,]+|[^,]{1,30} of (them|which|whom)),", s)
        if m:
            add("warn", "aside between subject and verb", where, s, "give the aside its own sentence")
        low = " " + s.lower() + " "
        for w in SOFTENERS:
            if re.search(rf"(?<![a-z]){w}(?![a-z])", low):
                add("warn", f'softener "{w}"', where, s, "remove it")
        for m in re.finditer(r"\b(those|these) ([a-z]+)\b", s, re.I):
            stem = re.sub(r"(ies|es|s)$", "", m.group(2).lower())
            before = heard + " " + " ".join(ss[:i]).lower() + " " + s[:m.start()].lower()
            if len(stem) > 2 and not re.search(rf"\b{re.escape(stem)}", before):
                add("warn", f'"{m.group(0)}" refers to a noun not heard yet', where, s, "repeat the noun the listener heard")
        for m in re.finditer(r"\b([A-Z]{2,6})s?\b", s):
            a = m.group(1)
            if a in ("AI", "OK", "PDF", "URL", "ID", "TV", "UK", "US", "CEO", "FAQ", "PIN", "SMS", "API", "MCP") or a in heard.upper().split():
                continue
            if not re.search(rf"\(\s*{a}\s*\)|, or {a}\b|\bor {a}\b|{a}, (the|a|an|which|who)\b", " ".join(ss[:i + 1]) + " " + heard):
                add("info", f'acronym "{a}" not spelled out on first use', where, s, f'say the full name first, then "or {a}"')
            heard += " " + a.lower()
        _word_rules(s, add, where)
    return heard + " " + (text or "").lower()


# On-screen text: every string a scene (or the video) shows. Keys that hold ids, references, prompts, enums or styling are skipped,
# and so are values that look like URLs, file names or CSS. Quotes and code are someone else's words and are never flagged.
NOT_SCREEN_KEYS = {"narration", "near", "target", "id", "type", "kit", "theme", "image", "then", "page", "asset", "photo", "portrait", "avatar", "upload", "url",
                   "src", "href", "link", "icon", "vector", "generate", "selectors", "query", "color", "colors", "accent", "kind", "lang",
                   "trigger", "target", "targets", "from", "to", "parent", "key", "span", "image_side", "motion", "transition",
                   "layout", "align", "variant", "style", "style_check", "mode", "format", "totalFormat", "playback", "alt",
                   "classification", "external_processing_ok", "audience", "region", "until", "barUntil", "video", "music",
                   "voice", "terms", "assets", "scenes", "data", "seal", "valueColor"}
NOT_SCREEN_TREES = {"quote", "code", "assets", "voice", "music", "terms", "selectors"}
NOT_TEXT = re.compile(r"^(https?://|www\.|data:|mailto:)|^[\w./-]+\.(png|jpe?g|webp|gif|svg|mp4|webm|mov|m4v|json|css|js|html?|pdf)$|"
                      r"^#[0-9a-f]{3,8}$|^(rgba?|hsla?|var|calc|url)\(|^-?[\d.]+(px|em|rem|%|s|ms|vh|vw|deg)?$|^[a-z][\w-]*:[\w-]+$|^FILL\b", re.I)


def _skip_key(k):
    return k in NOT_SCREEN_KEYS or k.lower().endswith("cue") or k.endswith("Color") or k.startswith("_")


def screen_texts(node, field="", ptr=""):
    """Yield (field, json_pointer, text) for every on-screen string under node (field like "steps[2].label")."""
    if isinstance(node, str):
        t = node.strip()
        if t and not NOT_TEXT.search(t):
            yield field, ptr, node
    elif isinstance(node, list):
        for j, x in enumerate(node):
            yield from screen_texts(x, f"{field}[{j}]", f"{ptr}/{j}")
    elif isinstance(node, dict):
        for k, v in node.items():
            if _skip_key(k) or k in NOT_SCREEN_TREES:
                continue
            yield from screen_texts(v, f"{field}.{k}" if field else k, f"{ptr}/{k.replace('~', '~0').replace('/', '~1')}")


ASKING_TYPES = {'quiz', 'knowledge-check', 'question', 'reflect', 'scenario'}
CARD_TYPES = {'chapter', 'lesson-title', 'title', 'course-open', 'lesson-end', 'end', 'splash', 'punch', 'statement', 'walk_chapter', 'story-chapter', 'section'}   # scenes that ask on purpose: questions and "Question two." are fine there


def check_spec(spec):
    out = []
    try:   # data classification and the services outside Canada (pipeline/classification.py): group "data"
        import classification as _cls
        out.extend(_cls.notices(spec)[0])
    except ImportError: pass

    def add(level, rule, where, text, fix):
        f = {"level": level, "rule": rule, "scene": where[0], "field": where[1], "text": (text or "")[:160], "fix": fix,
             "group": "writing", "kind": "narration" if where[1] == "narration" else "screen"}
        if len(where) > 2:
            f["path"] = where[2]
        out.append(f)

    # spec.terms: names and acronyms the requester accepts as they are (system or product names with no expansion, e.g. "MAX")
    heard = " ".join(str(t).lower() for t in (spec.get("terms") or []))
    _TERMS[:] = sorted({str(t).lower() for t in (spec.get("terms") or []) if str(t).strip()}, key=len, reverse=True)
    top = {k: v for k, v in spec.items() if k != "scenes"}
    for field, ptr, text in screen_texts(top):
        _word_rules(text, add, ("video", field, ptr), dash_level="warn")
    for i, s in enumerate(spec.get("scenes") or []):
        if not isinstance(s, dict):
            continue
        sid = s.get("id") or f"{i + 1:02d}-{s.get('type', 'scene')}"
        if isinstance(s.get("narration"), str) and s["narration"].strip():
            heard = check_narration(s["narration"], add, (sid, "narration", f"/scenes/{i}/narration"), heard, asks=s.get('type') in ASKING_TYPES, card=s.get('type') in CARD_TYPES)
        for field, ptr, text in screen_texts(s, "", f"/scenes/{i}"):
            _word_rules(text, add, (sid, field, ptr), dash_level="warn")
    return out


def summary(findings):
    c = {"error": 0, "warn": 0, "info": 0}
    for f in findings:
        c[f["level"]] = c.get(f["level"], 0) + 1
    return c


def summary_by_group(findings):
    """{"writing": {error, warn, info}, "spec": {...}}: spec findings (placeholders, schema, cues, assets) are not writing errors."""
    g = {"writing": {"error": 0, "warn": 0, "info": 0}, "spec": {"error": 0, "warn": 0, "info": 0}}
    for f in findings:
        d = g.setdefault(f.get("group", "writing"), {"error": 0, "warn": 0, "info": 0})
        d[f["level"]] = d.get(f["level"], 0) + 1
    return g


if __name__ == "__main__":
    if "--json" in sys.argv:          # stdin spec -> stdout {counts, findings} (used by the server's /api/v1/walkthrough/check)
        res = check_spec(json.load(sys.stdin))
        print(json.dumps({"counts": summary(res), "by_group": summary_by_group(res), "findings": res}))
        sys.exit(0)
    strict = "--strict" in sys.argv
    files = [a for a in sys.argv[1:] if not a.startswith("--")]
    bad = 0
    for p in files:
        res = check_spec(json.load(open(p)))
        for f in res:
            print(f"{f['level']:5} {f['scene']} {f['field']}: {f['rule']} — \"{f['text'][:90]}\" → {f['fix']}")
        c = summary(res)
        print(f"{p}: {c['error']} errors, {c['warn']} warnings, {c['info']} notes")
        bad += c["error"] + (c["warn"] if strict else 0)
    sys.exit(1 if bad else 0)
