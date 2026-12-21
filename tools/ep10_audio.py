"""EP10 sound design + mix — NO music (2026-12-10 用户：“BGM 好吵”)。只在动作处放短音效，其余时间留给配音和安静。

Usage: python3 -I tools/ep10_audio.py episodes/EP10_记忆
Writes audio/sfx.wav and audio/mix.wav (voice + sfx, -16 LUFS).
Cue times are read from studio/src/ep10/timing.ts (same anchors as the picture), so picture and sound never drift.
All sounds are synthesised here (no licensing issues).
"""
import json, os, re, subprocess, sys, wave
import numpy as np

D = sys.argv[1]
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 48000
subs = json.load(open(os.path.join(D, "subtitles.json")))
ts = open(os.path.join(ROOT, "studio", "src", "ep10", "timing.ts"), encoding="utf-8").read()
DUR = float(re.search(r"EP10_DURATION = ([\d.]+)", ts).group(1)) + 1.0
N = int(DUR * SR)
rng = np.random.default_rng(9)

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

def puff(t0, gain=0.05):  # flame flaring up: soft low breath of air
    n = int(0.45 * SR); x = lp(rng.standard_normal(n), 700)
    add(t0, nrm(x) * env(n, 0.06, 0.3), 0, gain)
def crackle(t0, d, gain=0.02):  # candle: very quiet flicker + tiny pops
    n = int(d * SR); x = lp(rng.standard_normal(n), 500) * 0.3
    pops = (rng.random(n) < 0.0006).astype(float); pops = np.convolve(pops, np.exp(-np.arange(240) / 30), "same")
    add(t0, nrm(x + pops * bp(rng.standard_normal(n), 1500, 6000)) * env(n, 0.4, 0.6), 0, gain)
def piano(note, t0, gain=0.08, pan=0.0):  # soft felt-piano tone
    f = hz(m(note)); t = tt(2.6); s = np.zeros(len(t))
    for r, a, dd in ((1, 1, 1.4), (2.0, 0.45, 2.2), (3.0, 0.2, 3.0), (4.0, 0.1, 4.0), (5.02, 0.05, 5.0)):
        s += a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * dd)
    s += 0.15 * bp(rng.standard_normal(len(t)), 200, 2000) * np.exp(-t * 60)
    add(t0, lp(s, 3500) * env(len(t), 0.004, 0.5) / 2, pan, gain)
def rain(t0, t1, gain=0.03):
    n = int((t1 - t0) * SR); x = bp(rng.standard_normal(n), 800, 9000)
    drops = (rng.random(n) < 0.002).astype(float); drops = np.convolve(drops, np.exp(-np.arange(400) / 50), "same")
    y = nrm(x * 0.5 + drops * bp(rng.standard_normal(n), 1500, 7000)) * env(n, 0.6, 0.9)
    add(t0, np.stack([y, np.roll(y, 307)], 1), gain=gain)
def breath(t0, d=1.6, gain=0.025):
    n = int(d * SR); x = bp(rng.standard_normal(n), 300, 2500) * np.sin(np.pi * np.arange(n) / n) ** 2
    add(t0, nrm(x), 0, gain)


# ───────── EP10 新增音色 ─────────
def slam(t0, gain=0.3, f=52, slow=1.0):  # 门摔上：低闷的一声 + 门框嗡一下 + 一点木头的咔
    n = int(0.9 * slow * SR); x = tt(0.9 * slow)
    body = np.sin(2 * np.pi * f / slow * x) * np.exp(-x * 7 / slow)
    knock = bp(rng.standard_normal(n), 300, 2500) * np.exp(-x * 40 / slow) * 0.8
    add(t0, nrm(body + knock), 0.0, gain)
    add(t0 + 0.03 * slow, nrm(bp(rng.standard_normal(int(0.4 * SR)), 2000, 6000) * np.exp(-tt(0.4) * 18)), 0.2, gain * 0.25)
def bell_ring(t0, d, gain=0.05, f=2350):  # 小警铃：快速敲击
    k = 0
    while k * 0.055 < d:
        x = tt(0.25); s = (np.sin(2 * np.pi * f * x) + 0.5 * np.sin(2 * np.pi * f * 2.76 * x)) * np.exp(-x * 18)
        add(t0 + k * 0.055, s, 0.3 * (-1) ** k, gain * (1 - 0.3 * (k * 0.055 / d))); k += 1
def clank(t0, gain=0.12):  # 锅盖顶开：金属哐
    x = tt(0.8); s = sum(np.sin(2 * np.pi * fr * x) * np.exp(-x * dk) for fr, dk in ((620, 6), (1430, 9), (2710, 12), (3980, 16)))
    add(t0, nrm(s), -0.1, gain)
def bubbles(t0, t1, gain=0.03, seed=2):  # 水开了：越来越密的咕嘟
    r = np.random.default_rng(seed); t = t0
    while t < t1:
        k = (t - t0) / (t1 - t0); f = 300 + 500 * r.random(); x = tt(0.06)
        add(t, np.sin(2 * np.pi * (f + 2000 * x) * x) * np.exp(-x * 60), r.uniform(-0.4, 0.4), gain * (0.3 + 0.7 * k))
        t += 0.25 - 0.21 * k + 0.05 * r.random()
def growl(t0, d=1.2, gain=0.06):  # 肚子咕噜
    x = tt(d); f = 70 + 25 * np.sin(2 * np.pi * 3.3 * x) + 15 * np.sin(2 * np.pi * 7.1 * x)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(x), 0.15, 0.4) * (0.6 + 0.4 * np.sin(2 * np.pi * 9 * x))
    add(t0, lp(s, 400), 0.1, gain)
def typer(t0, n, per=0.12, gain=0.12):
    for i in range(n): key_click(t0 + i * per, gain)

# ───────── 转场声（画面比台词早 LEAD 秒开始换，转场声跟着画面走）─────────
LEAD = 0.3
for a in (G.think, G.same, G.whoDec, G.sci): whoosh(a - LEAD - 0.1, 1.4, 0.045, 300, 3500)
for a in (G.which, G.last2, G.how): whoosh(a - LEAD, 1.5, 0.05, 300, 5000)
for a in (G.four, G.some, G.tryIt, G.next): shimmer(a - LEAD, 0.03, 1568.0, 1.8)
shimmer(G.body + 0.2, 0.03, 1568.0, 1.8)
tear(G.better - LEAD, 0.07, pan=0.3)

# S01 话飞出去、手抓空、门摔上；定格；门缝的光 → 标题
whoosh(G.said + 0.15, 1.3, 0.05, 600, 6000)
brush(G.said + 1.2, 0.5, 0.03)
slam(G.door + 0.25, 0.3)
brush(G.door + 1.4, 0.6, 0.025)
tick(G.notYou, 0.0, 0.05, 1800); shimmer(G.notYou + 0.1, 0.02, 1046.5, 1.6)
shimmer(G.ep, 0.025, 1318.5, 2.4)
shimmer(G.title, 0.03, 1568.0, 3.0)
# S02 锅：水开，盖子顶开，蒸汽；盖章“误解”；“猜”
bubbles(G.think + 0.5, G.pot + 1.6, 0.03)
clank(G.pot + 1.55, 0.12)
hiss(G.pot + 1.55, G.pot + 3.2, 0.03, 1.0, 0.05, 1500, 7000)
stamp(G.guess + 0.1, 0.18)
ding("E6", G.guess + 1.0, 0.035)
# S03 四层：描出来；四个字从下往上亮；红色光点往上翻
hiss(G.four - 0.3, G.four + 1.0, 0.01, 0.2, 1.0, 2000, 7000)
for i, nt in enumerate(["C6", "E6", "G6", "C7"]): ding(nt, G.names + i * 0.5, 0.03, (i - 1.5) * 0.2)
granular(G.lower + 0.3, G.body - 0.4, 0.012, 1500, 5000, (10, 40), seed=4)
# S04 身：心跳越来越快；胃一紧；脸一热；警铃
t = G.body - 0.2; k = 0
while t < G.cant + 0.6:
    p = min(1.0, max(0.0, (t - G.beat + 0.2) / 1.2))
    thump(t, 0.06 + 0.03 * p, 55); thump(t + 0.18 - 0.05 * p, 0.04, 50)
    t += 0.95 - 0.45 * p
whoosh(G.beat + 0.7, 0.5, 0.025, 150, 900, rise=False)
breath(G.beat + 1.3, 1.0, 0.02)
bell_ring(G.alarm, G.cant + 0.8 - G.alarm, 0.035)
# S05 四格亮起：愤怒 / 害怕 / 心动 / ……咖啡（叮）
for a in (G.same + 1.0, G.fear, G.love): card(a - 0.05, 0.05); tick(a, 0.2, 0.02, 2200)
ding("A6", G.coffee + 0.95, 0.06, 0.2)
# S06 迹：胶片倒带（越来越慢）停在一格；打字：看不起你 / 愤怒
t0, t1 = G.rewind - 0.2, G.tone - 0.2
t = t0
while t < t1:
    k = (t - t0) / (t1 - t0)
    tick(t, 0.3, 0.025, 2600); t += 0.035 + 0.3 * k ** 2
thump(t1, 0.05, 120)
typer(G.despise, 4, 0.12, 0.1)
whoosh(G.so - 0.2, 1.0, 0.02, 200, 1500, rise=False)
typer(G.caption + 0.95, 2, 0.12, 0.12)
# S07 饿：字幕被揭开；肚子咕噜
tear(G.hungry + 0.2, 0.04, 0.5, 0.0)
growl(G.hungry + 0.6, 1.3, 0.07)
# S08 小我：一阵风；手抢过话筒；话筒“噗”；划掉
whoosh(G.grab - 0.2, 0.7, 0.04, 400, 4000)
thump(G.grab + 0.5, 0.06, 160)
thump(G.iam, 0.05, 90)
pen(G.notA + 0.5, 0.5, 0.05)
# S09 慢放回到那扇门
whoosh(G.words + 0.3, 1.8, 0.035, 300, 3000)
slam(G.slam + 0.45, 0.3, 44, slow=1.4)
# S10 委员会：铃、卷轴、打字、盖章；空椅子上的光
bell_ring(G.bodyA, 0.6, 0.03)
for i in range(8): tick(G.traceC + i * 0.06, -0.2, 0.015, 2400)
typer(G.traceC + 0.1, 2, 0.08, 0.08)
stamp(G.smallS + 0.15, 0.2)
shimmer(G.real, 0.025, 1046.5, 2.6)
# S11 禁止章被拦下；大脑；周二 / 周三越翻越快；日历折成信
whoosh(G.better + 0.3, 1.0, 0.03, 200, 2000, rise=False)
thump(G.opp, 0.08, 120); whoosh(G.opp + 0.05, 0.7, 0.035, 500, 5000)
hiss(G.patient - 0.2, G.patient + 1.4, 0.008, 0.2, 1.0, 2000, 7000)
def flips(t, t0, t1, t2):
    if t < t0: return 0.0
    a = min(t, t1) - t0; f = 0.8 * a + 0.32 * a * a
    if t > t1:
        v1 = 0.8 + 0.64 * (t1 - t0); d = min(t, t2) - t1; D = t2 - t1
        f += v1 * (d - d * d / (2 * D))
    return f
F0, F1, F2 = G.tueWed + 0.3, G.halfHr + 1.4, G.notTrouble - 0.3
prev = 0; t = F0
while t < F2:
    n = int(flips(t, F0, F1, F2))
    if n != prev: card(t, 0.04); prev = n
    t += 1 / 120
flutter(G.notTrouble, 1.0, 0.03)
shimmer(G.letter, 0.025, 1318.5, 2.0)
# S12 观：信往上飘；红色火星；在光里打开
whoosh(G.how - 0.3, 2.0, 0.025, 150, 1500)
crackle(G.guan - 0.2, G.oh + 1.0 - G.guan, 0.02)
brush(G.sees, 0.6, 0.03)
shimmer(G.oh + 0.2, 0.03, 1046.5, 3.0)
# S13 试一下：“我很烦”；换一句，烦被框起来挂好；退出来半步
thump(G.dont + 0.2, 0.04, 80)
pen(G.notice + 0.4, 1.0, 0.04); tick(G.notice + 1.3, 0.3, 0.04, 3000)
shimmer(G.feel, 0.02, 1318.5, 2.0)
breath(G.step, 1.6, 0.02)
# S14 科学：信号流进大脑；“猜”；写下名字；警报安静；镜头往上，盖章
whoosh(G.brainSig - 0.2, 1.4, 0.025, 200, 2000)
whoosh(G.pastExp - 0.2, 1.2, 0.025, 200, 2000)
ding("G6", G.pastExp + 1.1, 0.035)
typer(G.name + 0.6, 2, 0.12, 0.1)
for i in range(3): beep(G.amy + i * 0.45, ("A5",), 0.025 * (1 - 0.3 * i), 0.1)
whoosh(G.quiet, 1.4, 0.02, 300, 2500, rise=False)
whoosh(G.what - 0.3, 1.7, 0.035, 300, 5000)
stamp(G.noOne + 0.2, 0.14)
# S15 结尾：门缝里塞出一封信；手接住
brush(G.deliver - 0.1, 1.2, 0.035)
card(G.reply + 0.5, 0.04)
shimmer(G.dunno + 0.3, 0.022, 1760.0, 4.0)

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

