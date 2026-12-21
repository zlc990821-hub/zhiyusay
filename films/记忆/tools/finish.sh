#!/bin/bash
# Concat rendered segments, master the BGM to -14 LUFS / -1.5 dBTP, mux, verify.
set -e
cd "$(dirname "$0")/.."
NAME="记忆"
EX=exports
DUR=159.7
printf "file 'seg0.mp4'\nfile 'seg1.mp4'\nfile 'seg2.mp4'\nfile 'seg3.mp4'\n" > $EX/concat.txt
ffmpeg -hide_banner -loglevel error -y -f concat -safe 0 -i $EX/concat.txt -c copy $EX/_video.mp4

# decode exactly as the beat analysis did (no encoder-delay offset), trim + fade tail
ffmpeg -hide_banner -loglevel error -y -i assets/audio/bgm.mp3 -map 0:a -ar 48000 -ac 2 $EX/_bgm.wav
BASE="atrim=0:$DUR,afade=t=out:st=$(python3 -c "print($DUR-1.6)"):d=1.6"
J=$(ffmpeg -hide_banner -i $EX/_bgm.wav -af "$BASE,loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json" -f null - 2>&1 | python3 -c "import sys,re,json; print(json.dumps(json.loads(re.search(r'\{[^{}]*\"input_i\"[^{}]*\}', sys.stdin.read()).group(0))))")
MI=$(echo $J | python3 -c "import sys,json; j=json.load(sys.stdin); print(f\"measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}\")")
ffmpeg -hide_banner -loglevel error -y -i $EX/_bgm.wav -af "$BASE,loudnorm=I=-14:TP=-1.5:LRA=11:$MI:linear=true" -ar 48000 $EX/_mix.wav

OUT="$EX/${NAME}-横屏16x9-BGM版.mp4"
ffmpeg -hide_banner -loglevel error -y -i $EX/_video.mp4 -i $EX/_mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 320k -shortest -movflags +faststart "$OUT"
ffprobe -v error -show_entries format=duration:stream=codec_type,width,height,r_frame_rate -of json "$OUT"
ffmpeg -hide_banner -i "$OUT" -af loudnorm=print_format=summary -f null - 2>&1 | grep -E "Input Integrated|Input True Peak"
ls -la "$OUT"
# 无歌版（在抖音里自己加歌时用）：同一段画面，不带声音
ffmpeg -hide_banner -loglevel error -y -i $EX/_video.mp4 -c:v copy -an -movflags +faststart "$EX/${NAME}-横屏16x9-无歌版.mp4"
