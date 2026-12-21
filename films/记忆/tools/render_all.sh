#!/bin/bash
# Render the film in 4 segments at 30 fps, then concat. Usage: tools/render_all.sh [seg indices...]
cd "$(dirname "$0")/.."
SEGS=("0 40" "40 80" "80 120" "120 159.7")
IDX=("$@"); [ ${#IDX[@]} -eq 0 ] && IDX=(0 1 2 3)
for k in "${IDX[@]}"; do
  set -- ${SEGS[$k]}
  node tools/render.mjs --fps 30 --start $1 --end $2 --out exports/seg$k.mp4 || exit 1
done
echo ALLDONE
