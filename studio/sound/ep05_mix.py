"""第 05 期「死亡」的声音：心电图的滴声和拉平的长音、BGM、少量音效、片尾。
时间点和画面共用同一套小节表（src/ep05/bars.ts），所以声音跟着画面走。
用法（在 studio/ 下）：python3 sound/ep05_mix.py out/ep05
输出：ep05_mix.wav（带 BGM）、ep05_nomusic.wav（不带 BGM，方便在抖音里换音乐库的曲子）
"""
import json, os, re, subprocess, sys, wave
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sfxlib import SR, Track, bell, bowl, bp, lib, shimmer, ts, whoosh  # noqa: E402

OUT = sys.argv[1] if len(sys.argv) > 1 else "out/ep05"
os.makedirs(OUT, exist_ok=True)
BARS = json.loads(re.search(r"=\s*(\[.*\])", open("src/ep05/bars.ts").read()).group(1))
PRE = 6.0
MUSIC = "media_src/ep05/Gymnopedie No 1 - Kevin MacLeod (CC BY 4.0).mp3"


def tb(bar, beat=0.0):
    total = bar - 1 + beat / 3
    i = max(0, int(np.floor(total)))
    f = total - i
    last = len(BARS) - 1
    s = BARS[i] if i <= last else BARS[last] + (i - last) * 2.334
    e = BARS[i + 1] if i + 1 <= last else s + 2.334
    return PRE + s + f * (e - s)


REF_S = tb(78)
OUTRO_S = REF_S + 6.5
TOTAL = OUTRO_S + 8.0
N = int(TOTAL * SR)


def tone(f, d, fade_in=0.004, fade_out=0.03):
    t = ts(d)
    env = np.clip(t / fade_in, 0, 1) * np.clip((d - t) / fade_out, 0, 1)
    return (0.75 * np.sin(2 * np.pi * f * t) + 0.18 * np.sin(2 * np.pi * 2 * f * t)) * env


def click(seed):
    r = np.random.default_rng(seed)
    t = ts(0.03)
    x = bp(r.standard_normal(len(t)), 1800, 5200) * np.exp(-t / 0.006)
    return x / (np.max(np.abs(x)) + 1e-9)


def pot(f0=290):
    # 敲瓦盆：低沉、很快收住
    return bell(f0, dur=1.0, decay=0.18, partials=(1, 1.48, 2.21, 3.1), bright=0.5)


fx = Track(TOTAL)
# 冷开场：四次心跳的「滴」，然后拉平的长音（与 Death.tsx 的 SPIKES 一致：写头经过 R 波的时刻）
for s in [0.55, 1.42, 2.36, 3.42]:
    fx.add(tone(960, 0.11), at=s, gain=0.30, wet=0.12)
fx.add(tone(960, 1.95, fade_in=0.01, fade_out=0.18), at=3.95, gain=0.26, wet=0.15)

# 标题：光点扫出「死亡」
fx.add(shimmer(2.2), at=tb(5) - 0.15, gain=0.16, wet=0.5)
# 放大镜
fx.add(lib("sparkle_touch"), at=tb(11), gain=0.12, wet=0.4)
# 1968：线往上挪，再被一支笔重新画一遍
fx.add(whoosh(0.9, 250, 1800), at=tb(19), gain=0.10, wet=0.4)
fx.add(lib("marker_line"), at=tb(20), gain=0.16, wet=0.25)
# 镜头推近脑
fx.add(whoosh(1.6, 180, 1200), at=tb(24) - 0.1, gain=0.10, wet=0.5)
# 脑的最后一亮
fx.add(lib("light_aura"), at=tb(27, 2), gain=0.22, wet=0.5)
fx.add(lib("sparkle_touch"), at=tb(30, 0.4), gain=0.10, wet=0.5)
# 明光
fx.add(bowl(196, 7.0), at=tb(35, 2), gain=0.16, wet=0.6)
# 拉回全景
fx.add(whoosh(1.4, 900, 200), at=tb(39), gain=0.09, wet=0.5)
# 灯一层一层地灭：每层一声很轻的「嗒」
F = 22
for f in range(F):
    at = tb(46) + ((F - 1 - f) / (F - 1)) * (tb(47, 2) - tb(46))
    fx.add(click(f), at=at, gain=0.05, pan=(f % 5 - 2) * 0.15, wet=0.3)
# 敲盆：52–53 小节每拍一下
for b in (52, 53):
    for k in range(3):
        fx.add(pot(), at=tb(b, k), gain=0.10 if k == 0 else 0.06, wet=0.35)
# 世界倒成一张纸
fx.add(whoosh(2.2, 140, 900), at=tb(59, 2), gain=0.12, wet=0.55)
# 球穿过平面
fx.add(bowl(146.8, 6.0), at=tb(62, 1), gain=0.10, wet=0.6)
fx.add(shimmer(2.0), at=tb(64), gain=0.07, wet=0.6)
# 人魂那一点
fx.add(lib("sparkle_touch"), at=tb(70), gain=0.08, wet=0.5)
# 剥掉：一切散去
fx.add(shimmer(2.6), at=tb(74, 0.6), gain=0.09, wet=0.6)
# 最后一盏灯
fx.add(bell(784, 3.5, decay=1.2), at=tb(75, 1), gain=0.07, wet=0.6)

fxs = fx.render(rev_seconds=2.4)


def read_any(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64).reshape(-1, 2)


music = np.zeros((N, 2))
m = read_any(MUSIC)
i0 = int(PRE * SR)
n = min(len(m), N - i0)
music[i0: i0 + n] = m[:n]
t = np.arange(N) / SR
music *= np.clip((OUTRO_S + 0.6 - t) / 0.9, 0, 1)[:, None]

outro = np.zeros((N, 2))
o = read_any("out/brand_outro.wav")
j0 = int(OUTRO_S * SR)
outro[j0: j0 + min(len(o), N - j0)] = o[: N - j0]

full = music * 1.0 + fxs * 1.0 + outro * 0.55
nom = fxs * 1.0 + outro * 0.55


def write(path, x):
    data = (np.clip(x, -1, 1) * 32767).astype(np.int16)
    with wave.open(path, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(data.tobytes())


def lufs(path):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", path, "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr
    return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", r)[-1])


def limit(x, ceil_db=-1.5):
    c = 10 ** (ceil_db / 20)
    return np.where(np.abs(x) <= c * 0.8, x, np.sign(x) * (c * 0.8 + (c * 0.2) * np.tanh((np.abs(x) - c * 0.8) / (c * 0.2))))


peak = np.max(np.abs(full))
tmp = os.path.join(OUT, "_tmp.wav")
write(tmp, full / peak * 0.5)
gain = 10 ** ((-16.0 - lufs(tmp)) / 20) * 0.5 / peak
write(os.path.join(OUT, "ep05_mix.wav"), limit(full * gain))
write(os.path.join(OUT, "ep05_nomusic.wav"), limit(nom * gain))
os.remove(tmp)
print("total", round(TOTAL, 2), "gain_db", round(20 * np.log10(gain), 1), "loudness", lufs(os.path.join(OUT, "ep05_mix.wav")))
