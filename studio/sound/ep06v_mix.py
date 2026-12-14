"""第 06 期「意识」vibe 版（无配音）的声音：BGM + 跟着画面走的音效 + 片尾。
时间点来自画面同一张时间表（src/ep06v/cues.ts → tools/ep06v_times.ts），所以声音和画面对得上。
BGM 是霓虹兔《Vibe知识大赏》，有版权：带 BGM 的版本只给用户预览节奏；发布用不带 BGM 的版本，在抖音里从音乐库加这首歌。
用法（在 studio/ 下）：python3 sound/ep06v_mix.py out/ep06v
输出：ep06v_mix.wav（带 BGM，预览用）、ep06v_nomusic.wav（不带 BGM，发布用）
"""
import json, os, re, subprocess, sys, wave
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sfxlib import SR, Track, bell, bowl, bp, lib, noise, riser, shimmer, smooth, soft_tone, strike, thump, tinkles, ts, whoosh, projector  # noqa: E402

OUT = sys.argv[1] if len(sys.argv) > 1 else "out/ep06v"
os.makedirs(OUT, exist_ok=True)
J = json.loads(subprocess.run("npx esbuild tools/ep06v_times.ts --bundle --platform=node --log-level=error | node",
                              shell=True, capture_output=True, text=True, check=True).stdout)
S, E, BARS, BEAT = J["S"], J["E"], J["bars"], J["BEAT"]
PRE, OUTRO_S, TOTAL, REF_S = J["PRE"], J["OUTRO_S"], J["TOTAL"], J["REF_S"]
N = int(TOTAL * SR)
MUSIC = "media_src/ep06/霓虹兔 - Vibe知识大赏.mp3"


def tb(bar, beat=0.0):
    i = bar - 1
    return BARS[i] + beat / 4 * (BARS[i + 1] - BARS[i])


# 画面里的关键时刻（与 Vibe.tsx 一致）
CUT_T = S["n10"] + 0.9
SEVEN_T = [S["b2"] + 0.1 + k * 0.62 for k in range(4)] + [S["b3"] + (k - 4) * 0.27 for k in range(4, 7)]
CROSS_T = [S["b3"] + 0.9 + k * 0.266 for k in range(7)]


def click(seed, lo=1800, hi=5200, d=0.006):
    r = np.random.default_rng(seed)
    t = ts(0.03)
    x = bp(r.standard_normal(len(t)), lo, hi) * np.exp(-t / d)
    return x / (np.max(np.abs(x)) + 1e-9)


def stamp():
    # 盖章：一下闷响加一点纸声
    a = thump(0.35, f0=140, f1=70, decay=0.05)
    c = click(7, 600, 3000, 0.01)
    a[: len(c)] += c * 0.5
    return a


def clink(f=2100):
    # 酒瓶碰在一起
    return bell(f, dur=0.6, decay=0.12, partials=(1, 2.32, 4.1), bright=0.6)


def ping(f):
    # 声呐一样的一声：找
    return bell(f, dur=1.4, decay=0.35, partials=(1, 2.0), bright=0.4)


def spin_up(dur, f0=40, f1=320):
    # 灯条越转越快：嗡声的音高一路往上
    t = ts(dur)
    f = f0 + (f1 - f0) * (t / dur) ** 1.6
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = 0.6 * np.sin(ph) + 0.25 * np.sin(2 * ph) + 0.12 * np.sign(np.sin(ph)) * 0.5
    env = np.clip(t / 0.4, 0, 1) * np.clip((dur - t) / 0.6, 0, 1) ** 0.7
    return x * env


def hum(dur, f=73.4):
    # 高维球：低沉、在抖的嗡
    t = ts(dur)
    trem = 0.7 + 0.3 * np.sin(2 * np.pi * 7.5 * t)
    x = (0.6 * np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * 2.01 * f * t) + 0.15 * np.sin(2 * np.pi * 3.02 * f * t)) * trem
    env = np.clip(t / 0.8, 0, 1) * np.clip((dur - t) / 1.2, 0, 1)
    return x * env


def water(dur, seed=3):
    # 河水：带通噪声，慢慢起伏
    r = np.random.default_rng(seed)
    t = ts(dur)
    x = bp(r.standard_normal(len(t)), 350, 2400)
    mod = 0.55 + 0.45 * smooth(np.interp(t, np.linspace(0, dur, int(dur * 3) + 2), r.random(int(dur * 3) + 2)))
    env = np.clip(t / 1.2, 0, 1) * np.clip((dur - t) / 1.5, 0, 1)
    x = x * mod * env
    return x / (np.max(np.abs(x)) + 1e-9)


fx = Track(TOTAL)

# ---------- 片头：睡着、醒来、它去了哪里 ----------
fx.add(lib("clock_tick", seconds=2.4), at=0.3, gain=0.10, wet=0.15)
fx.add(whoosh(1.3, 900, 180, q=0.8), at=2.6, gain=0.12, wet=0.5)
fx.add(soft_tone(98, 3.4, attack=0.8, release=1.2), at=3.0, gain=0.10, wet=0.5)
fx.add(lib("light_aura"), at=S["h3"] - 0.05, gain=0.30, wet=0.4)
fx.add(bell(880, 2.0, decay=0.7), at=S["h3"], gain=0.07, wet=0.6)
for k in range(3):
    fx.add(ping(1318), at=S["h4"] + 0.1 + k * 0.5, gain=0.07 * (1 - 0.25 * k), pan=(-0.3, 0.3, 0)[k], wet=0.6)
fx.add(whoosh(1.8, 300, 1400), at=S["h5"] + 0.2, gain=0.10, wet=0.5)
fx.add(shimmer(2.2), at=S["title"] - 0.15, gain=0.20, wet=0.5)

# ---------- 视角一：赌约 ----------
fx.add(lib("paper_slide"), at=S["n1"], gain=0.22, pan=-0.4, wet=0.2)
fx.add(lib("paper_slide"), at=S["n1"] + 0.25, gain=0.20, pan=0.4, wet=0.2)
fx.add(lib("pen_write", seconds=0.6), at=S["n2"] + 0.3, gain=0.14, pan=-0.3, wet=0.15)
fx.add(lib("pen_write", seconds=0.6), at=S["n2"] + 1.0, gain=0.14, pan=0.3, wet=0.15)
fx.add(thump(0.6, 95, 50, 0.1), at=S["n3"] + 0.42, gain=0.35, wet=0.2)
fx.add(clink(2100), at=S["n3"] + 0.45, gain=0.10, wet=0.3)
fx.add(clink(2480), at=S["n3"] + 0.62, gain=0.07, wet=0.3)
# 神经元：860 亿
fx.add(tinkles(1.7, n=46, seed=61, fmin=2600, fmax=7000), at=S["n4"] + 0.1, gain=0.10, wet=0.4)
fx.add(lib("tick_counter", seconds=1.7), at=S["n4"] + 0.1, gain=0.09, wet=0.1)
fx.add(lib("sweep_small"), at=S["n5"] + 0.1, gain=0.16, wet=0.3)
# 小脑掉下去
fx.add(whoosh(1.4, 1400, 160, q=0.8), at=S["n6"] + 0.2, gain=0.14, wet=0.4)
fx.add(tinkles(1.2, n=30, seed=63, fmin=1200, fmax=3200), at=S["n6"] + 0.3, gain=0.07, wet=0.4)
fx.add(lib("paper_slide"), at=S["n6"] + 0.1, gain=0.16, pan=0.4, wet=0.2)
fx.add(lib("sparkle_touch"), at=S["n7"] - 0.15, gain=0.16, wet=0.5)
for k in range(3):
    fx.add(lib("pop_dry"), at=S["n7"] + k * 0.4, gain=0.08, pan=0.4, wet=0.2)
# 笛卡尔、松果体
fx.add(lib("paper_slide"), at=S["n8"] + 0.15, gain=0.18, pan=0.4, wet=0.2)
fx.add(stamp(), at=S["n8"] + 1.0, gain=0.35, pan=0.4, wet=0.2)
fx.add(lib("marker_line"), at=S["n9"] + 0.3, gain=0.14, pan=0.4, wet=0.25)
fx.add(bell(660, 2.0, decay=0.8), at=S["n9"] + 1.2, gain=0.05, wet=0.6)
# 裂脑
fx.add(whoosh(1.0, 250, 1500), at=S["n10"] - 0.1, gain=0.10, wet=0.4)
fx.add(lib("paper_slice"), at=CUT_T, gain=0.30, wet=0.3)
fx.add(tinkles(0.9, n=20, seed=65, fmin=1800, fmax=4800), at=CUT_T + 0.2, gain=0.06, wet=0.4)
fx.add(lib("pop_dry"), at=S["n11"] + 0.25, gain=0.12, pan=-0.2, wet=0.2)
fx.add(whoosh(0.8, 500, 2200), at=S["n11"] + 0.4, gain=0.07, pan=0.3, wet=0.4)
fx.add(lib("pop_long"), at=S["n11"] + 1.3, gain=0.12, pan=-0.5, wet=0.2)
fx.add(lib("reveal_ding"), at=S["n12"] + 0.6, gain=0.18, pan=-0.5, wet=0.4)
fx.add(lib("sparkle_touch"), at=S["n13"] + 0.1, gain=0.10, pan=-0.4, wet=0.5)
fx.add(lib("sparkle_touch"), at=S["n13"] + 0.37, gain=0.10, pan=0.4, wet=0.5)
# 2023 认输、2025 对决
fx.add(lib("paper_slide"), at=S["n14"] - 0.2, gain=0.18, pan=-0.4, wet=0.2)
fx.add(lib("paper_slide"), at=S["n14"] - 0.1, gain=0.16, pan=0.4, wet=0.2)
fx.add(stamp(), at=S["n14"] + 0.9, gain=0.40, pan=-0.4, wet=0.2)
fx.add(lib("whoosh_air"), at=S["n14"] + 1.4, gain=0.12, wet=0.3)
fx.add(clink(2300), at=S["n14"] + 2.35, gain=0.09, pan=0.4, wet=0.3)
fx.add(lib("paper_slide"), at=S["n15"], gain=0.18, pan=-0.4, wet=0.2)
fx.add(lib("paper_slide"), at=S["n15"] + 0.2, gain=0.16, pan=0.4, wet=0.2)
fx.add(thump(0.8, 70, 40, 0.18), at=S["n15"] + 0.5, gain=0.30, wet=0.25)
fx.add(stamp(), at=S["n15"] + 1.6, gain=0.32, pan=-0.4, wet=0.2)
fx.add(stamp(), at=S["n15"] + 2.13, gain=0.32, pan=0.4, wet=0.2)

# ---------- 视角二：困难问题 ----------
for k in range(4):
    fx.add(lib("pop_dry"), at=S["p1"] + 0.15 + k * 0.53 + 0.3, gain=0.10, pan=-0.3 + 0.2 * k, wet=0.2)
fx.add(lib("sweep_small"), at=S["p2"] + 0.2, gain=0.14, pan=-0.5, wet=0.3)
fx.add(whoosh(1.0, 400, 1800), at=S["p2"] + 1.0, gain=0.07, pan=-0.2, wet=0.4)
for k in range(4):
    fx.add(lib("pop_dry"), at=S["p2"] + 1.95 + k * 0.18, gain=0.05, pan=0.4, wet=0.2)
fx.add(soft_tone(220, 2.4, attack=0.5, release=1.2), at=S["p3"] + 0.2, gain=0.10, pan=0.5, wet=0.5)
fx.add(lib("paper_slide"), at=S["p4"] - 0.1, gain=0.18, pan=-0.3, wet=0.2)
fx.add(stamp(), at=S["p4"] + 0.8, gain=0.35, pan=-0.2, wet=0.2)

# ---------- 视角三：七处征心 ----------
fx.add(bowl(196, 7.0), at=S["b1"], gain=0.16, wet=0.6)
for k, x in enumerate(SEVEN_T):
    fx.add(bell((1046, 1174, 1318, 1568, 1760, 2093, 2349)[k], 1.2, decay=0.35), at=x, gain=0.045, pan=(-0.4, 0.4, 0.1, -0.1, -0.5, 0.3, 0)[k], wet=0.5)
for k, x in enumerate(CROSS_T):
    fx.add(strike(0.3), at=x, gain=0.10, pan=(-0.4, 0.4, 0.1, -0.1, -0.5, 0.3, 0)[k], wet=0.2)
fx.add(stamp(), at=CROSS_T[6] + 0.4, gain=0.40, pan=0.5, wet=0.25)
# 断档：一切暗下去，一点光，往第 45 小节蓄力
fx.add(whoosh(2.0, 1200, 150, q=0.7), at=S["x1"] + 0.1, gain=0.10, wet=0.6)
fx.add(riser(3.6, 140, 620), at=tb(45) - 3.7, gain=0.08, wet=0.4)

# ---------- 第 45 小节：视角四 ----------
fx.add(thump(1.4, 62, 34, 0.5), at=tb(45), gain=0.35, wet=0.3)
fx.add(spin_up(S["r2"] - tb(45) + 0.6), at=tb(45) - 0.05, gain=0.07, wet=0.3)
fx.add(lib("sparkle_transition"), at=S["r2"] + 0.1, gain=0.16, wet=0.5)
fx.add(bowl(146.8, 6.0), at=S["r4"] + 0.1, gain=0.13, wet=0.6)
fx.add(hum(S["r9"] - S["r4"] + 0.5), at=S["r4"] + 0.2, gain=0.05, pan=0.4, wet=0.4)
for k in range(3):
    fx.add(lib("pop_dry"), at=S["r5"] + 0.1 + k * 0.4, gain=0.09, pan=(0.1, -0.1, -0.3)[k], wet=0.2)
fx.add(lib("sweep_small"), at=S["r6"] + 0.1, gain=0.14, wet=0.3)
fx.add(lib("light_aura"), at=S["r7"] + 0.1, gain=0.22, pan=-0.6, wet=0.5)
fx.add(shimmer(1.8, base=1320, seed=31), at=S["r8"] + 0.2, gain=0.08, wet=0.6)
fx.add(lib("paper_slide"), at=S["r9"] + 0.3, gain=0.16, pan=-0.4, wet=0.2)
fx.add(lib("glass_sweep"), at=S["r9"] + 0.6, gain=0.14, wet=0.5)
fx.add(whoosh(1.4, 1500, 150, q=0.8), at=S["r11"] + 0.2, gain=0.12, wet=0.5)
fx.add(thump(0.8, 70, 40, 0.2), at=S["r11"] + 0.9, gain=0.18, wet=0.3)
fx.add(bell(784, 4.0, decay=1.4), at=S["r12"], gain=0.08, pan=-0.5, wet=0.6)
fx.add(lib("light_aura"), at=S["r12"] + 0.1, gain=0.16, pan=-0.6, wet=0.5)

# ---------- 视角五：观河 ----------
fx.add(water(S["o4"] - S["o1"] + 1.0), at=S["o1"] - 0.3, gain=0.035, wet=0.3)
fx.add(lib("sparkle_touch"), at=S["o2"] + 0.2, gain=0.10, pan=0.3, wet=0.5)
fx.add(bell(1046, 2.5, decay=0.9), at=S["o3"] + 0.2, gain=0.06, wet=0.6)
fx.add(lib("paper_slide"), at=S["q1"] - 0.1, gain=0.16, wet=0.2)
for k in range(3):
    fx.add(bell((523, 659, 784)[k], 2.2, decay=0.8), at=S["q1"] + 0.2 + k * 0.8, gain=0.045, pan=(0.3, 0, -0.3)[k], wet=0.6)
fx.add(whoosh(2.4, 2200, 250, q=0.7), at=S["o4"] - 0.1, gain=0.10, wet=0.6)
fx.add(tinkles(2.4, n=40, seed=71, fmin=1500, fmax=4200), at=S["o4"] + 0.2, gain=0.05, wet=0.6)
fx.add(projector(S["o6"] + 1.4 - S["o5"]), at=S["o5"] - 0.1, gain=0.05, wet=0.2)
fx.add(bowl(196, 7.0), at=S["o6"] + 1.6, gain=0.15, wet=0.6)
fx.add(bell(1568, 3.0, decay=1.0), at=S["o6"] + 2.4, gain=0.04, wet=0.7)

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

MUSIC_GAIN = 0.5
full = music * MUSIC_GAIN + fxs * 1.0 + outro * 0.55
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
write(os.path.join(OUT, "ep06v_mix.wav"), limit(full * gain))
write(os.path.join(OUT, "ep06v_nomusic.wav"), limit(nom * gain))
# 单独量一下音效和音乐的比例
write(tmp, fxs * gain)
fx_l = lufs(tmp)
write(tmp, music * MUSIC_GAIN * gain)
mu_l = lufs(tmp)
os.remove(tmp)
print("total", round(TOTAL, 2), "gain_db", round(20 * np.log10(gain), 1), "mix", lufs(os.path.join(OUT, "ep06v_mix.wav")),
      "nomusic", lufs(os.path.join(OUT, "ep06v_nomusic.wav")), "fx", fx_l, "music", mu_l)
