#!/bin/bash
# Resumable chunked render (900 frames per chunk, silent; audio is muxed in tools/assemble.sh).
# Usage: tools/render_chunks.sh EP07 8007 deliver/work/ep07 [chunk-index]
set -e
COMP=$1; TOTAL=$2; W=$(realpath -m "$3"); ONLY=$4; CH=900
mkdir -p "$W"; cd "$(dirname "$0")/../studio"
n=$(( (TOTAL + CH - 1) / CH ))
for ((i=0; i<n; i++)); do
  [ -n "$ONLY" ] && [ "$ONLY" != "$i" ] && continue
  out="$W/c$(printf %02d $i).mp4"; [ -s "$out" ] && continue
  a=$((i*CH)); b=$(( (i+1)*CH-1 )); [ $b -ge $TOTAL ] && b=$((TOTAL-1))
  npx remotion render src/index.ts "$COMP" "$W/tmp_$i.mp4" --frames=$a-$b --crf 14 --concurrency 3 --muted --log=error
  mv "$W/tmp_$i.mp4" "$out"; echo "chunk $i/$((n-1)) done"
  rm -rf /tmp/remotion-webpack-bundle-* 2>/dev/null || true
done
echo all-chunks-done
