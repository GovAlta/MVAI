#!/usr/bin/env bash
# new-film.sh <project-dir> [track.mp3]  — scaffold a motion-studio project
#   <dir>/engine   (copy of the skill engine: motion.js, film.js, styles/, render/stills/review tools)
#   <dir>/content  (timeline builder + lyrics template)   <dir>/audio  (measured track)   <dir>/films/<style>/
set -euo pipefail
DIR="$1"; TRACK="${2:-}"; SK="$(cd "$(dirname "$0")" && pwd)"
mkdir -p "$DIR"/{content,audio,films,out/review,out/films,out/gallery}
rsync -a --exclude node_modules "$SK/" "$DIR/engine/"
cp "$SK/templates/build_timeline.py" "$SK/templates/lyrics.txt" "$SK/templates/facts.md" "$DIR/content/" 2>/dev/null || true
cd "$DIR"
[ -f package.json ] || npm init -y >/dev/null
npm i -D playwright@1 $(cat engine/fonts.txt) >/dev/null 2>&1
npx playwright install chromium >/dev/null 2>&1 || true
[ -d .venv ] || { python3 -m venv .venv && .venv/bin/pip install -q librosa soundfile faster-whisper pyyaml; }
if [ -n "$TRACK" ]; then PY=.venv/bin/python engine/prep-audio.sh "$TRACK" audio; else .venv/bin/python engine/gridbeats.py --bpm 120 --dur 30 > audio/beats.json; { printf 'window.BEATS='; cat audio/beats.json; printf ';window.WORDS=[];'; } > audio/beats.js; fi
echo "scaffolded $DIR — next: edit content/facts.md + content/build_timeline.py, then"
echo "  .venv/bin/python content/build_timeline.py && engine/use-style.sh <style>"
