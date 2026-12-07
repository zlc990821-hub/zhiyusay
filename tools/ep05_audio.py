"""EP05 score + sound design + mix (all self-made, no licensing issues).

Usage: python3 -I tools/ep05_audio.py episodes/EP05_观察
Writes audio/score.wav (music), audio/sfx.wav, audio/mix.wav (voice + ducked music + sfx, -16 LUFS).
Cue times are anchored to subtitle lines exactly like studio/src/ep05/timing.ts.
Instrument / effect helpers are the same as tools/ep04_audio.py.

Musical idea: "one bright point" — a single high bell (E6) is the electron; A minor, felt piano + pad.
 - 木头人: light pizzicato plucks while things run, hard stop + brake when you turn round;
 - each stamp is a thump; 一束光/探测器 a ding each, 一屋子空气 a whole cloud of dings;
 - the key is surrounded by shutter bursts, then silence; Wang Yangming: guqin pentatonic; ending: warm C major.
"""
import json, os, subprocess, sys, wave
import numpy as np

D = sys.argv[1]
SR = 48000
DUR = 321.94 + 3.0
N = int(DUR * SR)
rng = np.random.default_rng(5)
subs = json.load(open(os.path.join(D, "subtitles.json")))

def at(prefix, end=False):
    for s in subs:
        if s["text"].startswith(prefix):
            return s["end"] if end else s["start"]
    raise SystemExit(f"no subtitle starting with {prefix}")

T = {k: at(v) for k, v in dict(
    hot="网上有句话很火", claim="量子力学证明了", elec="说的是电子", game="它好像在跟物理学家", run="你不看它，它乱跑", turn="你一回头",
    real="这不是段子", know="那电子，真的知道", ep="这一期，就讲清楚", title="量子力学里的“观察”，到底", half="先给你答案的一半", notYou="可那个“观察者”",
    how="那个实验，到底", wall="一面墙，开两条", fire="往墙上一颗一颗", hit="打中哪儿", k="打上几千颗", fr="这些点，排成了",
    wave="这种条纹，只有波", both="同时穿过两条缝", one="可电子是一颗一颗来的", who="它在跟谁叠", self="跟它自己", team="一颗电子，硬是", run2="这，就是“乱跑”",
    det="那就在缝边装个探测器", gone="条纹立刻没了", stone="电子像一颗颗", stand="这，就是“站好”", tono="1989 年", shot="真的把电子", grow="拍下了条纹",
    why="为什么会这样", lr="量子力学不说它走左边", share="两条路，它都", known="路一旦被弄清", byWho="问题是：被谁弄清",
    people="很多人说：被人", mind="是你的意识", wigner="诺贝尔奖得主维格纳", later="可到了晚年", care="因为条纹在不在", touch="想知道电子走哪条缝", rec="这一碰",
    left="只要记录留下了", noRead="哪怕没人去读", light="一束光，可以", detector="一个探测器，可以", air="一屋子空气",
    y2003="2003 年", gas="往仪器里一点点放气体", fainter="气体越多", noEye="这一次的观察者", noAddr="连个固定住址", tell="它们撞一下", notLook="所以，量子力学里的“观察”，不是", collide="是碰撞，是留下记录",
    key="那你的钥匙", no="不能。", other="它只会待在", every="每一秒，都有", privacy="你的钥匙，毫无隐私",
    insole="网上卖的“量子鞋垫”", times="每秒被“观察”", quantum="它确实很量子", feet="只是这件事，对你的脚",
    einstein="“观察”这件事，当年", walk="有一次散步", believe="“你真的相信", moonQ="月亮只有在你看它", today="今天的物理学，可以替", noNeed="不用你看。", sun="阳光天天照我", enough="我被看得够够的",
    eastWest="其实这个问题，东西方", wang="五百年前，王阳明", wangSaid="王阳明说：", q1="“你未看此花时", q2="你来看此花时", berk="两百年后，英国哲学家", esse="存在，就是被感知",
    phys="用物理学看，没人看的花", notYours="花在不在", another="可王阳明说的，是另一件事", beauty="花美不美", heart="那是心学", same="只是隔着几百年", world="没人看的时候，世界还在吗",
    solved="那么，观察的谜", half2="只解开了一半", knew="条纹为什么消失", here="那颗电子，最后", collapse="有人说，在那一刻", all="有人说，每一种可能", otherW="照这个说法",
    swipe="你已经把这个视频", thanks="感谢这一支的你", argue="一百年了", back="回到那块屏幕", each="每一个亮点", so="所以，“你一看", right="对的一半是", wrong="错的一半是",
    dust="一束光，一粒灰尘", whyThis="至于为什么是这个结果", dunno="不知道，", explore="所以，继续探索").items()}

# ───────── buses ─────────
mus = np.zeros((N, 2)); fx = np.zeros((N, 2))

def add(bus, t0, sig, pan=0.0, gain=1.0):
    i = int(round(t0 * SR))
    if sig.ndim == 1:
        sig = np.stack([sig * np.sqrt((1 - pan) / 2), sig * np.sqrt((1 + pan) / 2)], 1)
    if i < 0: sig = sig[-i:]; i = 0
    j = min(N, i + len(sig))
    if j > i: bus[i:j] += sig[: j - i] * gain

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
def hz(m): return 440.0 * 2 ** ((m - 69) / 12)
NOTE = {n: i for i, n in enumerate(["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"])}
def m(name):  # "D4" -> midi
    return 12 * (int(name[-1]) + 1) + NOTE[name[:-1]]

# ───────── instruments ─────────
def piano(note, t0, dur=4.0, vel=0.5, pan=0.0, bus=None):
    f = hz(m(note) if isinstance(note, str) else note); t = tt(dur); s = np.zeros(len(t))
    B = 0.00035
    for n in range(1, 10):
        fn = n * f * np.sqrt(1 + B * n * n)
        if fn > 9000: break
        s += (1 / n ** 1.25) * np.exp(-t * (0.5 + 0.42 * n) * (f / 260) ** 0.3) * np.sin(2 * np.pi * fn * t + n)
    s += 0.3 * bp(rng.standard_normal(len(t)), 800, 4000) * np.exp(-t * 120)  # felt hammer
    s *= env(len(t), 0.004, 0.4) * (0.4 + 0.6 * vel)
    add(mus if bus is None else bus, t0, s * 0.22, pan)

def pluck(note, t0, dur=5.0, vel=0.6, pan=0.0, slide=0.0):  # guqin-like: bright attack, long woody decay, small pitch glide
    f0 = hz(m(note)); t = tt(dur)
    f = f0 * (1 + slide * np.exp(-t * 6))
    ph = 2 * np.pi * np.cumsum(f) / SR; s = np.zeros(len(t))
    for n in range(1, 12):
        a = np.sin(np.pi * n * 0.18) / n  # plucked near the end of the string
        s += a * np.exp(-t * (0.7 + 0.55 * n)) * np.sin(n * ph)
    s += 0.15 * bp(rng.standard_normal(len(t)), 1500, 6000) * np.exp(-t * 90)
    add(mus, t0, s * env(len(t), 0.002, 0.6) * vel * 0.32, pan)

def pad(notes, t0, t1, gain=0.08, bright=900, a=2.5, r=3.0, pan_spread=0.5):
    n = int((t1 - t0) * SR); t = np.arange(n) / SR; out = np.zeros((n, 2))
    for k, note in enumerate(notes):
        f = hz(m(note) if isinstance(note, str) else note)
        for d, p in ((-0.11, -pan_spread), (0.0, 0.0), (0.13, pan_spread)):
            ff = f * 2 ** (d / 12 * 0.5); s = np.zeros(n)
            vib = 1 + 0.0025 * np.sin(2 * np.pi * (0.18 + 0.05 * k) * t + k + d * 9)
            ph = 2 * np.pi * ff * np.cumsum(vib) / SR
            for h in range(1, 9):
                if h * ff > bright * 3: break
                s += np.sin(h * ph) / h * np.exp(-(h * ff) / bright)
            out[:, 0] += s * np.sqrt((1 - p) / 2); out[:, 1] += s * np.sqrt((1 + p) / 2)
    out *= env(n, a, r)[:, None] / max(1, len(notes))
    add(mus, t0, out, gain=gain)

def drone(t0, t1, note="D2", gain=0.10):
    n = int((t1 - t0) * SR); t = np.arange(n) / SR; f = hz(m(note))
    s = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * 1.5 * f * t + 1) + 0.2 * np.sin(2 * np.pi * 2 * f * t)
    s *= 0.8 + 0.2 * np.sin(2 * np.pi * 0.05 * t)
    s = s + 0.3 * lp(rng.standard_normal(n), 220)
    add(mus, t0, s * env(n, 3, 3), gain=gain)

def bell(note, t0, dur=6.0, vel=0.5, pan=0.0, bus=None):  # glass / singing bowl
    f = hz(m(note) if isinstance(note, str) else note); t = tt(dur); s = np.zeros(len(t))
    for r, a, dcy in ((1, 1, 0.5), (2.76, 0.45, 0.9), (5.40, 0.25, 1.6), (8.93, 0.12, 2.4)):
        s += a * np.exp(-t * dcy) * np.sin(2 * np.pi * f * r * t + r) * (1 + 0.15 * np.sin(2 * np.pi * 1.3 * t * r))
    add(mus if bus is None else bus, t0, s * env(len(t), 0.003, 0.8) * vel * 0.12, pan)

def chord_piano(notes, t0, vel=0.5, spread=0.03, dur=6.0):
    for k, nn in enumerate(notes): piano(nn, t0 + k * spread, dur, vel, pan=(k / max(1, len(notes) - 1) - 0.5) * 0.6)

# ───────── sound effects ─────────
def water_drop(t0, gain=0.35, rev=False):
    t = tt(0.6); f = 1400 * np.exp(-t * 9) + 380
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 11)
    s += 0.5 * np.sin(2 * np.pi * np.cumsum(700 + 900 * t) / SR) * np.exp(-((t - 0.08) / 0.05) ** 2)  # bubble
    s += 0.25 * lp(rng.standard_normal(len(t)), 3000) * np.exp(-t * 40)
    if rev: s = s[::-1]
    add(fx, t0 - (0.6 if rev else 0.0), s, 0, gain)

def whoosh(t0, d, gain=0.12, lo=200, hi=4000, rise=True):
    n = int(d * SR); x = rng.standard_normal(n); out = np.zeros(n); seg = 4800
    for k in range(0, n, seg):
        p = k / n if rise else 1 - k / n
        blk = x[k:k + seg]
        out[k:k + len(blk)] = bp(np.pad(blk, (0, seg - len(blk))), lo + (hi - lo) * 0.2 * p, lo + (hi - lo) * p ** 1.5 + 300)[: len(blk)]
    e = np.sin(np.pi * np.arange(n) / n) ** 2
    add(fx, t0, out * e / (np.abs(out).max() + 1e-9), 0, gain)

def boom(t0, gain=0.3, f=46):
    t = tt(5); s = np.sin(2 * np.pi * f * t) * np.exp(-t * 0.9) + 0.4 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t * 1.6)
    s += 0.2 * lp(rng.standard_normal(len(t)), 700) * np.exp(-t * 1.5)
    add(fx, t0, s * env(len(t), 0.01, 1.0) / np.abs(s).max(), 0, gain)

def clack(t0, pan=0.0, gain=0.3):  # billiard balls
    t = tt(0.25); s = np.zeros(len(t))
    for f, d in ((2950, 60), (4200, 80), (6100, 110), (1650, 45)):
        s += np.sin(2 * np.pi * f * t) * np.exp(-t * d)
    s += 0.6 * bp(rng.standard_normal(len(t)), 2000, 9000) * np.exp(-t * 300)
    add(fx, t0, s / np.abs(s).max(), pan, gain)

def card_flick(t0, pan=0.0, gain=0.07):
    t = tt(0.07); s = bp(rng.standard_normal(len(t)), 1500, 7000) * np.exp(-t * 70)
    add(fx, t0, s / (np.abs(s).max() + 1e-9), pan, gain)

def riffle(t0, d=1.0, gain=0.09):
    k = 0; t = t0
    while t < t0 + d:
        card_flick(t, ((k % 2) - 0.5) * 0.6 * (1 - (t - t0) / d), gain * (0.6 + 0.4 * rng.random())); k += 1
        t += 0.012 + 0.03 * ((t - t0) / d) ** 2

def tick(t0, pan=0.0, gain=0.05, f=2600):
    t = tt(0.04); add(fx, t0, np.sin(2 * np.pi * f * t) * np.exp(-t * 200), pan, gain)

def shimmer(t0, gain=0.07, base=1318.5):
    t = tt(3.5); s = np.zeros(len(t))
    for k, r in enumerate((1, 1.335, 1.68, 2.0)):
        s += np.sin(2 * np.pi * base * r * t + k) * np.exp(-t * (1.1 + 0.3 * k)) * (0.5 + 0.5 * np.sin(2 * np.pi * (3 + k) * t))
    add(fx, t0, s * env(len(t), 0.25, 1.0) / 4, 0, gain)

def granular(t0, t1, gain=0.05, lo=1200, hi=5000, dens=(10, 120), seed=1):
    r = np.random.default_rng(seed); t = t0
    while t < t1:
        p = (t - t0) / (t1 - t0); g = tt(0.05); f = lo + (hi - lo) * r.random()
        add(fx, t, np.sin(2 * np.pi * f * g) * np.hanning(len(g)), r.uniform(-0.8, 0.8), gain * (0.3 + 0.7 * r.random()))
        t += 1 / (dens[0] + (dens[1] - dens[0]) * p)

def sand_step(t0, gain=0.16, pan=0.0):
    t = tt(0.35); s = lp(rng.standard_normal(len(t)), 2500) * (np.exp(-((t - 0.06) / 0.05) ** 2) + 0.6 * np.exp(-((t - 0.16) / 0.06) ** 2))
    s += 0.5 * np.sin(2 * np.pi * 70 * t) * np.exp(-t * 18)
    add(fx, t0, s / np.abs(s).max(), pan, gain)

def water_bed(t0, t1, gain=0.05, rush=False):
    n = int((t1 - t0) * SR); x = rng.standard_normal((n, 2))
    s = lp(x, 900 if not rush else 2200) + 0.3 * lp(x, 4000) * (1 if rush else 0.4)
    mod = 0.7 + 0.3 * np.sin(2 * np.pi * np.arange(n) / SR * 0.3)[:, None]
    add(fx, t0, s * mod * env(n, 1.5, 1.5)[:, None] / (np.abs(s).max() + 1e-9), gain=gain)

def page_turn(t0, gain=0.12):
    t = tt(0.6); s = bp(rng.standard_normal(len(t)), 600, 5000) * np.sin(np.pi * np.clip(t / 0.6, 0, 1)) ** 3 * (0.6 + 0.4 * np.sin(2 * np.pi * 23 * t))
    add(fx, t0, s / np.abs(s).max(), 0.2, gain)

# ───────── EP05 effects ─────────
def brake(t0, gain=0.22):  # cartoon brake / record stop: falling squeal + scrape
    t = tt(0.55); f = 2400 * np.exp(-t * 4.5) + 300
    s = 0.6 * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 3) + 0.5 * bp(rng.standard_normal(len(t)), 800, 5000) * np.exp(-t * 6)
    add(fx, t0, s * env(len(t), 0.005, 0.15), 0, gain)

def stamp(t0, gain=0.4):  # rubber stamp on paper: low thud + paper slap
    t = tt(0.4); s = np.sin(2 * np.pi * 85 * t) * np.exp(-t * 22) + 0.7 * bp(rng.standard_normal(len(t)), 300, 3500) * np.exp(-t * 45)
    add(fx, t0, s / np.abs(s).max(), 0, gain)

def ding(note, t0, gain=0.16, pan=0.0):
    f = hz(m(note)); t = tt(2.2); s = np.zeros(len(t))
    for r, a, d in ((1, 1, 2.2), (2.0, 0.3, 3.5), (3.0, 0.12, 5.0), (4.16, 0.08, 6)):
        s += a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * d)
    add(fx, t0, s * env(len(t), 0.002, 0.4) / 1.5, pan, gain)

def shutter(t0, gain=0.22, pan=0.0):  # camera shutter: two clicks
    for dt, g in ((0, 1), (0.055, 0.7)):
        t = tt(0.05); s = bp(rng.standard_normal(len(t)), 1500, 9000) * np.exp(-t * 160) + 0.4 * np.sin(2 * np.pi * 900 * t) * np.exp(-t * 120)
        add(fx, t0 + dt, s / np.abs(s).max(), pan, gain * g)

def pebble(t0, gain=0.12, pan=0.0):
    t = tt(0.12); s = np.zeros(len(t))
    for f, d in ((2100, 70), (3300, 90), (1300, 60)): s += np.sin(2 * np.pi * f * (1 + 0.03 * rng.random()) * t) * np.exp(-t * d)
    add(fx, t0, s / np.abs(s).max(), pan, gain)

def hiss(t0, t1, gain=0.05, g_end=1.0):
    n = int((t1 - t0) * SR); x = bp(rng.standard_normal(n), 2500, 9000)
    e = np.linspace(0.05, g_end, n) * env(n, 0.5, 0.8)
    add(fx, t0, np.stack([x, np.roll(x, 211)], 1) * e[:, None] / (np.abs(x).max() + 1e-9), gain=gain)

def murmur(t0, t1, gain=0.05):  # a room of people arguing (formant-filtered babble)
    n = int((t1 - t0) * SR); out = np.zeros(n)
    for k in range(7):
        x = rng.standard_normal(n); f = 300 + 120 * k
        y = bp(x, f, f * 2.2) * (0.5 + 0.5 * np.sin(2 * np.pi * (2.5 + 0.7 * k) * np.arange(n) / SR + k)) ** 2
        out += y
    add(fx, t0, out * env(n, 0.6, 1.0) / (np.abs(out).max() + 1e-9), 0.1, gain)

def projector(t0, t1, gain=0.035):
    t = t0
    while t < t1: tick(t, 0.2, gain, 1800 + 300 * rng.random()); t += 1 / 18

# ═════════════════ the score (A minor; the electron = E6 bell) ═════════════════
PENT = ["A4", "C5", "D5", "E5", "G5", "A5", "C6"]
# 01 cold open: dusk pad, a single "point"
pad(["A2", "E3", "B3", "C4", "E4"], 0.0, T["game"] + 0.3, gain=0.06, a=1.5, r=0.6)
bell("E6", T["hot"] + 0.2, 5, 0.45)
ding("E6", T["claim"] + 1.25, 0.12)                          # "你一看"
for k, nn in enumerate(["A3", "C4", "E4"]): piano(nn, T["claim"] + 0.1 + k * 0.5, 3, 0.35, pan=-0.2 + 0.2 * k)
# 02 木头人: pizzicato running figure — then a dead stop
bpm = 138; step = 60 / bpm / 2; t = T["game"]; k = 0
FIG = ["A4", "E5", "C5", "E5", "D5", "G5", "E5", "C5", "A4", "C5", "D5", "E5", "G5", "E5", "D5", "C5"]
while t < T["turn"] - 0.02:
    pluck(FIG[k % len(FIG)], t, 0.6, 0.55 + 0.15 * (k % 4 == 0), pan=((k % 2) - 0.5) * 0.5); k += 1
    if k % 4 == 0: pluck("A2" if (k // 8) % 2 == 0 else "E2", t, 0.8, 0.5)
    t += step
brake(T["turn"] - 0.05, 0.26)
pad(["A2", "E3", "A3", "C4"], T["turn"] + 1.4, T["ep"] + 0.6, gain=0.045, a=2.5, r=1.0)
bell("E6", T["know"] + 0.4, 4, 0.3)
# 04 title
drone(T["ep"], T["how"] + 0.5, "A1", 0.06)
for k, nn in enumerate(["A3", "E4", "B4", "C5"]): piano(nn, T["title"] + 0.3 + k * 0.42, 4, 0.45, pan=-0.3 + 0.2 * k)
chord_piano(["F3", "C4", "A4", "E5"], T["half"] + 0.2, 0.42, 0.06, 5)
chord_piano(["G3", "D4", "B4", "E5"], T["notYou"] + 0.2, 0.42, 0.06, 5)
shimmer(T["notYou"] + 2.4, 0.05, 1318.5)                     # the dust in the beam
# 05 the experiment: soft quarter-note pulse; each landing is a tiny tick
pad(["A2", "E3", "C4", "E4", "B4"], T["how"], T["wave"] + 0.5, gain=0.05, a=2, r=1.2)
for i in range(int((T["wave"] - T["fire"]) / (60 / 72))):
    piano("A3" if i % 4 else "E3", T["fire"] + i * 60 / 72, 1.6, 0.22, pan=0.0)
for i in range(1, 10): tick(T["hit"] + (i - 0.5) / 4, 0.3, 0.06, 3000)     # first electrons, one by one
granular(T["k"], T["fr"] + 2.2, 0.03, 2400, 6000, (14, 170), seed=3)
# 06 waves → 跟它自己 → 一支队伍
pad(["A2", "E3", "G3", "B3", "D4", "E4"], T["wave"], T["team"], gain=0.07, bright=1400, a=0.8, r=1.0)
water_bed(T["both"], T["one"] + 0.5, 0.03)
bell("E6", T["one"] + 0.3, 3, 0.35); bell("E6", T["self"] + 0.4, 4, 0.35, pan=-0.4); bell("B5", T["self"] + 0.42, 4, 0.3, pan=0.4)
t = T["team"]; k = 0
while t < T["run2"] - 0.1:
    pluck(FIG[(k * 3) % len(FIG)], t, 0.5, 0.45, pan=((k % 2) - 0.5) * 0.6); k += 1; t += step * 2
stamp(T["run2"] + 0.5)
# 07 detector: a low watchful drone; the eye opens; stones
drone(T["det"], T["tono"], "E2", 0.07)
shimmer(T["det"] + 0.9, 0.05, 987.8)
whoosh(T["gone"] - 0.1, 0.7, 0.08, 300, 2200, rise=False)
for i in range(14): pebble(T["stone"] + i * 0.3, 0.07, -0.3 + 0.6 * (i % 3) / 2)
stamp(T["stand"] + 0.4); stamp(T["stand"] + 1.0)
chord_piano(["C4", "E4", "G4"], T["stand"] + 1.1, 0.35, 0.05, 3)
# 08 Tonomura: projector + a hopeful rising line
projector(T["tono"], T["why"])
for k, nn in enumerate(["A3", "C4", "E4", "A4", "C5"]): piano(nn, T["shot"] + k * 0.85, 3.5, 0.4, pan=-0.4 + 0.2 * k)
# 09 two paths
pad(["D3", "A3", "C4", "F4"], T["why"], T["people"], gain=0.05, a=1.5, r=1)
piano("E5", T["lr"] + 0.5, 2, 0.35, pan=-0.5); piano("B4", T["lr"] + 1.6, 2, 0.35, pan=0.5)
chord_piano(["A3", "E4", "B4", "C5"], T["share"] + 0.2, 0.4, 0.05, 4)
for k, nn in enumerate(["E4", "D4", "B3"]): piano(nn, T["known"] + 0.3 + k * 0.35, 2.5, 0.35)
piano("E2", T["byWho"] + 0.6, 4, 0.55)
# 10 consciousness: dreamy, then the strike
pad(["F3", "C4", "E4", "G4", "B4"], T["people"], T["care"] + 0.5, gain=0.07, bright=1600, a=1.2, r=1.2)
shimmer(T["mind"] + 0.3, 0.05, 1568)
whoosh(T["later"] + 0.55, 0.5, 0.06, 1500, 6000)
piano("A2", T["care"] + 0.1, 4, 0.4); piano("E3", T["care"] + 0.15, 4, 0.3)
# 11 collision, record, the three beats
tick(T["rec"], 0.0, 0.18, 2200); ding("B6", T["rec"] + 0.02, 0.08, 0.3)
whoosh(T["rec"] + 0.05, 1.2, 0.05, 1500, 7000)
pad(["A2", "E3", "B3", "E4"], T["touch"], T["light"] - 0.3, gain=0.045, a=1, r=1)
ding("E6", T["light"] + 0.9, 0.18, -0.4); stamp(T["light"] + 0.9, 0.3)
ding("E6", T["detector"] + 1.0, 0.18, 0.0); stamp(T["detector"] + 1.0, 0.3)
r_ = np.random.default_rng(8)
for i in range(46): ding(PENT[r_.integers(len(PENT))].replace("4", "6").replace("5", "6"), T["air"] + 0.25 + i * 0.035 + 0.02 * r_.random(), 0.06, r_.uniform(-0.8, 0.8))
stamp(T["air"] + 1.2, 0.35)
# 12 Vienna: lab pulse, gas hiss, the registry form, the ripple
drone(T["y2003"], T["notLook"], "A1", 0.05)
for i in range(int((T["notLook"] - T["y2003"]) / 0.8)): piano("A3" if i % 2 else "E3", T["y2003"] + i * 0.8, 1.4, 0.2)
hiss(T["gas"] + 0.3, T["noEye"] + 1, 0.05, 1.0)
for dt in (T["noEye"] + 1.3, T["noEye"] + 2.3, T["noAddr"] + 0.6): tick(dt, 0.1, 0.12, 1500); pebble(dt + 0.02, 0.05)
whoosh(T["tell"] + 0.5, 1.6, 0.09, 200, 3000)
# 13 earth
pad(["C3", "G3", "D4", "E4", "B4"], T["notLook"], T["key"] + 0.3, gain=0.08, bright=1600, a=0.8, r=0.8)
bell("G5", T["collide"] + 0.1, 5, 0.35)
# 14 the key: velvet low piano; 不能 stamp; rain; shutter bursts; then silence
for k, nn in enumerate(["A2", "E3", "C4"]): piano(nn, T["key"] + 0.3 + k * 0.6, 4, 0.35)
stamp(T["no"] + 0.05, 0.45)
granular(T["every"], T["privacy"], 0.03, 3000, 8000, (30, 120), seed=9)
t = T["privacy"] + 0.05
while t < T["privacy"] + 2.2: shutter(t, 0.16 * (0.6 + 0.4 * rng.random()), rng.uniform(-0.7, 0.7)); t += 0.07 + 0.1 * rng.random()
# 15 quantum insole: deadpan product jingle + stamp; roller skates
for k, nn in enumerate(["C6", "E6", "G6"]): ding(nn, T["insole"] + 0.2 + k * 0.18, 0.1)
stamp(T["insole"] + 1.6, 0.42)
granular(T["times"], T["quantum"], 0.025, 2500, 6000, (40, 80), seed=4)
whoosh(T["feet"] + 0.45, 0.6, 0.08, 600, 5000)
# 16 Einstein's moon: tender solo piano, then the moon itself
for k, (nn, dt) in enumerate([("A3", 0), ("E4", 0.5), ("C5", 1.0), ("F3", 2.6), ("C4", 3.1), ("A4", 3.6), ("C3", 5.2), ("G3", 5.7), ("E4", 6.2), ("G3", 7.8), ("D4", 8.3), ("B4", 8.8)]):
    piano(nn, T["einstein"] + 0.2 + dt, 4, 0.36, pan=-0.3 + 0.3 * (k % 3))
chord_piano(["F3", "C4", "A4", "E5"], T["moonQ"], 0.4, 0.07, 5)
pad(["C3", "G3", "E4", "B4", "D5"], T["today"], T["eastWest"] + 0.5, gain=0.08, bright=1500, a=1, r=1)
granular(T["sun"], T["enough"] + 1.5, 0.025, 3000, 7000, (10, 40), seed=6)
pluck("C5", T["enough"] + 0.6, 2, 0.4)                       # 够够的 — a small wink
# 17 Wang Yangming: guqin pentatonic; 同归于寂 → silence; 一时明白起来 → bloom
for k, (nn, dt, sl) in enumerate([("A3", 0, 0.02), ("E4", 1.1, 0), ("D4", 2.0, -0.02), ("C4", 3.4, 0), ("A3", 5.0, 0.03), ("G3", 6.2, 0), ("A3", 7.4, 0)]):
    pluck(nn, T["eastWest"] + 0.4 + dt, 5, 0.55, pan=-0.2 + 0.1 * k, slide=sl)
for k, (nn, dt) in enumerate([("E4", 0), ("D4", 1.4), ("C4", 2.6), ("A3", 4.2)]): pluck(nn, T["wang"] + 3.4 + dt, 5, 0.45, slide=0.02 * (k % 2))
drone(T["q1"], T["q2"] + 0.5, "A1", 0.05)
for k, nn in enumerate(["A4", "C5", "D5", "E5", "G5", "A5", "C6", "D6"]): pluck(nn, T["q2"] + 1.4 + k * 0.16, 4, 0.4, pan=-0.5 + k * 0.14)
shimmer(T["q2"] + 1.6, 0.06, 1318.5)
# 18 Berkeley: candle hush + bell
hiss(T["berk"], T["phys"], 0.012, 0.6)
bell("A5", T["berk"] + 0.6, 6, 0.4); bell("E5", T["esse"] + 0.1, 6, 0.3)
# 19 flowers
pad(["F3", "C4", "E4", "A4"], T["phys"], T["same"] + 0.5, gain=0.06, a=1.2, r=1)
for k, nn in enumerate(["C4", "E4", "G4", "B4"]): piano(nn, T["notYours"] + 0.2 + k * 0.3, 3, 0.3)
chord_piano(["F3", "A3", "C4", "E4", "G4"], T["beauty"] + 0.2, 0.48, 0.07, 6)
for k, nn in enumerate(["A3", "C4", "E4"]): pluck(nn, T["same"] + 0.3 + k * 0.8, 4, 0.4)
pad(["D3", "A3", "E4", "G4"], T["same"], T["solved"] + 0.3, gain=0.06, a=1, r=1)
bell("E6", T["world"] + 0.6, 5, 0.35)
# 20 open question
pluck("E5", T["solved"] + 0.4, 1, 0.4); pluck("B4", T["solved"] + 0.7, 1, 0.35)
stamp(T["half2"] + 0.4)
pad(["A2", "E3", "C4", "E4"], T["knew"], T["collapse"], gain=0.05, a=1, r=0.6)
ding("E6", T["here"] + 1.2, 0.1, 0.3); ding("D6", T["here"] + 2.3, 0.08, -0.3)
whoosh(T["collapse"] + 0.1, 2.6, 0.1, 300, 5000); ding("E6", T["collapse"] + 2.8, 0.14)
for k in range(6): bell(["E5", "G5", "B5", "D6", "E6", "G6"][k], T["all"] + 0.3 + k * 0.32, 4, 0.28, pan=-0.6 + 0.24 * k)
pad(["C3", "G3", "D4", "E4"], T["otherW"], T["argue"], gain=0.05, a=1, r=0.6)
whoosh(T["swipe"] + 0.55, 0.5, 0.1, 800, 6000)
for k, nn in enumerate(["G5", "C6"]): ding(nn, T["thanks"] + 0.2 + k * 0.15, 0.08)
murmur(T["argue"], T["back"] + 0.2, 0.05); stamp(T["argue"] + 1.4, 0.4)
# 21–22 ending: the motif returns, warmer → C major
pad(["A2", "E3", "C4", "E4", "B4"], T["back"], T["so"], gain=0.06, a=1, r=0.8)
bell("E6", T["each"] + 0.2, 5, 0.4)
chord_piano(["F3", "C4", "A4"], T["right"] + 0.3, 0.42, 0.06, 4)
chord_piano(["G3", "D4", "B4"], T["wrong"] + 0.3, 0.42, 0.06, 4)
shimmer(T["dust"] + 0.4, 0.06)
pad(["A2", "E3", "C4", "G4"], T["whyThis"], T["dunno"] + 0.6, gain=0.06, a=1.5, r=0.8)
chord_piano(["A3", "C4", "E4", "G4"], T["dunno"], 0.38, 0.07, 5)
chord_piano(["C2", "G2", "C3", "E3", "G3", "D4", "E4", "G4"], T["explore"], 0.55, 0.06, 9)
pad(["C3", "G3", "E4", "G4", "D5"], T["explore"], DUR, gain=0.09, a=0.6, r=4.0)
shimmer(T["explore"] + 0.2, 0.06)
bell("E6", T["explore"] + 3.3, 5, 0.4)

# ───────── reverb (synthetic stereo IR) ─────────
def reverb(x, dec=3.2, wet=0.35, pre=0.02):
    n = int(dec * 1.6 * SR); t = np.arange(n) / SR
    ir = rng.standard_normal((n, 2)) * np.exp(-t * 6.9 / dec)[:, None]
    ir = lp(ir, 5000); ir[: int(pre * SR)] = 0; ir /= np.sqrt((ir ** 2).sum(0))
    L = len(x) + n; F = 1 << int(np.ceil(np.log2(L)))
    y = np.fft.irfft(np.fft.rfft(x, F, axis=0) * np.fft.rfft(ir, F, axis=0), F, axis=0)[: len(x)]
    return x * (1 - wet) + y * wet * 3.0

print("reverb…", flush=True)
mus = reverb(mus, 3.6, 0.42)
fx = reverb(fx, 1.8, 0.18)

# ───────── mix: duck music under the voice ─────────
def read_wav(p):
    with wave.open(p) as w:
        a = np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, w.getnchannels()) / 32768.0
    return a if a.shape[1] == 2 else np.repeat(a, 2, 1)
vo = read_wav(os.path.join(D, "audio", "vo_edit.wav"))
vo = np.pad(vo, ((0, max(0, N - len(vo))), (0, 0)))[:N]
blk = 480; e = np.sqrt((vo[: N // blk * blk].mean(1).reshape(-1, blk) ** 2).mean(1))
act = (e > 0.012).astype(float)
k = int(0.35 * SR / blk); act = np.convolve(act, np.ones(2 * k + 1) / (2 * k + 1), "same").clip(0, 1)  # attack/release ~0.35 s
duck = np.repeat(1 - 0.45 * act, blk); duck = np.pad(duck, (0, N - len(duck)), constant_values=1)[:, None]

def wr(p, y):
    with wave.open(p, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(y, -1, 1) * 32767).astype(np.int16).tobytes())

def norm(x, peak): return x * (peak / (np.abs(x).max() + 1e-9))
mus = norm(mus, 0.5); fx = norm(fx, 0.5)
wr(os.path.join(D, "audio", "score.wav"), mus); wr(os.path.join(D, "audio", "sfx.wav"), fx)
MUS_G, FX_G = float(os.environ.get("MUS_G", "0.60")), float(os.environ.get("FX_G", "0.42"))
mix = vo + mus * duck * MUS_G + fx * FX_G
tmp = os.path.join(D, "audio", "mix_pre.wav"); wr(tmp, norm(mix, 0.9))
out = os.path.join(D, "audio", "mix.wav")
st = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", tmp, "-af", "loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr
js = json.loads(st[st.rindex("{"): st.rindex("}") + 1])
subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", tmp, "-af",
                f"loudnorm=I=-16:TP=-1.5:LRA=11:measured_I={js['input_i']}:measured_TP={js['input_tp']}:measured_LRA={js['input_lra']}:measured_thresh={js['input_thresh']}:offset={js['target_offset']}:linear=true",
                "-ar", "48000", out], check=True)
os.remove(tmp)
print("mix.wav written; pre-norm loudness", js["input_i"], "LUFS")
