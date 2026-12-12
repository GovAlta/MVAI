#!/usr/bin/env bash
# review.sh film.mp4 [beats.json] — builds the critique evidence next to the film:
#   <name>.contact.png  2 fps, 8 across          <name>.phone.png  1 fps at 360 px
#   <name>.beats.png    one frame per downbeat   <name>.poster.png frame at 85% of duration
set -euo pipefail
F="$1"; B="${2:-}"; base="${F%.*}"
dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$F")
# the poster first: it is what the library and the API show (walkthroughs and kit videos have no downbeats, so nothing below may stop it)
ffmpeg -loglevel error -y -threads "${MV_FFMPEG_THREADS:-2}" -ss "$(python3 -c "print($dur*0.85)")" -i "$F" -frames:v 1 "$base.poster.png"
# contact sheet + phone strip (+ downbeat sheet) from ONE decode of the film, on at most MV_FFMPEG_THREADS cores (default 2): three
# full passes over a 1080p film saturated the service's CPUs, and Cloud Run then refused requests ("Rate exceeded")
T="${MV_FFMPEG_THREADS:-2}"
fps=$(python3 -c "print(min(2.0, 96.0/max($dur,1)))"); rows=$(python3 -c "import math;print(math.ceil($dur*$fps/8))")
pfps=$(python3 -c "print(min(1.0, 60.0/max($dur,1)))"); prow=$(python3 -c "import math;print(math.ceil($dur*$pfps/6))")
sel=""; [ -n "$B" ] && sel=$(python3 -c "import json;d=json.load(open('$B'));print('+'.join(f'between(t,{x-0.001:.3f},{x+0.034:.3f})' for x in d.get('downbeats') or []))" 2>/dev/null || true)
if [ -n "$sel" ]; then
  graph="[0:v]split=3[a][b][c];[a]fps=$fps,scale=320:-1,tile=8x${rows}:padding=4:color=black[ct];[b]fps=$pfps,scale=360:-1,tile=6x${prow}:padding=4[ph];[c]select='$sel',scale=384:-1,tile=5x3:padding=4[bt]"
  ffmpeg -loglevel error -y -threads "$T" -i "$F" -filter_threads "$T" -filter_complex "$graph" \
    -map "[ct]" -frames:v 1 "$base.contact.png" -map "[ph]" -frames:v 1 "$base.phone.png" -map "[bt]" -fps_mode vfr -frames:v 1 "$base.beats.png" \
  || ffmpeg -loglevel error -y -threads "$T" -i "$F" -filter_threads "$T" -filter_complex "[0:v]split=2[a][b];[a]fps=$fps,scale=320:-1,tile=8x${rows}:padding=4:color=black[ct];[b]fps=$pfps,scale=360:-1,tile=6x${prow}:padding=4[ph]" \
    -map "[ct]" -frames:v 1 "$base.contact.png" -map "[ph]" -frames:v 1 "$base.phone.png"
else
  ffmpeg -loglevel error -y -threads "$T" -i "$F" -filter_threads "$T" -filter_complex "[0:v]split=2[a][b];[a]fps=$fps,scale=320:-1,tile=8x${rows}:padding=4:color=black[ct];[b]fps=$pfps,scale=360:-1,tile=6x${prow}:padding=4[ph]" \
    -map "[ct]" -frames:v 1 "$base.contact.png" -map "[ph]" -frames:v 1 "$base.phone.png"
fi
echo "review: $base.{contact,phone,beats,poster}.png"
