# auto_lines.py words.json [lyrics.txt] > lines.json
# Lyric lines with word timings.
#  - With lyrics.txt (one sung line per row): align the user's text to the transcription (engine/align_lyrics.py).
#  - Without: segment the transcription by pauses, punctuation and length.
# Every line gets `repeat` (how many times its text occurs) and `chorus` (repeated ≥ 2 times), used by auto_timeline.
import sys, json, re, os, subprocess
HERE = os.path.dirname(os.path.abspath(__file__))
norm = lambda s: re.sub(r'[^a-z0-9 ]', '', s.lower()).strip()

def segment(words):
    words = [dict(w, w=w['w'].strip().lstrip('-')) for w in words]
    words = [w for w in words if w['w'] and w.get('p', 1) >= 0.01]
    # collapse long vocalise runs (oh oh oh oh …) to three
    out, run = [], 0
    for w in words:
        k = re.sub(r'[^a-z]', '', w['w'].lower())
        run = run + 1 if out and k in ('oh', 'ooh', 'ah', 'la', 'na', 'do', 'hey', 'yeah') and k == re.sub(r'[^a-z]', '', out[-1]['w'].lower()) else 0
        if run < 3: out.append(w)
    words = out
    lines, cur = [], []
    for i, w in enumerate(words):
        if cur:
            gap = w['s'] - cur[-1]['e']
            prev = cur[-1]['w']
            newseg = 'seg' in w and w['seg'] != cur[-1].get('seg')
            # look ahead: how many words until the next punctuation mark (avoid orphaning 1–3 words)
            ahead = next((k for k in range(0, 5) if i + k < len(words) and re.search(r'[.!?,;:]$', words[i + k]['w'])), 9)
            too_long = len(cur) >= 10 and not (ahead <= 2 and len(cur) < 13)
            if newseg or gap > 0.55 or (w['s'] - cur[-1]['s']) > 1.6 or too_long or (len(cur) >= 3 and re.search(r'[.!?;:]$', prev)) or (len(cur) >= 4 and re.search(r',$', prev) and gap > 0.04) or (len(cur) >= 7 and gap > 0.25):
                lines.append(cur); cur = []
        cur.append(w)
    if cur: lines.append(cur)
    # merge single-word lines into the next when they are close
    out = []
    for l in lines:
        if out and len(out[-1]) == 1 and out[-1][0].get('seg') == l[0].get('seg') and l[0]['s'] - out[-1][-1]['e'] < 0.6: out[-1] = out[-1] + l
        else: out.append(l)
    res = []
    for k, l in enumerate(out):
        text = ' '.join(w['w'] for w in l).strip()
        sentence_start = k == 0 or re.search(r'[.!?]$', out[k - 1][-1]['w']) or all(w.get('p', 1) < 1 for w in l)  # ASR text: always capitalise
        text = text[0].upper() + text[1:] if text and sentence_start else text
        res.append({'text': text, 't0': l[0]['s'], 't1': l[-1]['e'],
                    'words': [{'w': w['w'], 's': w['s'], 'e': w['e'], 'aligned': True} for w in l], 'confidence': round(sum(w.get('p', 1) for w in l) / len(l), 2)})
    return res

words = json.load(open(sys.argv[1]))
if len(sys.argv) > 2 and os.path.exists(sys.argv[2]) and open(sys.argv[2]).read().strip():
    r = subprocess.run([sys.executable, os.path.join(HERE, '..', 'engine', 'align_lyrics.py'), sys.argv[2], sys.argv[1]], capture_output=True, text=True, check=True)
    lines = json.loads(r.stdout)
else:
    lines = segment(words)
# drop transcription junk: prompt echoes, "Thank you." on silence, empty
lines = [l for l in lines if norm(l['text']) and not re.match(r'^(thank you|thanks for watching|subtitles by|song lyrics about)', norm(l['text']))]
counts = {}
for l in lines: counts[norm(l['text'])] = counts.get(norm(l['text']), 0) + 1
for l in lines:
    l['repeat'] = counts[norm(l['text'])]
    l['chorus'] = l['repeat'] >= 2 or bool(re.search(r'\b(\w+)\b.*\b\1\b.*\b\1\b', norm(l['text'])))
json.dump(lines, sys.stdout, indent=1)
