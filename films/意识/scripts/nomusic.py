"""发布版的声音：只有音效，没有歌（霓虹兔有版权，用户在抖音音乐库里自己加）。
音效的响度跟带歌那一版完全一样：量出 master.py 给整片加了多少增益，同样的增益加到 out/score_sfx.wav 上。
用法：python3 scripts/nomusic.py → public/audio_nomusic.wav
"""
import json
import os
import re
import subprocess


def lufs(path):
    r = subprocess.run(["ffmpeg", "-nostats", "-i", path, "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True)
    return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", r.stderr)[-1])


info = json.load(open("out/score_info.json")) if os.path.exists("out/score_info.json") else {"song": True}
# 没有歌的那次（score.py 找不到歌）：score_sfx.wav 已经是发布音量，不再加增益
gain = lufs("public/audio.wav") - lufs("out/score.wav") if info["song"] else 0.0
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", "out/score_sfx.wav", "-af", f"volume={gain:.2f}dB,aresample=48000",
                "-ar", "48000", "-c:a", "pcm_s16le", "public/audio_nomusic.wav"], check=True)
print(f"无歌版声音：public/audio_nomusic.wav（增益 {gain:+.2f} dB，和带歌版一致）")
