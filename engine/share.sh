#!/usr/bin/env bash
# share.sh film.mp4 [outdir=out/share] — compressed 1080p copy under ~25 MB for chat/email (2-pass to a target bitrate; 2 threads so the
# single service instance keeps CPU for requests: MV_FFMPEG_THREADS)
set -euo pipefail; F="$1"; O="${2:-out/share}"; mkdir -p "$O"; n=$(basename "${F%.*}")
dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$F")
vb=$(python3 -c "print(int((24*8*1024)/$dur - 128))")k
cd "$O"; ffmpeg -loglevel error -y -i "$F" -c:v libx264 -preset medium -threads ${MV_FFMPEG_THREADS:-2} -b:v $vb -pass 1 -an -f mp4 /dev/null
ffmpeg -loglevel error -y -i "$F" -c:v libx264 -preset medium -threads ${MV_FFMPEG_THREADS:-2} -b:v $vb -pass 2 -c:a aac -b:a 128k -movflags +faststart "$n.mp4"; rm -f ffmpeg2pass-0.log*
ls -la "$n.mp4"
