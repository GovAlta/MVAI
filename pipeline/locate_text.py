# locate_text.py — find on-screen text in a screenshot and return its box, so a spec can say "target": "Submit claim"
# instead of measuring a region by hand. Used by deck_build.py; also a CLI for checking a spec's targets:
#   python3 pipeline/locate_text.py <image> "<text>" [--index n] [--near "<text>"] [--pad px] [--words]
#
#   OCR       Tesseract 5 CLI (apt: tesseract-ocr tesseract-ocr-eng) on the greyscale image upscaled x2 (UI fonts are small), in passes
#             (PASSES): overlapping tiles of half the width, then each button-like rectangle alone, then tiles of a third, then the whole
#             image. A later pass runs only when the earlier ones did not find the target. Each pass is cached per image (sha256 of the
#             file bytes + OCR settings) as JSON in cache_dir. Words are grouped into lines by geometry (not by Tesseract's blocks).
#   matching  case- and punctuation-insensitive; a phrase matches consecutive words on one line; fuzzy (difflib ratio >= 0.85, also with
#             the spaces removed, so "Sub mit" = "Submit") for OCR errors; exact matches always rank first. Ties: higher score, then
#             reading order (top to bottom, then left to right). target_index n (1-based) = the n-th match in reading order; near = the
#             match whose centre is closest to any match of the near text.
#   box       the matched words' union, then: pad (px, or [px_x, px_y]) when given; else snapped to the surrounding uniform-colour rectangle
#             (a button, chip or tab; a field or table row for text near one edge) when all four edges are found close to the text; else
#             padded 10 px x / 6 px y. Source-image pixels.
import os, re, json, shutil, hashlib, subprocess, difflib, tempfile, threading
from concurrent.futures import ThreadPoolExecutor

OCR_VERSION = 'v4'   # part of the cache key: change it when the OCR settings change
# OCR passes (upscale factor, page segmentation mode, where): run in order, a later pass only while the target is not found yet.
#   d (int)  overlapping tiles (50%) of 1/d of the width; 0 = the whole image
#   'boxes'  each flat-colour rectangle with text in it (button, chip, tab, field), read alone as one line
# Measured on 81 UI labels of the Ledgerline screenshots (pipeline/tests/test_locate_text.py): tiles of 1/2 find 80, the button crops
# find 42 (all the buttons), tiles of 1/3 find 81, the whole image 75. A button alone on a card ("Confirm" white on green) is only read
# by the button crops.
PASSES = [(2, 3, 2), (2, 7, 'boxes'), (2, 3, 3), (2, 3, 0)]
THRESHOLD = 0.85
_lock = threading.Lock()

def available(): return shutil.which('tesseract') is not None

def norm(s): return re.sub(r'[^0-9a-z$%]+', ' ', str(s).lower()).strip()

def _file_hash(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for chunk in iter(lambda: f.read(1 << 20), b''): h.update(chunk)
    return h.hexdigest()[:24]

def _tsv(png, scale, psm):
    env = {**os.environ, 'OMP_THREAD_LIMIT': '1'}   # tiles run in parallel; one thread each
    r = subprocess.run(['tesseract', png, 'stdout', '--psm', str(psm), '-l', 'eng', 'tsv'], capture_output=True, text=True, timeout=180, env=env)
    if r.returncode: raise RuntimeError(f'tesseract failed: {r.stderr.strip()[-200:]}')
    out = []
    for ln in r.stdout.splitlines()[1:]:
        f = ln.split('\t')
        if len(f) < 12 or f[0] != '5': continue
        txt, conf = f[11].strip(), float(f[10])
        if not txt or conf < 0 or not norm(txt): continue
        x, y, w, h = (int(v) / scale for v in f[6:10])
        out.append({'text': txt, 'x': round(x, 1), 'y': round(y, 1), 'w': round(w, 1), 'h': round(h, 1), 'conf': round(conf, 1)})
    return out

def _iou(a, b):
    ax, ay, aw, ah = a; bx, by, bw, bh = b
    ix = max(0, min(ax + aw, bx + bw) - max(ax, bx)); iy = max(0, min(ay + ah, by + bh) - max(ay, by)); i = ix * iy
    u = aw * ah + bw * bh - i
    return i / u if u > 0 else 0.0
iou = _iou

def _boxes(rgb):
    """Flat-colour rectangles that hold text (buttons, chips, tabs, fields): [(x0, y0, x1, y1)]. Tesseract's page layout often drops a
    button that sits alone on a card ("Confirm" white on green); read on its own, the same button is read at once."""
    import numpy as np
    try: from scipy import ndimage
    except ImportError: return []
    a = np.asarray(rgb, dtype=np.int16); H, W = a.shape[:2]
    d = np.zeros((H, W), bool)   # a pixel is flat when its right and lower neighbours have the same colour
    d[:, :-1] |= np.abs(a[:, 1:] - a[:, :-1]).max(-1) > 6; d[:-1, :] |= np.abs(a[1:] - a[:-1]).max(-1) > 6
    lab, n = ndimage.label(~d); out = []
    for k, sl in enumerate(ndimage.find_objects(lab), 1):
        if sl is None: continue
        y0, y1, x0, x1 = sl[0].start, sl[0].stop, sl[1].start, sl[1].stop; h, w = y1 - y0, x1 - x0
        if not (14 <= h <= 140 and 24 <= w <= 1000 and w >= 1.2 * h): continue
        comp = lab[sl] == k; filled = ndimage.binary_fill_holes(comp)
        if filled.mean() < 0.85 or (filled & ~comp).sum() < 20: continue   # a rectangle, with something (text) inside it
        i = min(4, h // 6); out.append((x0 + i, y0 + i, x1 - i, y1 - i))   # inside the edge: a white rim makes Tesseract drop the label
    return out[:400]

def ocr_words(path, cache_dir=None, n=0):
    """Words of OCR pass n: {'w', 'h', 'words': [{text, x, y, w, h, conf}]} in source-image pixels (top, then left). Cached per image hash."""
    factor, psm, div = PASSES[n]
    key = f'{_file_hash(path)}-{OCR_VERSION}-p{n}'
    cp = os.path.join(cache_dir, f'{key}.json') if cache_dir else None
    if cp and os.path.exists(cp):
        try: return json.load(open(cp))
        except Exception: pass
    from PIL import Image, ImageOps
    with Image.open(path) as im0:
        rgb = im0.convert('RGB'); g = ImageOps.grayscale(rgb); W, H = g.size
    scale = factor if W * factor <= 5000 else max(1.0, 5000 / W)
    if div == 'boxes': boxes = _boxes(rgb)
    elif div:   # overlapping tiles (50%): Tesseract's page layout loses buttons and small labels on a whole app screen, not on a part of it
        tw = max(64, round(W / div)); th = max(64, min(H, round(min(H / div, tw * 0.625))))
        xs = sorted(set(list(range(0, max(1, W - tw + 1), max(1, tw // 2))) + [max(0, W - tw)]))
        ys = sorted(set(list(range(0, max(1, H - th + 1), max(1, th // 2))) + [max(0, H - th)]))
        boxes = [(x, y, min(W, x + tw), min(H, y + th)) for y in ys for x in xs]
    else: boxes = [(0, 0, W, H)]
    def one(bx):
        x0, y0, x1, y1 = bx; c = g.crop(bx)
        if scale != 1: c = c.resize((round((x1 - x0) * scale), round((y1 - y0) * scale)), Image.LANCZOS)
        with tempfile.TemporaryDirectory() as td:
            if div == 'boxes': c = ImageOps.expand(c, round(8 * scale), c.getpixel((2, 2)))   # a margin of the button colour round the label
            p1 = os.path.join(td, 'ocr.png'); c.save(p1); ws = _tsv(p1, scale, psm)
        if div == 'boxes': ws = [{**w, 'x': w['x'] - 8, 'y': w['y'] - 8} for w in ws]
        out = []
        for w in ws:   # a word cut by an inner tile edge is read whole by the overlapping tile
            if div != 'boxes' and ((w['x'] <= 2 and x0 > 0) or (w['y'] <= 2 and y0 > 0) or (w['x'] + w['w'] >= x1 - x0 - 2 and x1 < W) or (w['y'] + w['h'] >= y1 - y0 - 2 and y1 < H)): continue
            out.append({**w, 'x': round(w['x'] + x0, 1), 'y': round(w['y'] + y0, 1)})
        return out
    with ThreadPoolExecutor(max(1, min(len(boxes), os.cpu_count() or 2))) as ex: parts = list(ex.map(one, boxes)) if boxes else []
    words = []
    for w in (w for part in parts for w in part):   # the same word from two tiles: keep the higher confidence
        b = (w['x'], w['y'], w['w'], w['h']); dup = next((k for k, v in enumerate(words) if _iou(b, (v['x'], v['y'], v['w'], v['h'])) > 0.5), None)
        if dup is None: words.append(w)
        elif w['conf'] > words[dup]['conf']: words[dup] = w
    words = [w for w in words if w['conf'] >= 20 or len(norm(w['text'])) > 2]
    words.sort(key=lambda w: (round(w['y'] + w['h'] / 2), w['x']))
    res = {'w': W, 'h': H, 'words': words}
    if cp:
        os.makedirs(cache_dir, exist_ok=True)
        with _lock: json.dump(res, open(cp + '.tmp', 'w')); os.replace(cp + '.tmp', cp)
    return res

def lines_of(words):
    """Group words into lines: vertical overlap >= 50% of the smaller height, horizontal gap <= 1.5 x the taller height."""
    ws = sorted(words, key=lambda w: (w['x'], w['y'])); lines = []
    for w in ws:
        best = None
        for ln in lines:
            l = ln[-1]; ov = min(l['y'] + l['h'], w['y'] + w['h']) - max(l['y'], w['y'])
            gap = w['x'] - (l['x'] + l['w'])
            if ov >= 0.5 * min(l['h'], w['h']) and -0.3 * l['h'] <= gap <= 1.5 * max(l['h'], w['h']):
                if best is None or abs(l['y'] - w['y']) < abs(best[-1]['y'] - w['y']): best = ln
        if best is not None: best.append(w)
        else: lines.append([w])
    lines.sort(key=lambda ln: (round(min(w['y'] for w in ln)), ln[0]['x']))
    return lines

def _union(ws):
    x0 = min(w['x'] for w in ws); y0 = min(w['y'] for w in ws); x1 = max(w['x'] + w['w'] for w in ws); y1 = max(w['y'] + w['h'] for w in ws)
    return [x0, y0, x1 - x0, y1 - y0]

def _fuzzy(span, t):
    """OCR-error tolerant score of a span against the target (both normalised); 0 when a word is clearly different."""
    sn, tn = span.replace(' ', ''), t.replace(' ', '')
    sc = max(difflib.SequenceMatcher(None, span, t).ratio(), difflib.SequenceMatcher(None, sn, tn).ratio())
    a, b = span.split(), t.split()
    if len(a) == len(b):   # word by word: every word close ("Subrnit" ~ "Submit"), short words exact ("a" is not "save")
        for x, y in zip(a, b):
            if (min(len(x), len(y)) <= 2 and x != y) or difflib.SequenceMatcher(None, x, y).ratio() < 0.7: return 0.0
        return sc
    return sc if difflib.SequenceMatcher(None, sn, tn).ratio() >= 0.9 else 0.0   # words split or joined by OCR: the letters must agree

def candidates(words, target):
    """Every span of consecutive words on a line, scored against target (1.0 = exact after normalising). Best first."""
    t = norm(target); tn = t.replace(' ', ''); nt = len(t.split()); out = []
    if not t: return out
    for li, ln in enumerate(lines_of(words)):
        toks = [norm(w['text']) for w in ln]; lb = _union(ln)
        for i in range(len(ln)):
            for n in range(1, nt + 3):
                if i + n > len(ln): break
                span = ' '.join(x for x in toks[i:i + n] if x); sn = span.replace(' ', '')
                if not sn or len(sn) > len(tn) * 1.6 + 3: break
                exact = span == t or sn == tn
                sc = 1.0 if exact else _fuzzy(span, t)
                out.append({'text': ' '.join(w['text'] for w in ln[i:i + n]), 'score': round(sc, 3), 'exact': exact, 'box': _union(ln[i:i + n]), 'line_box': lb, 'line': li, 'i': i, 'n': n})
    out.sort(key=lambda c: (-c['score'], c['box'][1], c['box'][0]))
    return out

def matches(words, target, threshold=THRESHOLD):
    """Matches in reading order; overlapping spans on one line keep the best one."""
    kept = []
    for c in candidates(words, target):
        if c['score'] < threshold: break
        if any(k['line'] == c['line'] and not (c['i'] + c['n'] <= k['i'] or k['i'] + k['n'] <= c['i']) for k in kept): continue
        kept.append(c)
    exact = [c for c in kept if c['exact']]
    # an exact match outranks fuzzy ones, but fuzzy matches of other occurrences still count for target_index
    kept.sort(key=lambda c: (round(c['box'][1] + c['box'][3] / 2) // 8, c['box'][0]))
    return kept, bool(exact)

def closest(words, target, k=3):
    """The k OCR spans most like the target (plain similarity), for the 'not found' warning."""
    t = norm(target); seen, out = set(), []
    cs = sorted(candidates(words, target), key=lambda c: (-difflib.SequenceMatcher(None, norm(c['text']), t).ratio(), c['box'][1], c['box'][0]))
    for c in cs:
        c = {**c, 'score': difflib.SequenceMatcher(None, norm(c['text']), t).ratio()}
        if c['text'].lower() in seen: continue
        seen.add(c['text'].lower()); out.append(f"\"{c['text']}\" {c['score']:.2f}")
        if len(out) >= k: break
    return out

def snap_button(path_or_arr, box):
    """Grow a text box to the uniform-colour rectangle around it (button, chip, tab, input field, table row). None when no tight
    rectangle is found (the text sits on a card or the page)."""
    import numpy as np
    if isinstance(path_or_arr, str):
        from PIL import Image
        with Image.open(path_or_arr) as im: a = np.asarray(im.convert('RGB'), dtype=np.int16)
    else: a = path_or_arr
    Hh, Ww = a.shape[:2]
    x, y, w, h = (int(round(v)) for v in box); x = max(0, x); y = max(0, y); w = max(1, min(w, Ww - x)); h = max(1, min(h, Hh - y))
    if h < 4: return None
    ring = []
    for yy in (y - 3, y + h + 2):
        if 0 <= yy < Hh: ring.append(a[yy, x:x + w])
    for xx in (x - 3, x + w + 2):
        if 0 <= xx < Ww: ring.append(a[y:y + h, xx])
    if len(ring) < 4: return None
    ring = np.concatenate(ring); bg = np.median(ring, axis=0)
    close = lambda px: (np.abs(px - bg).max(axis=-1) <= 16)   # tight: a pale 1 px border (#E3E8EF on white) still counts as an edge
    if close(ring).mean() < 0.8: return None   # the text does not sit on one colour
    mx, my = int(max(32, 5 * h)), int(max(16, 2.2 * h))   # OCR boxes are cap height; buttons pad ~1.5 x that above and below
    def grow(get, limit):
        for d in range(3, limit + 1):
            px = get(d)
            if px is None or not len(px): return None
            if close(px).mean() < 0.2: return d   # a full edge: border or the fill changes
        return None
    dt = grow(lambda d: a[y - d, x:x + w] if y - d >= 0 else None, my)
    db = grow(lambda d: a[y + h - 1 + d, x:x + w] if y + h - 1 + d < Hh else None, my)
    if None in (dt, db) or abs(dt - db) > 0.35 * max(dt, db) + 3: return None   # buttons, fields and rows centre their text vertically
    # side edges are tested over the middle 60% of the button's full height, so an icon beside the label ("+ New claim") is not an edge
    bh = h + dt + db; r0 = y - dt + int(0.2 * bh); r1 = max(r0 + 1, y + h + db - int(0.2 * bh))
    wide = int(min(Ww, max(mx, 60 * h)))
    dl = grow(lambda d: a[r0:r1, x - d] if x - d >= 0 else None, wide)
    dr = grow(lambda d: a[r0:r1, x + w - 1 + d] if x + w - 1 + d < Ww else None, wide)
    if None in (dl, dr): return None
    centred = abs(dl - dr) <= 0.2 * max(dl, dr) + 6 or (max(dl, dr) <= mx and max(dl, dr) <= 3 * min(dl, dr) + 8)
    # a button: the label is centred (a full-width "Submit claim · $446.47" in 420 px too); a field or a table row: the text starts
    # close to one edge (left- or right-aligned value, placeholder) and the box is no taller than a field
    field = min(dl, dr) <= mx and h + dt + db <= 4.5 * h
    if not (centred and max(dl, dr) <= int(max(mx, 14 * h))) and not field: return None
    return [x - dl, y - dt, w + dl + dr - 1, h + dt + db - 1]

def locate(path, target, index=None, near=None, pad=None, cache_dir=None, threshold=THRESHOLD):
    """-> {'box': [x,y,w,h] px, 'text_box', 'w', 'h', 'match', 'score', 'snapped', 'count'} or {'box': None, 'closest': [...], 'count': 0}."""
    o = ms = None; best = None
    for n in range(len(PASSES)):   # the first pass that finds the target (enough times for target_index) wins
        o = ocr_words(path, cache_dir, n); ms, _ = matches(o['words'], target, threshold)
        if ms and (index is None or len(ms) >= int(index)): break
        if ms and (best is None or len(ms) > len(best[1])): best = (o, ms)
    else:
        if best: o, ms = best
    words = o['words']
    if not ms:
        o0 = ocr_words(path, cache_dir, 0); return {'box': None, 'closest': closest(o0['words'], target), 'count': 0, 'w': o['w'], 'h': o['h']}
    if index is not None:
        if not (1 <= int(index) <= len(ms)): return {'box': None, 'closest': [f"\"{m['text']}\" {m['score']:.2f}" for m in ms], 'count': len(ms), 'w': o['w'], 'h': o['h'], 'index_out_of_range': True}
        m = ms[int(index) - 1]
    elif near:
        nm = []
        for n in range(len(PASSES)):
            nm, _ = matches(ocr_words(path, cache_dir, n)['words'], near, threshold)
            if nm: break
        if any(q['exact'] for q in nm): nm = [q for q in nm if q['exact']]   # "Approver" is not near-matched by "approves"
        if nm:   # the target match closest to any match of the near text (centre to centre)
            cen = lambda b: (b[0] + b[2] / 2, b[1] + b[3] / 2)
            dist = lambda c: min((cen(c['box'])[0] - cen(q['box'])[0]) ** 2 + (cen(c['box'])[1] - cen(q['box'])[1]) ** 2 for q in nm if q['box'] != c['box'])
            m = min(ms, key=lambda c: (-int(c['exact']), dist(c) if any(q['box'] != c['box'] for q in nm) else 1e18, c['box'][1], c['box'][0]))
        else: m = min(ms, key=lambda c: (-c['score'], c['box'][1], c['box'][0]))
    else: m = min(ms, key=lambda c: (-c['score'], c['box'][1], c['box'][0]))
    tb = m['box']; snapped = False
    if pad is not None:
        px, py = (pad, pad) if isinstance(pad, (int, float)) else (pad[0], pad[1])
        b = [tb[0] - px, tb[1] - py, tb[2] + 2 * px, tb[3] + 2 * py]
    else:
        b = snap_button(path, tb)
        # a label that shares its button with more text ("Submit claim · $446.47"): snap with the whole line
        if not b and m['line_box'] != tb: b = snap_button(path, m['line_box'])
        snapped = b is not None
        if not b: b = [tb[0] - 10, tb[1] - 6, tb[2] + 20, tb[3] + 12]
    x0, y0 = max(0, b[0]), max(0, b[1]); x1, y1 = min(o['w'], b[0] + b[2]), min(o['h'], b[1] + b[3])
    return {'box': [round(x0, 1), round(y0, 1), round(x1 - x0, 1), round(y1 - y0, 1)], 'text_box': tb, 'w': o['w'], 'h': o['h'], 'match': m['text'],
            'score': m['score'], 'snapped': snapped, 'count': len(ms)}

def to_fraction(box, w, h): return [round(box[0] / w, 4), round(box[1] / h, 4), round(box[2] / w, 4), round(box[3] / h, 4)]

def px_to_region(rpx, w, h, scale=1):
    """region_px [x,y,w,h] (capture CSS px; x capture_scale = image px) -> [x,y,w,h] fractions, clamped to the image."""
    s = float(scale or 1); x, y, bw, bh = (float(v) * s for v in rpx)
    x0, y0 = min(max(0, x), w), min(max(0, y), h); x1, y1 = min(max(0, x + bw), w), min(max(0, y + bh), h)
    return to_fraction([x0, y0, x1 - x0, y1 - y0], w, h)

if __name__ == '__main__':
    import argparse
    ap = argparse.ArgumentParser(); ap.add_argument('image'); ap.add_argument('text', nargs='?'); ap.add_argument('--index', type=int); ap.add_argument('--near')
    ap.add_argument('--pad', type=float); ap.add_argument('--words', action='store_true'); ap.add_argument('--cache'); ap.add_argument('--pass', dest='n', type=int, default=0)
    A = ap.parse_args()
    if A.words or not A.text:
        for ln in lines_of(ocr_words(A.image, A.cache, A.n)['words']): print(' '.join(w['text'] for w in ln), '@', [round(v) for v in _union(ln)])
    else:
        r = locate(A.image, A.text, A.index, A.near, A.pad, A.cache)
        if r['box']: r['region'] = to_fraction(r['box'], r['w'], r['h'])
        print(json.dumps(r))
