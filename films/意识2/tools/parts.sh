#!/bin/bash
# 给手机看的分段：1080p，每段 ≤ 8MB，按帧切在段落的小节线上（第 15、28、43、57 小节），剪映里按顺序拼回一帧不差。
# 用法：bash tools/parts.sh 输入.mp4 输出前缀
set -euo pipefail
in="$1"; pre="$2"
nf=$(ffprobe -v error -count_frames -select_streams v -show_entries stream=nb_read_frames -of csv=p=0 "$in")
has_a=$(ffprobe -v error -select_streams a -show_entries stream=index -of csv=p=0 "$in" | head -1)
bar() { python3 -c "print(round((0.44 + (3 + 4 * $1) * 60 / 112.91) * 30))"; }
cuts=(0 $(bar 15) $(bar 28) $(bar 43) $(bar 57) $nf)
for i in $(seq 0 $((${#cuts[@]} - 2))); do
  f0=${cuts[$i]}; f1=${cuts[$((i + 1))]}; out="${pre}_$((i + 1)).mp4"
  vk=$(python3 -c "print(int(7.4 * 8 * 1000 * 30 / ($f1 - $f0) - 128))")
  if [ -n "$has_a" ]; then
    a0=$(python3 -c "print($f0/30)"); a1=$(python3 -c "print($f1/30)")
    ffmpeg -y -v error -i "$in" -filter_complex "[0:v]trim=start_frame=$f0:end_frame=$f1,setpts=PTS-STARTPTS[v];[0:a]atrim=start=$a0:end=$a1,asetpts=PTS-STARTPTS[a]" \
      -map '[v]' -map '[a]' -c:v libx264 -preset slow -crf 20 -maxrate "${vk}k" -bufsize "$((vk * 2))k" -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart "$out"
  else
    ffmpeg -y -v error -i "$in" -vf "trim=start_frame=$f0:end_frame=$f1,setpts=PTS-STARTPTS" \
      -c:v libx264 -preset slow -crf 20 -maxrate "${vk}k" -bufsize "$((vk * 2))k" -pix_fmt yuv420p -an -movflags +faststart "$out"
  fi
  echo "$out 帧 $f0–$((f1 - 1))  $(stat -c %s "$out") 字节"
done
