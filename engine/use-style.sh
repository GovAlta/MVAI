#!/usr/bin/env bash
# use-style.sh <style> [more styles...] — create films/<style>/index.html bound to content/timeline.js
set -euo pipefail; cd "$(dirname "$0")/.."
for s in "$@"; do mkdir -p films/$s; sed -e "s/__STYLE__/$s/" -e 's#__TIMELINE__#../../content/timeline.js#' engine/film.html > films/$s/index.html; echo "films/$s/index.html"; done
