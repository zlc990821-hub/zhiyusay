#!/usr/bin/env bash
# 给手机看的分段：720p，每段 ≤ 8MB，切点放在章节或小节线上。
# 用法：bash scripts/parts.sh 输入.mp4 输出前缀
set -euo pipefail
in="$1"
pre="$2"
# 切点（秒）：A25 维度、A50 生命、A67 自我、B9 第二遍重拍、B25 修真、B42 一缕光
cuts=(0 51.014 104.153 140.283 176.367 210.384 246.514 9999)
for i in $(seq 0 $((${#cuts[@]} - 2))); do
  a=${cuts[$i]}
  b=${cuts[$((i + 1))]}
  out="${pre}_$((i + 1)).mp4"
  ffmpeg -y -v error -ss "$a" -to "$b" -i "$in" -vf scale=1280:720 -c:v libx264 -preset slow -crf 27 \
    -maxrate 1000k -bufsize 2000k -pix_fmt yuv420p -c:a aac -b:a 96k -movflags +faststart "$out"
  echo "$out $(du -h "$out" | cut -f1)"
done
