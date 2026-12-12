#!/usr/bin/env bash
# append-clips.sh <film.mp4> <out.mp4> <black-seconds> <clip[@start-end]>...
# Appends clips after the film with a black gap. Any aspect ratio is fitted inside the film frame on black (portrait → pillarbox).
# Trim a clip with @start-end in seconds, e.g. clip-0.mp4@0-2 (first 2 s). Clips without audio get silence.
set -euo pipefail
FILM="$1"; OUT="$2"; GAP="$3"; shift 3
IFS=x read W H < <(ffprobe -v error -select_streams v:0 -show_entries stream=width,height -of csv=p=0:s=x "$FILM")
inputs=(-i "$FILM" -f lavfi -t "$GAP" -i "color=c=black:s=${W}x${H}:r=30" -f lavfi -t "$GAP" -i "anullsrc=r=48000:cl=stereo")
fc="[0:v]fps=30,format=yuv420p,setsar=1[v0];[0:a]aresample=48000,aformat=channel_layouts=stereo[a0];[1:v]format=yuv420p,setsar=1[v1];[2:a]aformat=channel_layouts=stereo[a1];"
seg="[v0][a0][v1][a1]"; k=3; n=2
for c in "$@"; do
  f="${c%@*}"; tr=""; [[ "$c" == *@* ]] && { r="${c#*@}"; tr="trim=start=${r%-*}:end=${r#*-},setpts=PTS-STARTPTS,"; atr="atrim=start=${r%-*}:end=${r#*-},asetpts=PTS-STARTPTS,"; } || atr=""
  d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$f")
  if ffprobe -v error -select_streams a -show_entries stream=index -of csv=p=0 "$f" | grep -q .; then inputs+=(-i "$f"); ai="[$k:a]"; vi="[$k:v:0]"; k=$((k+1))
  else inputs+=(-i "$f" -f lavfi -t "$d" -i "anullsrc=r=48000:cl=stereo"); vi="[$k:v:0]"; ai="[$((k+1)):a]"; k=$((k+2)); fi
  fc+="${vi}${tr}scale=${W}:${H}:force_original_aspect_ratio=decrease:flags=lanczos,pad=${W}:${H}:(ow-iw)/2:(oh-ih)/2:black,fps=30,format=yuv420p,setsar=1[v$n];${ai}${atr}aresample=48000,aformat=channel_layouts=stereo[a$n];"
  seg+="[v$n][a$n]"; n=$((n+1))
done
fc+="${seg}concat=n=$n:v=1:a=1[v][a]"
ffmpeg -loglevel error -y "${inputs[@]}" -filter_complex "$fc" -map "[v]" -map "[a]" -c:v libx264 -crf 16 -preset medium -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart "$OUT"
echo "$OUT $(ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT")s"
