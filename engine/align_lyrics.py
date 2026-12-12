# python align_lyrics.py lyrics.txt words.json > lines.json
# lyrics.txt: one sung line per row (blank lines and [Section] tags ignored). The text you write is
# what appears on screen; timing comes from the transcription's word timestamps, aligned by sequence.
# Words the transcriber missed are interpolated between their aligned neighbours.
import sys, json, re, difflib
norm = lambda s: re.sub(r"[^a-z0-9]", "", s.lower())
lines = [l.strip() for l in open(sys.argv[1]) if l.strip() and not l.strip().startswith('[')]
asr = json.load(open(sys.argv[2]))
toks = [(li, w) for li, l in enumerate(lines) for w in l.split()]
a = [norm(w) for _, w in toks]; b = [norm(x['w']) for x in asr]
t = [None] * len(toks)
for blk in difflib.SequenceMatcher(None, a, b, autojunk=False).get_matching_blocks():
    for k in range(blk.size): t[blk.a + k] = (asr[blk.b + k]['s'], asr[blk.b + k]['e'])
# fuzzy pass for near matches inside replaced spans
sm = difflib.SequenceMatcher(None, a, b, autojunk=False)
for op, i1, i2, j1, j2 in sm.get_opcodes():
    if op == 'replace' and (i2 - i1) == (j2 - j1):
        for k in range(i2 - i1): t[i1 + k] = (asr[j1 + k]['s'], asr[j1 + k]['e'])
# interpolate gaps
known = [i for i, x in enumerate(t) if x]
for i in range(len(t)):
    if t[i]: continue
    p = max([k for k in known if k < i], default=None); n = min([k for k in known if k > i], default=None)
    if p is None and n is None: t[i] = (0, 0.3)
    elif p is None: t[i] = (t[n][0] - 0.3 * (n - i), t[n][0] - 0.3 * (n - i) + 0.25)
    elif n is None: t[i] = (t[p][1] + 0.3 * (i - p), t[p][1] + 0.3 * (i - p) + 0.25)
    else:
        f = (i - p) / (n - p); s = t[p][1] + (t[n][0] - t[p][1]) * f; t[i] = (round(s, 2), round(s + 0.2, 2))
out = []
for li, l in enumerate(lines):
    ws = [{'w': w, 's': round(t[k][0], 2), 'e': round(t[k][1], 2), 'aligned': k in known} for k, (lj, w) in enumerate(toks) if lj == li]
    out.append({'text': l, 't0': ws[0]['s'], 't1': ws[-1]['e'], 'words': ws, 'confidence': round(sum(w['aligned'] for w in ws) / len(ws), 2)})
json.dump(out, sys.stdout, indent=1)
