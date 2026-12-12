#!/bin/bash
# Join rendered chunks, mux the mix, encode deliverables (two-pass x264).
#   <EP>_1080p.mp4 (1000k) · <EP>_720p.mp4 (620k) · <EP>_partN.mp4 (1080p 1050k, cut at the given seconds)
# Usage: tools/assemble.sh EP07 deliver/work/ep07 episodes/EP07_梦/audio/mix.wav deliver 65.39 148.47 214.35
set -e
EP=$1; W=$(realpath "$2"); MIX=$(realpath "$3"); OUT=$(realpath -m "$4"); shift 4; CUTS=("$@")
mkdir -p "$OUT"; cd "$W"
ls c*.mp4 | sort | sed "s/^/file '/; s/$/'/" > list.txt
ffmpeg -y -hide_banner -loglevel error -f concat -safe 0 -i list.txt -c copy full.mp4
DUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 full.mp4)
enc() { # in-seek dur size vbitrate out
  local ss=$1 d=$2 size=$3 vb=$4 o=$5
  for pass in 1 2; do
    if [ $pass = 1 ]; then A=(-an -f null /dev/null); else A=(-map 0:v -map 1:a -c:a aac -b:a 128k -ar 48000 -movflags +faststart "$o"); fi
    ffmpeg -y -hide_banner -loglevel error -ss "$ss" -t "$d" -i full.mp4 -ss "$ss" -t "$d" -i "$MIX" \
      -vf "scale=$size:flags=lanczos,format=yuv420p" -c:v libx264 -preset slow -b:v "$vb" -maxrate $(( ${vb%k} * 2 ))k -bufsize $(( ${vb%k} * 4 ))k \
      -pass $pass -passlogfile "pl_$(basename "$o")" "${A[@]}"
  done
  rm -f pl_*; echo "$(basename "$o") $(du -m "$o" | cut -f1)MB"
}
enc 0 "$DUR" 1920:1080 1000k "$OUT/${EP}_1080p.mp4"
enc 0 "$DUR" 1280:720 620k "$OUT/${EP}_720p.mp4"
B=(0 "${CUTS[@]}" "$DUR")
for ((i=0; i<${#B[@]}-1; i++)); do
  d=$(python3 -c "print(${B[$((i+1))]} - ${B[$i]})")
  enc "${B[$i]}" "$d" 1920:1080 1050k "$OUT/${EP}_part$((i+1)).mp4"
done
