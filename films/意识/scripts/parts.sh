#!/usr/bin/env bash
# 给手机看、也给剪映拼回去发布的分段：1080p，每段 ≤ 8MB（按这段多长算码率上限），切点放在章节或小节线上。
# 切点先取整到帧，按帧号切（trim），拼回去一帧不多一帧不少，声音和画面同一刀。
# 用法：bash scripts/parts.sh 输入.mp4 输出前缀
set -euo pipefail
in="$1"
pre="$2"
# 切点（秒）：A25 维度、A50 生命、A67 自我、B9 第二遍重拍、B25 修真、B42 一缕光
cuts=(0 51.014 104.153 140.283 176.367 210.384 246.514)
nf=$(ffprobe -v error -count_frames -select_streams v -show_entries stream=nb_read_frames -of csv=p=0 "$in")
for i in $(seq 0 $((${#cuts[@]} - 1))); do
  f0=$(python3 -c "print(round(${cuts[$i]} * 30))")
  if [ $((i + 1)) -lt ${#cuts[@]} ]; then f1=$(python3 -c "print(round(${cuts[$((i + 1))]} * 30))"); else f1=$nf; fi
  out="${pre}_$((i + 1)).mp4"
  # 7.4MB 的预算，扣掉 128k 的声音，剩下给画面
  vk=$(python3 -c "print(int(7.4 * 8 * 1000 * 30 / ($f1 - $f0) - 128))")
  ffmpeg -y -v error -i "$in" \
    -filter_complex "[0:v]trim=start_frame=$f0:end_frame=$f1,setpts=PTS-STARTPTS[v];[0:a]atrim=start=$(python3 -c "print($f0/30)"):end=$(python3 -c "print($f1/30)"),asetpts=PTS-STARTPTS[a]" \
    -map '[v]' -map '[a]' -c:v libx264 -preset slow -crf 20 -maxrate "${vk}k" -bufsize "$((vk * 2))k" -pix_fmt yuv420p \
    -c:a aac -b:a 128k -movflags +faststart "$out"
  echo "$out 帧 $f0–$((f1 - 1))  $(du -h "$out" | cut -f1)"
done
