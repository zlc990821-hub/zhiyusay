"""找 BGM 的小节线，写成 src/<期>/bars.ts，让画面和字幕卡在小节上。

用法（librosa 在 /root/ttsenv 里）：
  /root/ttsenv/bin/python tools/ep05_bgm_grid.py 音乐.mp3 src/ep05/bars.ts --bpm 77 --meter 3

做法：
- librosa 节拍检测，start_bpm 给个大概值，tightness 调高，让拍子稳定（钢琴曲起伏小，默认参数会漏拍）。
- 每三拍（或 meter 拍）一小节。第几拍是重拍：看 40–200Hz 低音在每拍上的起音强度，三个相位里最强的那个就是小节第一拍。
- 节拍检测在曲尾停了就按平均小节长往后补。
- 同时打印每小节的响度和高音占比，用来看旋律什么时候进、哪里是高点。
"""
import argparse
import numpy as np
import librosa

ap = argparse.ArgumentParser()
ap.add_argument("audio")
ap.add_argument("out")
ap.add_argument("--bpm", type=float, default=77)
ap.add_argument("--meter", type=int, default=3)
ap.add_argument("--nbars", type=int, default=80)
a = ap.parse_args()

y, sr = librosa.load(a.audio, sr=22050, mono=True)
hop = 256
oenv = librosa.onset.onset_strength(y=y, sr=sr, hop_length=hop)
tempo, beats = librosa.beat.beat_track(onset_envelope=oenv, sr=sr, hop_length=hop, start_bpm=a.bpm, tightness=400)
bt = librosa.frames_to_time(beats, sr=sr, hop_length=hop)
tempo = float(np.atleast_1d(tempo)[0])
print(f"tempo {tempo:.2f} BPM, {len(bt)} beats")

S = np.abs(librosa.stft(y, n_fft=4096, hop_length=hop))
fr = librosa.fft_frequencies(sr=sr, n_fft=4096)
low = S[(fr > 40) & (fr < 200)].sum(0)
lowd = np.maximum(0, np.diff(low, prepend=low[0]))
vals = np.array([lowd[max(0, b - 3):b + 6].max() for b in beats])
vals /= vals.max()
m = a.meter
phase_score = [vals[p::m].mean() for p in range(m)]
ph = int(np.argmax(phase_score))
print("downbeat phase scores", np.round(phase_score, 3), "-> phase", ph)

down = bt[ph::m]
B = m * 60 / tempo
bars = list(down[: a.nbars])
while len(bars) < a.nbars:
    bars.append(bars[-1] + B)

on = librosa.onset.onset_detect(onset_envelope=oenv, sr=sr, hop_length=hop, units="time")
for i, s in enumerate(bars):
    e = bars[i + 1] if i + 1 < len(bars) else s + B
    seg = y[int(s * sr):int(e * sr)]
    if len(seg) == 0:
        break
    db = 20 * np.log10(np.sqrt(np.mean(seg ** 2)) + 1e-9)
    Sp = np.abs(np.fft.rfft(seg * np.hanning(len(seg))))
    f = np.fft.rfftfreq(len(seg), 1 / sr)
    hi = Sp[(f > 600) & (f < 2000)].sum() / (Sp[(f > 60) & (f < 2000)].sum() + 1e-9)
    n = int(np.sum((on >= s - 0.05) & (on < e - 0.05)))
    print(f"bar{i + 1:3d} {s:7.2f}s {db:6.1f}dB onsets{n:2d} hi{hi:.2f} " + "#" * int(max(0, db + 45)))

with open(a.out, "w") as fh:
    fh.write(f"// BGM 每小节起点，单位秒（音乐时间）。由 tools/ep05_bgm_grid.py 生成（{tempo:.2f} BPM，{m}/4）。\n")
    fh.write("export const BARS: number[] = [" + ", ".join(f"{x:.3f}".rstrip("0").rstrip(".") for x in bars) + "];\n")
print("wrote", a.out)
