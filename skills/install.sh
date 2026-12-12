#!/usr/bin/env bash
# skills/install.sh [target=~/.claude/skills] — install motion-studio + the mg-* skills for Claude Code.
#   Project-scoped instead:  skills/install.sh /path/to/project/.claude/skills
# motion-studio's engine/ and gallery/ are symlinks into this repo; they are copied as real files (cp -L).
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"; T="${1:-$HOME/.claude/skills}"; mkdir -p "$T"
for d in "$HERE"/motion-studio "$HERE"/mg-*; do n=$(basename "$d"); rm -rf "$T/$n"; cp -RL "$d" "$T/$n"; echo "installed $n"; done
# Remotion's official skills have no licence file, so they are not redistributed here — fetch them from upstream:
if command -v npx >/dev/null; then echo "optional: npx skills add remotion-dev/skills   (Remotion route)"; fi
echo "done → $T  (restart Claude Code; then type /motion-studio)"
