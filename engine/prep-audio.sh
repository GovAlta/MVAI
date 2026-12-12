#!/usr/bin/env bash
# prep-audio.sh <track.(mp3|wav|m4a)> [outdir=audio] — measure a track so films can sync to it.
# Writes: track.mp3 (copy), track.wav, beats.json, words.json, and beats.js (window.BEATS/WORDS for file:// pages)
set -euo pipefail
SRC="$1"; OUT="${2:-audio}"; HERE="$(cd "$(dirname "$0")" && pwd)"; PY="${PY:-python3}"
mkdir -p "$OUT"
ffmpeg -loglevel error -y -i "$SRC" -vn -c:a libmp3lame -q:a 2 "$OUT/track.mp3"
ffmpeg -loglevel error -y -i "$SRC" -vn -ac 1 -ar 22050 "$OUT/track.wav"
$PY "$HERE/beats.py" "$OUT/track.wav" > "$OUT/beats.json"
$PY "$HERE/transcribe.py" "$OUT/track.wav" > "$OUT/words.json" 2>/dev/null || echo '[]' > "$OUT/words.json"
{ printf 'window.BEATS='; cat "$OUT/beats.json"; printf ';\nwindow.WORDS='; cat "$OUT/words.json"; printf ';\n'; } > "$OUT/beats.js"
$PY - "$OUT" <<'PY'
import json,sys; o=sys.argv[1]; d=json.load(open(f'{o}/beats.json')); w=json.load(open(f'{o}/words.json'))
print(f"duration {d['duration']}s  bpm {d['bpm']:.1f}  beats {len(d['beats'])}  sections {d['sections']}")
print('downbeats', d['downbeats']); print('strong hits', [h['t'] for h in d['hits'] if h['s']>0.5])
print('words', ' '.join(f"{x['w']}@{x['s']}" for x in w))
PY
