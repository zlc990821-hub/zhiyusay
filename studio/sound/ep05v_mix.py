"""第 05 期「死亡」vibe 版（无配音）的声音：BGM + 跟着画面走的音效 + 片尾。
时间点来自画面同一张时间表（src/ep05v/cues.ts → tools/ep05v_times.ts），所以声音和画面对得上。
用法（在 studio/ 下）：python3 sound/ep05v_mix.py out/ep05v
输出：ep05v_mix.wav（带 BGM）、ep05v_nomusic.wav（不带 BGM，方便在抖音里换音乐库的曲子）
"""
import json, os, re, subprocess, sys, wave
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sfxlib import SR, Track, bell, bowl, bp, lib, riser, shimmer, thump, tinkles, ts, whoosh  # noqa: E402

OUT = sys.argv[1] if len(sys.argv) > 1 else "out/ep05v"
os.makedirs(OUT, exist_ok=True)
J = json.loads(subprocess.run("npx esbuild tools/ep05v_times.ts --bundle --platform=node --log-level=error | node",
                              shell=True, capture_output=True, text=True, check=True).stdout)
S, E, BARS, BEAT = J["S"], J["E"], J["bars"], J["BEAT"]
PRE, OUTRO_S, TOTAL = J["PRE"], J["OUTRO_S"], J["TOTAL"]
N = int(TOTAL * SR)
MUSIC = "media_src/ep05/Gymnopedie No 1 - Kevin MacLeod (CC BY 4.0).mp3"


def tb(bar, beat=0.0):
    i = bar - 1
    return BARS[i] + beat / 3 * (BARS[i + 1] - BARS[i])


BEATS = [tb(b, k) for b in range(1, 80) for k in range(3)]

# 画面里的几个关键时刻（与 Vibe.tsx 一致）
T_FLAT = S["v1a"] + 2.6
T_VENT = S["v1b"] + 0.4
T_LINE_UP = S["v1d"] + 0.5
T_AR = S["v2b"] + 1.1
T_G = S["v2c"] + 0.5


def tone(f, d, fade_in=0.004, fade_out=0.03):
    t = ts(d)
    env = np.clip(t / fade_in, 0, 1) * np.clip((d - t) / fade_out, 0, 1)
    return (0.75 * np.sin(2 * np.pi * f * t) + 0.18 * np.sin(2 * np.pi * 2 * f * t)) * env


def heart():
    a = thump(0.35, f0=75, f1=42, decay=0.07)
    b = thump(0.35, f0=68, f1=40, decay=0.06)
    y = np.zeros(len(a) + int(0.2 * SR))
    y[: len(a)] += a
    y[int(0.2 * SR): int(0.2 * SR) + len(b)] += b * 0.6
    return y


def click(seed, lo=1800, hi=5200, d=0.006):
    r = np.random.default_rng(seed)
    t = ts(0.03)
    x = bp(r.standard_normal(len(t)), lo, hi) * np.exp(-t / d)
    return x / (np.max(np.abs(x)) + 1e-9)


def wood(seed):
    # 竹简落下：短促的木头声
    b = bell(620 + 40 * (seed % 3), dur=0.25, decay=0.05, partials=(1, 2.7), bright=0.3) * 0.5
    c = click(seed, 500, 1900, 0.012)
    b[: len(c)] += c * 0.7
    return b


def pot(f0=290):
    return bell(f0, dur=1.0, decay=0.18, partials=(1, 1.48, 2.21, 3.1), bright=0.5)


fx = Track(TOTAL)

# ---------- 开场：细胞组成的手，心跳，计数 ----------
hb = [k * 60 / 72 for k in range(5) if k * 60 / 72 < tb(1)] + [x for x in BEATS if tb(1) <= x < tb(4)]
for x in hb:
    fx.add(heart(), at=x - 0.02, gain=0.24, wet=0.1)
fx.add(lib("tick_counter", seconds=2.2), at=0.3, gain=0.05, wet=0.1)
# 细胞汇成一点光
fx.add(whoosh(2.0, 1800, 260), at=tb(4) + 0.1, gain=0.08, wet=0.5)
fx.add(lib("sparkle_touch"), at=tb(4, 2.4), gain=0.10, wet=0.5)
# 标题：光扫出「死亡」
fx.add(shimmer(2.2), at=tb(5) - 0.15, gain=0.15, wet=0.5)

# ---------- 视角一：医学 ----------
for x in BEATS:
    if S["v1a"] - 0.2 <= x <= S["v2a"] + 0.4 and not (T_FLAT < x < T_VENT):
        fx.add(tone(960, 0.09), at=x, gain=0.075, wet=0.12)
fx.add(tone(960, T_VENT - T_FLAT - 0.15, fade_in=0.01, fade_out=0.25), at=T_FLAT + 0.05, gain=0.07, wet=0.15)
t = T_VENT
while t < S["v2a"] + 0.4:
    fx.add(whoosh(1.7, 160, 650, q=0.8), at=t, gain=0.05, wet=0.3)
    fx.add(whoosh(1.9, 600, 170, q=0.8), at=t + 2.0, gain=0.04, wet=0.3)
    t += 2 * 2.334
fx.add(lib("paper_slide"), at=S["v1c"] + 0.1, gain=0.16, wet=0.2)
fx.add(thump(0.6, 90, 50, 0.12), at=S["v1c"] + 1.2, gain=0.20, wet=0.25)
fx.add(whoosh(0.9, 250, 1800), at=T_LINE_UP, gain=0.08, wet=0.4)
fx.add(lib("marker_line"), at=S["v1e"] + 0.2, gain=0.14, wet=0.25)

# ---------- 视角二：脑科学 ----------
fx.add(whoosh(1.6, 180, 1200), at=S["v2a"] - 0.1, gain=0.10, wet=0.5)
for x in BEATS:
    if S["v2b"] + 0.2 <= x < T_AR:
        fx.add(tone(960, 0.09), at=x, gain=0.06, wet=0.12)
fx.add(tone(960, 1.8, fade_in=0.01, fade_out=0.9), at=T_AR, gain=0.06, wet=0.15)
fx.add(riser(1.2, 200, 900), at=T_G - 1.1, gain=0.05, wet=0.4)
fx.add(lib("light_aura"), at=T_G, gain=0.20, wet=0.5)
fx.add(lib("tick_counter", seconds=1.6), at=S["v2c"] + 0.3, gain=0.04, wet=0.1)
for k in (0, 2):
    fx.add(lib("sparkle_touch"), at=S["v2d"] + 0.8 + k * 0.25, gain=0.08, pan=-0.3 + k * 0.2, wet=0.5)
fx.add(bowl(196, 7.0), at=S["v2f"] + 0.2, gain=0.15, wet=0.6)
fx.add(lib("paper_slide"), at=S["q1"] - 0.1, gain=0.12, wet=0.25)
fx.add(whoosh(1.2, 700, 250), at=S["v2g"] - 0.2, gain=0.06, wet=0.4)

# ---------- 视角三：分子生物学 ----------
fx.add(tinkles(1.6, n=40, seed=31, fmin=2500, fmax=6000), at=S["v3a"] + 0.2, gain=0.06, wet=0.4)
fx.add(lib("clock_tick", seconds=E["v3c"] - S["v3b"] - 0.4), at=S["v3b"] - 0.2, gain=0.07, wet=0.15)
fx.add(lib("sparkle_touch"), at=E["v3c"] - 1.2, gain=0.09, wet=0.5)
fx.add(whoosh(1.4, 300, 1600), at=S["v3d"] + 0.1, gain=0.09, wet=0.45)
# 拉开：路的全貌
fx.add(lib("whoosh_tunnel"), at=S["w1"] + 0.3, gain=0.07, wet=0.5)

# ---------- 第 44 小节旋律回来：视角四 ----------
fx.add(shimmer(2.4, base=660, seed=12), at=S["v4a"] - 0.1, gain=0.12, wet=0.6)
fx.add(bell(784, 3.0, decay=1.1), at=S["v4a"], gain=0.05, wet=0.6)
# 指缝的细胞一颗颗死去、变成叶子落下
fx.add(tinkles(3.0, n=50, seed=41, fmin=1800, fmax=4200), at=S["v4c"] + 0.3, gain=0.05, wet=0.5)
fx.add(whoosh(3.0, 900, 300, q=0.7), at=S["v4c"] + 0.8, gain=0.05, wet=0.5)
fx.add(lib("paper_slide"), at=S["v4d"] - 0.1, gain=0.14, wet=0.2)
fx.add(thump(0.6, 90, 50, 0.12), at=S["v4d"] + 0.7, gain=0.18, wet=0.25)
fx.add(lib("sparkle_sweep"), at=S["v4d"] + 1.2, gain=0.06, wet=0.5)
# 大人的手、3300 亿
fx.add(lib("tick_counter", seconds=1.2), at=S["v4e"] + 0.4, gain=0.05, wet=0.1)

# ---------- 视角五：庄子与物理 ----------
fx.add(shimmer(3.0, base=990, seed=17), at=S["v5a"] + 0.2, gain=0.08, wet=0.6)
for j in range(4):
    fx.add(pot(), at=S["v5b"] + 0.4 + j * BEAT, gain=0.12 if j == 0 else 0.08, wet=0.35)
for k in range(4):
    fx.add(wood(k), at=S["q2"] + 0.2 + k * 0.3, gain=0.10, pan=0.25 - k * 0.15, wet=0.25)
fx.add(shimmer(2.6, base=740, seed=21), at=S["v5c"] - 0.1, gain=0.09, wet=0.6)
for k, d in enumerate((0.5, 0.95, 1.4)):
    fx.add(lib("sparkle_touch"), at=S["v5c"] + d + 1.5, gain=0.06, pan=-0.2 + 0.2 * k, wet=0.5)
fx.add(lib("whoosh_air"), at=S["v5d"] + 0.2, gain=0.07, wet=0.5)

# ---------- 视角六：心理学 ----------
fx.add(lib("paper_slide"), at=S["v6b"] + 0.2, gain=0.12, pan=-0.3, wet=0.2)
fx.add(lib("paper_slide"), at=S["v6b"] + 0.5, gain=0.10, pan=0.3, wet=0.2)
fx.add(lib("pencil_write", seconds=2.2), at=S["v6b"] + 1.1, gain=0.10, pan=-0.3, wet=0.15)
fx.add(riser(1.5, 160, 520), at=S["v6c"] + 0.3, gain=0.05, wet=0.3)
fx.add(lib("tick_counter", seconds=1.4), at=S["v6c"] + 0.4, gain=0.05, wet=0.1)
fx.add(thump(0.8, 70, 40, 0.18), at=S["v6c"] + 1.8, gain=0.22, wet=0.25)
fx.add(whoosh(2.0, 900, 120, q=0.8), at=S["v6d"], gain=0.07, wet=0.5)

# ---------- 视角七：维度 ----------
for k in range(6):
    fx.add(lib("paper_slice"), at=S["v7a"] + 0.4 + k * 0.46, gain=0.04 + 0.006 * k, pan=(-1) ** k * 0.2, wet=0.4)
fx.add(bell(1046, 2.5, decay=0.9), at=S["v7b"] + 0.2, gain=0.05, wet=0.6)
fx.add(bowl(146.8, 6.0), at=S["v7c"], gain=0.11, wet=0.6)
fx.add(shimmer(2.0), at=E["v7c"], gain=0.06, wet=0.6)
fx.add(shimmer(2.8, base=660, seed=23), at=S["v7e"] + 0.4, gain=0.07, wet=0.6)
for k in range(5):
    fx.add(bell(1318 + 180 * (k % 3), 1.4, decay=0.4), at=S["v7f"] + 0.3 + k * 0.85, gain=0.025, pan=(-1) ** k * 0.4, wet=0.6)
fx.add(bell(784, 4.0, decay=1.4), at=S["v7g"], gain=0.07, wet=0.6)

fxs = fx.render(rev_seconds=2.4)


def read_any(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64).reshape(-1, 2)


music = np.zeros((N, 2))
m = read_any(MUSIC)
i0 = int(PRE * SR)
n = min(len(m), N - i0)
music[i0: i0 + n] = m[:n]
tt = np.arange(N) / SR
music *= np.clip((OUTRO_S + 0.6 - tt) / 1.2, 0, 1)[:, None]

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
write(os.path.join(OUT, "ep05v_mix.wav"), limit(full * gain))
write(os.path.join(OUT, "ep05v_nomusic.wav"), limit(nom * gain))
os.remove(tmp)
print("total", round(TOTAL, 2), "gain_db", round(20 * np.log10(gain), 1), "loudness", lufs(os.path.join(OUT, "ep05v_mix.wav")))
