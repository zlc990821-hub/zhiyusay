"""EP08 sound design + mix — NO music (2026-12-10 用户：“BGM 好吵”)。只在动作处放短音效，其余时间留给配音和安静。

Usage: python3 -I tools/ep08_audio.py episodes/EP08_高维
Writes audio/sfx.wav and audio/mix.wav (voice + sfx, -16 LUFS).
Cue times are read from studio/src/ep08/timing.ts (same anchors as the picture), so picture and sound never drift.
All sounds are synthesised here (no licensing issues).
"""
import json, os, re, subprocess, sys, wave
import numpy as np

D = sys.argv[1]
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 48000
subs = json.load(open(os.path.join(D, "subtitles.json")))
ts = open(os.path.join(ROOT, "studio", "src", "ep08", "timing.ts"), encoding="utf-8").read()
DUR = float(re.search(r"EP08_DURATION = ([\d.]+)", ts).group(1)) + 1.0
N = int(DUR * SR)
rng = np.random.default_rng(7)

def at(prefix, end=False):
    for s in subs:
        if s["text"].startswith(prefix):
            return s["end"] if end else s["start"]
    raise SystemExit(f"no subtitle starting with {prefix}")
def atN(prefix, n):
    return [s for s in subs if s["text"].startswith(prefix)][n]["start"]
T = {}
for k, pre in re.findall(r'(\w+): at\("([^"]+)"\)', ts): T[k] = at(pre)
for k, pre, n in re.findall(r'(\w+): atN\("([^"]+)", (\d+)\)', ts): T[k] = atN(pre, int(n))
G = type("G", (), T)  # G.code etc.

# ───────── bus + helpers (same as tools/ep05_audio.py) ─────────
fx = np.zeros((N, 2))
def add(t0, sig, pan=0.0, gain=1.0):
    i = int(round(t0 * SR))
    if sig.ndim == 1:
        sig = np.stack([sig * np.sqrt((1 - pan) / 2), sig * np.sqrt((1 + pan) / 2)], 1)
    if i < 0: sig = sig[-i:]; i = 0
    j = min(N, i + len(sig))
    if j > i: fx[i:j] += sig[: j - i] * gain
def tt(d): return np.arange(int(d * SR)) / SR
def env(n, a, r):
    e = np.ones(n); a = max(1, min(int(a * SR), n)); r = max(1, min(int(r * SR), n))
    e[:a] = np.linspace(0, 1, a) ** 2; e[-r:] *= np.linspace(1, 0, r) ** 1.5; return e
def lp(x, fc, order=2):
    X = np.fft.rfft(x, axis=0); f = np.fft.rfftfreq(len(x), 1 / SR)
    h = 1 / (1 + (f / fc) ** (2 * order))
    return np.fft.irfft(X * (h[:, None] if x.ndim == 2 else h), len(x), axis=0)
def bp(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(X / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4), len(x))
def nrm(s): return s / (np.abs(s).max() + 1e-9)
def hz(m): return 440.0 * 2 ** ((m - 69) / 12)
NOTE = {n: i for i, n in enumerate(["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"])}
def m(name): return 12 * (int(name[-1]) + 1) + NOTE[name[:-1]]

# ───────── effects ─────────
def whoosh(t0, d, gain=0.08, lo=200, hi=4000, rise=True):
    n = int(d * SR); x = rng.standard_normal(n); out = np.zeros(n); seg = 4800
    for k in range(0, n, seg):
        p = k / n if rise else 1 - k / n
        blk = x[k:k + seg]
        out[k:k + len(blk)] = bp(np.pad(blk, (0, seg - len(blk))), lo + (hi - lo) * 0.2 * p, lo + (hi - lo) * p ** 1.5 + 300)[: len(blk)]
    add(t0, nrm(out * np.sin(np.pi * np.arange(n) / n) ** 2), 0, gain)
def boom(t0, gain=0.2, f=46):
    t = tt(4); s = np.sin(2 * np.pi * f * t) * np.exp(-t * 1.1) + 0.4 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t * 1.8)
    add(t0, nrm(s * env(len(t), 0.01, 1.0)), 0, gain)
def tick(t0, pan=0.0, gain=0.05, f=2600):
    t = tt(0.04); add(t0, np.sin(2 * np.pi * f * t) * np.exp(-t * 200), pan, gain)
def shimmer(t0, gain=0.05, base=1318.5, d=3.0):
    t = tt(d); s = np.zeros(len(t))
    for k, r in enumerate((1, 1.335, 1.68, 2.0)):
        s += np.sin(2 * np.pi * base * r * t + k) * np.exp(-t * (1.3 + 0.3 * k)) * (0.5 + 0.5 * np.sin(2 * np.pi * (3 + k) * t))
    add(t0, s * env(len(t), 0.2, 0.8) / 4, 0, gain)
def ding(note, t0, gain=0.12, pan=0.0):
    f = hz(m(note)); t = tt(2.2); s = np.zeros(len(t))
    for r, a, dd in ((1, 1, 2.2), (2.0, 0.3, 3.5), (3.0, 0.12, 5.0), (4.16, 0.08, 6)):
        s += a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * dd)
    add(t0, s * env(len(t), 0.002, 0.4) / 1.5, pan, gain)
def stamp(t0, gain=0.3):  # rubber stamp on paper
    t = tt(0.4); s = np.sin(2 * np.pi * 85 * t) * np.exp(-t * 22) + 0.7 * bp(rng.standard_normal(len(t)), 300, 3500) * np.exp(-t * 45)
    add(t0, nrm(s), 0, gain)
def tear(t0, gain=0.07, d=0.9, pan=0.0):  # paper tear: crackly band noise with ragged amplitude
    n = int(d * SR); x = bp(rng.standard_normal(n), 900, 7000)
    crack = (rng.random(n) < 0.004).astype(float); crack = np.convolve(crack, np.exp(-np.arange(300) / 40), "same")
    a = np.sin(np.pi * np.clip(np.arange(n) / n, 0, 1)) ** 0.7 * (0.5 + 0.5 * np.abs(np.sin(np.arange(n) / SR * 2 * np.pi * 11)))
    add(t0, nrm(x * a + 0.6 * crack * x), pan, gain)
def pen(t0, d=1.0, gain=0.05):  # pen / pencil writing: short scratchy strokes
    t = t0
    while t < t0 + d:
        L = 0.06 + 0.1 * rng.random(); n = int(L * SR)
        x = bp(rng.standard_normal(n), 2500, 8000) * np.sin(np.pi * np.arange(n) / n) * (0.6 + 0.4 * np.sin(np.arange(n) / SR * 2 * np.pi * 90))
        add(t, nrm(x), 0.15, gain * (0.6 + 0.4 * rng.random())); t += L + 0.02 + 0.05 * rng.random()
def key_click(t0, gain=0.25):  # mechanical key: down + up
    for dt, g, f in ((0, 1, 3800), (0.09, 0.55, 5200)):
        t = tt(0.04); s = bp(rng.standard_normal(len(t)), 1500, 9000) * np.exp(-t * 180) + 0.5 * np.sin(2 * np.pi * f * t) * np.exp(-t * 260)
        s += 0.6 * np.sin(2 * np.pi * 180 * t) * np.exp(-t * 90)
        add(t0 + dt, nrm(s), 0, gain * g)
def switch(t0, gain=0.18):  # lamp / light switch
    t = tt(0.05); s = bp(rng.standard_normal(len(t)), 1200, 6000) * np.exp(-t * 220) + 0.5 * np.sin(2 * np.pi * 1400 * t) * np.exp(-t * 300)
    add(t0, nrm(s), 0, gain)
def hum(t0, d, gain=0.03, f=100):
    t = tt(d); s = np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * 2 * f * t) + 0.15 * np.sin(2 * np.pi * 3 * f * t)
    add(t0, s * env(len(t), 0.08, 0.3) / 1.6, 0, gain)
def beep(t0, notes=("E5", "C5"), gain=0.06, d=0.14):
    for i, nt in enumerate(notes):
        t = tt(d); s = np.sign(np.sin(2 * np.pi * hz(m(nt)) * t)) * 0.4 + np.sin(2 * np.pi * hz(m(nt)) * t)
        add(t0 + i * (d + 0.04), lp(s, 3000) * env(len(t), 0.005, 0.03), 0, gain)
def dot_matrix(t0, d=0.8, gain=0.05):  # receipt printer: buzzy ticks in bursts
    t = t0
    while t < t0 + d:
        tick(t, 0.3, gain, 1400 + 600 * rng.random()); t += 0.018 + (0.12 if rng.random() < 0.08 else 0)
def register(t0, gain=0.12):  # 收款：drawer clunk + bell
    t = tt(0.3); s = np.sin(2 * np.pi * 120 * t) * np.exp(-t * 25) + 0.6 * bp(rng.standard_normal(len(t)), 400, 3000) * np.exp(-t * 40)
    add(t0, nrm(s), 0, gain * 0.8); ding("A6", t0 + 0.05, gain, 0.2); ding("E7", t0 + 0.12, gain * 0.6, 0.2)
def hiss(t0, t1, gain=0.03, g0=0.05, g1=1.0, lo=2500, hi=9000):
    n = int((t1 - t0) * SR); x = bp(rng.standard_normal(n), lo, hi)
    e = np.linspace(g0, g1, n) * env(n, 0.3, 0.5)
    add(t0, np.stack([x, np.roll(x, 211)], 1) * e[:, None] / (np.abs(x).max() + 1e-9), gain=gain)
def sizzle(t0, d, gain=0.05):  # heat / electric fizz
    n = int(d * SR); x = bp(rng.standard_normal(n), 3000, 11000)
    pops = (rng.random(n) < 0.0025).astype(float); pops = np.convolve(pops, np.exp(-np.arange(200) / 25), "same")
    add(t0, nrm(x * (0.4 + pops * 3)) * env(n, 0.2, 0.6), 0, gain)
def fan(t0, d, gain=0.05):  # GPU fan spinning up: rising whine + air
    t = tt(d); f = 180 + 2600 * (t / d) ** 1.6
    s = 0.5 * np.sin(2 * np.pi * np.cumsum(f) / SR) + bp(rng.standard_normal(len(t)), 300, 2500) * (0.3 + t / d)
    add(t0, nrm(s) * env(len(t), 0.3, 0.4), 0, gain)
def roll(t0, d, gain=0.06):  # glass bead rolling
    n = int(d * SR); x = lp(rng.standard_normal(n), 1600) * (0.6 + 0.4 * np.sin(np.arange(n) / SR * 2 * np.pi * 14))
    add(t0, nrm(x) * env(n, 0.1, 0.3), 0, gain)
def pebble(t0, gain=0.06, pan=0.0):
    t = tt(0.12); s = np.zeros(len(t))
    for f, dd in ((2100, 70), (3300, 90), (1300, 60)): s += np.sin(2 * np.pi * f * (1 + 0.03 * rng.random()) * t) * np.exp(-t * dd)
    add(t0, nrm(s), pan, gain)
def card(t0, gain=0.08):
    t = tt(0.07); add(t0, nrm(bp(rng.standard_normal(len(t)), 1500, 7000) * np.exp(-t * 70)), 0, gain)
    whoosh(t0 - 0.15, 0.4, gain * 0.6, 600, 5000)
def dial_tone(t0, d, gain=0.025):  # off-hook tone, as if from the dangling handset
    t = tt(d); s = np.sin(2 * np.pi * 350 * t) + np.sin(2 * np.pi * 440 * t)
    add(t0, bp(s, 300, 3000) * env(len(t), 0.2, 0.6) / 2, 0.1, gain)
def granular(t0, t1, gain=0.03, lo=1200, hi=5000, dens=(10, 120), seed=1):
    r = np.random.default_rng(seed); t = t0
    while t < t1:
        p = (t - t0) / (t1 - t0); g = tt(0.05); f = lo + (hi - lo) * r.random()
        add(t, np.sin(2 * np.pi * f * g) * np.hanning(len(g)), r.uniform(-0.8, 0.8), gain * (0.3 + 0.7 * r.random()))
        t += 1 / (dens[0] + (dens[1] - dens[0]) * p)

def lock_click(t0, gain=0.12, pan=0.0):  # small padlock snapping shut
    for dt, g, f in ((0, 1, 4200), (0.035, 0.7, 6100)):
        t = tt(0.06); s = bp(rng.standard_normal(len(t)), 2000, 10000) * np.exp(-t * 160) + 0.6 * np.sin(2 * np.pi * f * t) * np.exp(-t * 120)
        add(t0 + dt, nrm(s), pan, gain * g)
def thump(t0, gain=0.12, f=70):
    t = tt(0.35); s = np.sin(2 * np.pi * f * t * (1 - 0.3 * t)) * np.exp(-t * 18) + 0.3 * lp(rng.standard_normal(len(t)), 900) * np.exp(-t * 30)
    add(t0, nrm(s), 0, gain)
def brush(t0, d=1.0, gain=0.04):  # ink brush on rice paper: soft, low scratch
    n = int(d * SR); x = bp(rng.standard_normal(n), 700, 3500) * (0.5 + 0.5 * np.abs(np.sin(np.arange(n) / SR * 2 * np.pi * 2.2)))
    add(t0, nrm(x) * env(n, 0.1, 0.25), -0.1, gain)
def flutter(t0, d, gain=0.02):  # paper drifting in air
    n = int(d * SR); x = bp(rng.standard_normal(n), 500, 3000) * (0.4 + 0.6 * np.abs(np.sin(np.arange(n) / SR * 2 * np.pi * 1.3)) ** 3)
    add(t0, nrm(x) * env(n, 0.6, 0.8), 0.2, gain)
def rumble(t0, d, gain=0.02):  # washing-machine drum
    n = int(d * SR); x = lp(rng.standard_normal(n), 400) * (0.6 + 0.4 * np.sin(np.arange(n) / SR * 2 * np.pi * 1.1))
    add(t0, nrm(x) * env(n, 0.4, 0.6), 0, gain)
def clock_tick(t0, t1, gain=0.035):
    t, k = t0, 0
    while t < t1: tick(t, 0.25, gain * (1 if k % 2 else 0.7), 3000 if k % 2 else 2400); t += 0.18; k += 1

# 转场声：撕纸 = 撕；光扫 = 轻风；光圈 = 一点亮光；上升 = 向上的风
# 画面比台词早 LEAD 秒开始换（studio/src/ep08/EP08.tsx 的 LEAD），转场声跟着画面走
LEAD = 0.3
for a in (G.y1884, G.zz, G.you, G.special): tear(a - LEAD, 0.07, pan=0.3)
for a in (G.three, G.santi, G.next): tear(a - LEAD, 0.07, pan=-0.3)
for a in (G.paperLike, G.ask, G.trick, G.exist, G.never): whoosh(a - LEAD - 0.1, 1.4, 0.045, 300, 3500)
shimmer(0.0, 0.03, 1568.0, 1.8)
for a in (G.door, G.hero, G.us, G.room, G.worse, G.painting, G.small, G.pen): shimmer(a - LEAD, 0.03, 1568.0, 1.8)
whoosh(G.ep - 0.1, 1.6, 0.05, 400, 6000)  # 跟着钥匙往上

# S03 蓝图：门关上；心跳；钥匙离开抽屉往上飞
thump(G.door + 0.5, 0.08, 110); lock_click(G.door + 0.85, 0.06)
t = G.heart
while t < G.take:
    thump(t + 0.3, 0.05, 55); thump(t + 0.52, 0.035, 50); t += 0.8
lock_click(G.key + 0.6, 0.07, 0.3)
whoosh(G.take + 0.2, 1.4, 0.04, 800, 6000); shimmer(G.take + 0.3, 0.025, 2093.0, 1.4)
# S04 纸：铅笔画小人、画墙、门关上；苹果被拿起、飞走；小人受惊
pen(G.draw + 0.3, 1.3, 0.04); pen(G.wall + 0.2, 1.5, 0.04); pen(G.wall + 1.2, 0.6, 0.035)
thump(G.shut + 0.8, 0.06, 140)
whoosh(G.sealed + 0.1, 1.5, 0.03, 200, 1500, rise=False)  # 镜头贴到纸面
whoosh(G.above + 0.1, 1.4, 0.03, 200, 2500)
whoosh(G.lift + 0.4, 1.6, 0.035, 600, 5000)
whoosh(G.intact + 0.3, 1.0, 0.03, 900, 6000)
for i in range(3): pen(G.ghost + 0.3 + i * 0.12, 0.12, 0.06)
whoosh(G.same, 2.2, 0.03, 150, 1200, rise=False)
# S06 书：烫金一道光
shimmer(G.flat - 0.1, 0.03, 1318.5, 2.0)
# S07 平面国：画正方形；方向箭头；球落下、截面出现 / 长大 / 缩小；回到上面；找“上面”；从里面碰一下；惨叫；邻居冲过来；被拎起来
pen(G.hero + 0.2, 1.0, 0.035)
for i in range(4): tick(G.dirs + 0.25 + i * 0.12, (i - 1.5) * 0.3, 0.03, 1800)
tick(G.dirs + 1.3, 0, 0.04, 900)
whoosh(G.ball, 2.0, 0.035, 300, 3000, rise=False)
ding("E6", G.dot - 0.05, 0.05)
hiss(G.dot, G.shrink + 2.5, 0.012, 0.1, 1.0, 1500, 6000)
whoosh(G.fromAbove - 0.2, 1.6, 0.03, 300, 3500)
for i in range(4): tick(G.up + 0.4 + i * 0.37, (-1) ** i * 0.5, 0.025, 2200)
whoosh(G.poke, 1.6, 0.03, 300, 2000)
ding("A6", G.inside + 0.05, 0.05)
for i in range(6): pebble(G.inside + 0.1 + i * 0.05, 0.02, (i - 3) * 0.2)
for i in range(6): pen(G.scream + 0.4 + i * 0.25, 0.15, 0.03)
whoosh(G.lifted, 2.0, 0.04, 400, 5000)
shimmer(G.houses, 0.03, 1318.5, 2.0)
# S08 球被金色立方体罩住
for i in range(12): tick(G.trapped + 0.1 + i * 0.13, (i % 3 - 1) * 0.4, 0.02, 2600)
# S10 宣纸：毛笔 + 落款
brush(G.zz + 0.4, 1.2); brush(G.zz + 1.6, 0.6); brush(G.zz2 - 0.1, 1.2); brush(G.zz2 + 1.1, 0.6); stamp(G.zz3, 0.12)
# S10b 三根坐标轴一根根亮起
for i in range(3): ding(["C6", "E6", "G6"][i], G.three - 0.2 + i * 0.53, 0.035, (i - 1) * 0.3)
# S11 四维球的切片：凭空出现 → 胀大 → 缩小 → 消失
ding("E7", G.pop - 0.2, 0.04)
g0, g1 = G.pop - 0.1, G.untouched - 0.6
n = int((g1 - g0) * SR); tg = np.arange(n) / SR; sh = np.sin(np.pi * tg / (g1 - g0))
tone = (np.sin(2 * np.pi * 220 * tg) + 0.5 * np.sin(2 * np.pi * 330 * tg + 0.4 * np.sin(2 * np.pi * 0.5 * tg)) + 0.25 * np.sin(2 * np.pi * 440 * tg))
add(g0, tone * sh ** 1.5 / 1.8, 0, 0.03)
# S12 纸上小人：画；在纸上转圈；被拿起来翻面；放回去
pen(G.left - 0.3, 1.2, 0.035)
whoosh(G.spin + 0.3, 2.1, 0.025, 300, 2500)
whoosh(G.flip - 0.1, 0.9, 0.035, 600, 5000); card(G.flip + 0.9, 0.05); thump(G.right - 0.1, 0.04, 160)
# S13 被拎起来、翻过来；心脏在另一边
whoosh(G.yank + 0.4, 2.0, 0.04, 400, 4000)
t = G.wake + 0.3
for k in range(3): thump(t + k * 0.8, 0.05, 55); thump(t + k * 0.8 + 0.22, 0.035, 50)
# S14 左手 / 右手分子；配不上
ding("C6", G.worse + 0.2, 0.03, -0.4); ding("C6", G.chiral + 0.3, 0.03, 0.4)
lock_click(G.food, 0.06, 0.3)
# S15 降维打击：一片金箔；星球落下；压成画
shimmer(G.foil - 0.2, 0.03, 2093.0, 1.5)
whoosh(G.foil + 0.2, 2.4, 0.04, 100, 1500, rise=False)
boom(G.foil + 2.5, 0.12, 40)
sizzle(G.foil + 2.4, 1.8, 0.03)
# S16 光斑脉动；我们这一层；猜想印章
shimmer(G.like + 0.1, 0.025, 1046.5, 2.2)
whoosh(G.layer, 1.4, 0.02, 400, 4000)
stamp(G.untestable, 0.18)
# S17 坐标轴；第四个方向在找
for i in range(3): ding(["C6", "E6", "G6"][i], G.exist - 0.3 + i * 0.47, 0.03, (i - 1) * 0.3)
for i in range(5): whoosh(G.exist + 0.8 + i * 0.9, 0.6, 0.015, 600, 4000)
ding("D#6", G.notYet + 0.8, 0.035)
# S18 绳结拉紧；四维里松开
whoosh(G.knot - 0.3, 1.8, 0.03, 300, 2500)
whoosh(G.undo + 0.4, 1.8, 0.035, 300, 4000); shimmer(G.undo + 1.8, 0.025, 1568.0, 1.5)
# S19 比例尺
tick(G.hair + 0.4, -0.2, 0.04, 1500); tick(G.hair + 1.3, 0.2, 0.04, 1500)
# S20 灯下；名字；手稿上画出六种影子；超立方体放大；纸上的正方形抬头
switch(G.never + 0.1, 0.04)
for i in range(6): pen(G.pen + 0.6 + i * 0.35, 0.3, 0.035)
for i in range(6): ding(["C6", "D6", "E6", "G6", "A6", "C7"][i], G.six + i * 0.12, 0.022, (i - 2.5) * 0.25)
whoosh(G.drew - 0.2, 1.8, 0.03, 300, 3500)
pen(G.squareUp - 0.1, 0.6, 0.04)
# S21 结尾：小人；镜头升起；那双眼睛
pen(G.next - 0.3, 1.0, 0.03)
whoosh(G.someone - 0.4, 3.2, 0.035, 120, 1600, rise=False)
shimmer(G.lookDown + 0.2, 0.03, 1318.5, 3.0)
shimmer(G.dunno + 3.6, 0.022, 1760.0, 4.0)

# ───────── room (short synthetic IR) ─────────
def reverb(x, dec=1.4, wet=0.15, pre=0.015):
    n = int(dec * 1.6 * SR); t = np.arange(n) / SR
    ir = rng.standard_normal((n, 2)) * np.exp(-t * 6.9 / dec)[:, None]
    ir = lp(ir, 5000); ir[: int(pre * SR)] = 0; ir /= np.sqrt((ir ** 2).sum(0))
    L = len(x) + n; F = 1 << int(np.ceil(np.log2(L)))
    y = np.fft.irfft(np.fft.rfft(x, F, axis=0) * np.fft.rfft(ir, F, axis=0), F, axis=0)[: len(x)]
    return x * (1 - wet) + y * wet * 3.0
print("reverb…", flush=True)
fx = reverb(fx)

# ───────── mix ─────────
def read_wav(p):
    with wave.open(p) as w:
        a = np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, w.getnchannels()) / 32768.0
    return a if a.shape[1] == 2 else np.repeat(a, 2, 1)
def wr(p, y):
    with wave.open(p, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(y, -1, 1) * 32767).astype(np.int16).tobytes())
vo = read_wav(os.path.join(D, "audio", "vo_edit.wav"))
vo = np.pad(vo, ((0, max(0, N - len(vo))), (0, 0)))[:N]
fx = fx * (0.5 / (np.abs(fx).max() + 1e-9))
wr(os.path.join(D, "audio", "sfx.wav"), fx)
FX_G = float(os.environ.get("FX_G", "0.5"))
mix = vo + fx * FX_G
tmp = os.path.join(D, "audio", "mix_pre.wav"); wr(tmp, mix * (0.9 / (np.abs(mix).max() + 1e-9)))
out = os.path.join(D, "audio", "mix.wav")
st = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", tmp, "-af", "loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr
js = json.loads(st[st.rindex("{"): st.rindex("}") + 1])
subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", tmp, "-af",
                f"loudnorm=I=-16:TP=-1.5:LRA=11:measured_I={js['input_i']}:measured_TP={js['input_tp']}:measured_LRA={js['input_lra']}:measured_thresh={js['input_thresh']}:offset={js['target_offset']}:linear=true",
                "-ar", "48000", out], check=True)
os.remove(tmp)
print("mix.wav written; pre-norm loudness", js["input_i"], "LUFS; duration", DUR)
