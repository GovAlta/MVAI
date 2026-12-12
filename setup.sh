#!/usr/bin/env bash
# setup.sh: install everything motion-video needs (Node deps + Chromium, Python venv, ffmpeg check)
set -euo pipefail; cd "$(dirname "$0")"
command -v ffmpeg >/dev/null || { echo "ffmpeg is required (apt install ffmpeg / brew install ffmpeg)"; exit 1; }
npm install
npx playwright install chromium
[ -d .venv ] || python3 -m venv .venv
.venv/bin/pip install -q -r requirements.txt
mkdir -p jobs
echo "Ready. Start the app:  npm start   → http://localhost:8080"
echo "Install the Claude skills:  skills/install.sh   (or skills/install.sh <project>/.claude/skills)"
