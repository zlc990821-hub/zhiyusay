"""EP04 score + sound design + mix (all self-made, no licensing issues).

Usage: python3 -I tools/ep04_audio.py episodes/EP04_时间
Writes audio/score.wav (music), audio/sfx.wav, audio/mix.wav (voice + ducked music + sfx, -16 LUFS).
Cue times are anchored to subtitle lines exactly like studio/src/ep04/timing.ts.

Musical idea: one small motif (D–F–A–G, "a drop falling and spreading") in D minor.
 - science sections: felt piano + warm pad; eastern sections: plucked-string (guqin-like) pentatonic + water;
 - the reversal is heard backwards (the same audio, reversed); where time "freezes" the music stops.
"""
import json, os, subprocess, sys, wave
import numpy as np

D = sys.argv[1]
SR = 48000
DUR = 328.75
N = int(DUR * SR)
rng = np.random.default_rng(4)
subs = json.load(open(os.path.join(D, "subtitles.json")))

def at(prefix, end=False):
    for s in subs:
        if s["text"].startswith(prefix):
            return s["end"] if end else s["start"]
    raise SystemExit(f"no subtitle starting with {prefix}")

T = {k: at(v) for k, v in dict(
    drop="往一杯清水里", rev="现在，把这段画面", fake="你一眼就知道", say="可要你说出", which="违反了哪一条", phys="物理学家也说不出来",
    why="那它为什么从来不", bigger="这件事，比看上去", same="都是同一个问题", title="时间，为什么只能向前", balls="先看两颗台球", hit="它们迎面撞上",
    back="倒过来放，还是", cantTell="你分不出", laws="物理学最基本", notIn="时间的方向，不在定律里", where="那它藏在哪儿", deck="藏在一副扑克牌里",
    order="按花色", one="这种顺序", shuf="洗一次", num="8 后面", earth="比地球上的原子", life="所以你洗一辈子牌", noBan="没有谁禁止", onePath="只是整齐的路",
    many="乱的路多到", ink="墨也一样", lots="散开的方式", name="物理学家给", shang="叫熵", boltz="一百五十年前", losch="他的朋友洛施密特", step="你算的每一步",
    how="凭什么结果", hitk="这一问", ans="玻尔兹曼的回答", howSmall="小到什么程度", self="那滴墨自己聚回去", sun="你等到太阳熄灭", tail="不过，这个回答",
    shuffle="牌要越洗越乱", first="一开始，得先是", uni="宇宙的那副新牌", ripple="起伏只有十万分之一", grav="对引力来说", since="从那以后", gal="星系聚拢",
    light="光和热撒向太空", who="可是，谁排好了", noAns="科学到今天", conf="两千五百年前", quote="“逝者如斯夫", river="时间像河水", why2="可河水为什么",
    tdrop="时间的落差", today="就是那副排好的新牌", more="还有一件事", beach="看看沙滩上的脚印", tomorrow="可沙滩上", stepIn="踩出一个脚印", up="熵增加了",
    record="记录，只能", memory="记忆，就是", feel="你感觉时间在流", flow="可时间，真的在流吗", y1955="1955 年 3 月", letter="爱因斯坦给他的家人",
    l5="只是一种顽固的幻觉", month="一个月后", rel="他这么说", simul="远处两件事", obs="运动状态不同", noNow="宇宙里，没有", some="于是有人认为",
    bookP="就像一本书", page="你只是正读到", seng="一千六百年前", jh="“江河竞注而不流", rush="江河奔腾", noDrop="可没有一滴水", apart="只是隔着",
    argue="这个问题，物理学家", backInk="回到那一滴墨", because="可正因为", late="也有了“来不及”", aug0="差不多和僧肇", q1="“时间是什么",
    today2="今天的物理学", dunno="不知道，", explore="所以，继续探索").items()}
T_IMPACT = T["drop"] + 1.45
T_FWD1 = T["rev"] + 2.35
T_REV0, T_REV1 = T_FWD1 + 0.15, T["fake"] - 0.35
T_LEAP = T_REV1 + 0.05
T_NEXT = T["explore"] + 3.0
END_IMPACT = T["backInk"] + 1.0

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

# ═════════════════ the score ═════════════════
MOTIF = ["D5", "F5", "A5", "G5"]

# 0 – cold open: dark water, the drop, a swell that is then heard backwards
drone(0.0, T["same"] + 2.0, "D2", 0.09)
water_bed(0.0, T["same"] + 1.5, 0.035)
water_drop(T_IMPACT, 0.4)
fwd = np.zeros((int((T_FWD1 - T_IMPACT) * SR), 2))
_m = mus; mus = np.zeros_like(mus)  # build the forward cue on its own bus so it can be reversed
pad(["D3", "A3", "D4", "F4"], T_IMPACT, T_FWD1 + 0.3, gain=0.10, a=4.0, r=1.0)
for k, nn in enumerate(MOTIF): piano(nn, T_IMPACT + 0.6 + k * 1.1, 5, 0.35, pan=-0.2 + 0.13 * k)
seg = mus[int(T_IMPACT * SR): int(T_FWD1 * SR)].copy()
mus = _m; add(mus, T_IMPACT, seg)
revseg = seg[::-1]; revseg = revseg[: int((T_LEAP - T_REV0) * SR)]
# time-compressed reversal (play the reversed cue faster so it lands on the leap)
idx = np.linspace(0, len(seg) - 1, int((T_LEAP - T_REV0) * SR)).astype(int)
add(mus, T_REV0, seg[::-1][idx] * np.linspace(0.6, 1.2, len(idx))[:, None])
water_drop(T_LEAP + 0.05, 0.4, rev=True)
# "假的" — silence, then the laws: a quiet piano pulse
for k in range(12):
    t0 = T["say"] + 0.4 + k * 1.0
    if t0 > T["why"] - 0.5: break
    piano(["D4", "A4", "F4", "A4"][k % 4], t0, 3, 0.28, pan=0.15 * ((k % 2) * 2 - 1))
for k in range(4): tick(T["which"] + k * 0.75 + 0.55, pan=(-0.5 if k < 2 else 0.5), gain=0.06, f=1800)
# forward again, pulling back → river → title
pad(["D3", "A3", "C4", "F4"], T["why"], T["title"] + 1.0, gain=0.09, a=3, r=1.5)
for k, nn in enumerate(MOTIF * 2): piano(nn, T["why"] + 0.3 + k * 1.2, 4, 0.3 + 0.03 * k, pan=-0.3 + 0.08 * k)
whoosh(T["same"] - 0.3, 2.4, 0.08, 300, 5000)
boom(T["title"] - 0.05, 0.22, 44)
chord_piano(["D3", "A3", "D4", "F4", "A4", "D5"], T["title"], 0.6, 0.05, 7)
pad(["D3", "A3", "F4", "A4", "D5"], T["title"], T["balls"] + 1.5, gain=0.10, a=0.3, r=2.0)
shimmer(T["title"] + 0.1, 0.06)

# billiards: clean, sparse; the balls click
pulse_notes = ["A3", "E4", "A3", "D4"]
for k in range(int((T["notIn"] - T["balls"]) / 0.75)):
    pluck(pulse_notes[k % 4], T["balls"] + k * 0.75, 1.6, 0.22, pan=0.3 * ((k % 2) * 2 - 1))
clack(T["hit"] + 1.3, 0, 0.32)
clack(T["back"] + 1.3, 0, 0.32)
split = T["cantTell"] - 0.4
clack(split + 0.8 + 1.3, -0.45, 0.26); clack(split + 0.8 + 1.3 + 0.004, 0.45, 0.26)
pad(["F3", "C4", "A4"], T["laws"], T["notIn"] + 0.2, gain=0.06)
boom(T["notIn"], 0.18, 40)
chord_piano(["D3", "A3", "F4", "C5"], T["notIn"], 0.5, 0.06, 6)

# the deck: a gentle arpeggio; card sounds follow the animation
deck_prog = [["D3", "A3", "D4", "F4"], ["A#2", "F3", "A#3", "D4"], ["F3", "C4", "F4", "A4"], ["C3", "G3", "C4", "E4"]]
k = 0; t0 = T["deck"]
while t0 < T["ink"] - 0.6:
    ch = deck_prog[(k // 8) % 4]; piano(ch[[0, 2, 1, 3, 2, 3, 1, 2][k % 8]] if k % 8 else ch[0], t0, 2.5, 0.26 + (0.08 if k % 8 == 0 else 0), pan=0.2 * np.sin(k))
    k += 1; t0 += 0.42
for c in range(4): pad(deck_prog[c], T["deck"] + c * 8 * 0.42, T["deck"] + (c + 1) * 8 * 0.42 + 0.4, gain=0.05, a=0.8, r=0.8)
pad(deck_prog[0], T["deck"] + 4 * 8 * 0.42, T["ink"], gain=0.05, a=0.8, r=1.0)
shimmer(T["deck"], 0.05)
for i in range(52): card_flick(T["order"] + i * 0.025 + 0.3, (i % 13 / 12 - 0.5) * 0.8, 0.05)
riffle(T["shuf"], 1.2, 0.09)
boom(T["num"], 0.16, 52)
for k in range(28): tick(T["num"] + k * 0.05, (k / 27 - 0.5) * 0.8, 0.025, 3200)
whoosh(T["earth"] - 0.1, 1.2, 0.06, 300, 3000)
for k in range(int((T["noBan"] - T["life"]) / 0.3)): riffle(T["life"] + k * 0.3, 0.22, 0.045)
whoosh(T["noBan"] + 0.1, 1.4, 0.06, 2000, 400, rise=False)
shimmer(T["onePath"] + 0.2, 0.05, 1046.5)
granular(T["many"], T["ink"] - 0.6, 0.03, dens=(15, 160), seed=3)

# ink again → 熵
drone(T["ink"] - 0.4, T["shang"] + 2.0, "D2", 0.07)
water_drop(T["lots"], 0.3)
granular(T["name"] + 0.4, T["shang"] - 0.05, 0.03, 600, 2400, dens=(150, 20), seed=5)
boom(T["shang"], 0.2, 41)
chord_piano(["D2", "A2", "F3", "C4", "E4", "A4"], T["shang"], 0.55, 0.05, 7)
shimmer(T["shang"] + 0.05, 0.06, 987.8)

# Boltzmann & Loschmidt: darker, a question, an answer
pad(["D2", "A2", "D3", "F3"], T["boltz"] - 0.5, T["step"] + 0.3, gain=0.09, bright=500)
for k, nn in enumerate(["A4", "G4", "F4", "E4", "D4", "E4", "F4", "A4"]): piano(nn, T["boltz"] + 0.5 + k * 1.05, 4, 0.3)
pad(["D2", "G#2", "D3", "F3", "B3"], T["step"], T["ans"] + 0.2, gain=0.08, bright=600)  # unresolved (tritone)
for k in range(5): tick(T["step"] + 0.2 + k * 0.3 + 0.2, (k / 4 - 0.5), 0.05, 1500)
whoosh(T["how"] - 1.0, 1.5, 0.07, 200, 3000)
boom(T["hitk"], 0.2, 38)
chord_piano(["D3", "A3", "D4", "F#4", "A4"], T["ans"], 0.5, 0.06, 7)  # the answer: major
pad(["D3", "A3", "F#4", "A4"], T["ans"], T["howSmall"] + 0.3, gain=0.08)
shimmer(T["ans"] + 0.5, 0.05)
# the ink tries to gather, stutters, gives up; the sun dies
drone(T["self"] - 0.6, T["tail"] + 0.8, "D2", 0.08)
for k in range(5): whoosh(T["self"] + k * 0.42, 0.5, 0.035, 2500, 600, rise=False)
t = tt(3.5); add(mus, T["sun"] + 0.3, np.sin(2 * np.pi * np.cumsum(220 * np.exp(-t * 0.5)) / SR) * env(len(t), 0.5, 1.5) * 0.05)
# the tail: a fresh deck → the universe
shimmer(T["tail"] + 0.2, 0.05, 880)
whoosh(T["shuffle"] - 0.2, 1.4, 0.06, 1500, 6000)
pad(["F3", "C4", "F4", "A4"], T["shuffle"], T["uni"] + 0.5, gain=0.07)
for k, nn in enumerate(MOTIF): piano(nn, T["first"] + k * 0.5, 3, 0.35)
# the even sea: a pure, high, almost still tone; then gravity gathers it
pad(["D5", "A5"], T["uni"], T["since"] + 1.0, gain=0.05, bright=3000, a=2.5)
pad(["D2", "A2", "D3"], T["uni"] + 1.0, T["who"] + 1.0, gain=0.06, a=6.0)
pad(["D3", "A3", "C4", "F4", "A4", "E5"], T["since"], T["who"] + 0.5, gain=0.09, a=4.0, r=1.0)
granular(T["since"], T["light"], 0.025, 300, 1500, dens=(5, 90), seed=8)
for k in range(9): bell(["A5", "E6", "D6", "C6", "F6", "A6", "E6", "D6", "C7"][k], T["gal"] + k * 0.27, 4, 0.45, pan=np.sin(k * 1.7) * 0.7)
whoosh(T["light"], 2.4, 0.07, 3000, 300, rise=False)
# who arranged the deck? everything gathers to a point; silence
whoosh(T["who"] + 0.2, 2.6, 0.08, 300, 6000)
bell("D6", T["noAns"] + 0.3, 6, 0.4)

# Confucius (paper): plucked strings, pentatonic, water
PENT = ["D4", "F4", "G4", "A4", "C5", "D5", "F5"]
water_bed(T["conf"] - 0.5, T["more"] + 0.5, 0.04)
drone(T["conf"], T["more"] + 0.5, "D2", 0.06)
for k, (nn, d) in enumerate([("A4", 0), ("D5", 1.3), ("C5", 2.2), ("A4", 3.1), ("G4", 4.6), ("F4", 6.2), ("D4", 7.0)]):
    pluck(nn, T["conf"] + 0.4 + d, 6, 0.55, pan=-0.2 + 0.07 * k, slide=0.015 if k % 3 == 2 else 0)
for k, nn in enumerate(["D5", "C5", "A4", "G4", "A4"]): pluck(nn, T["river"] + k * 0.9, 5, 0.45, pan=0.3 - 0.15 * k)
for k, nn in enumerate(["F5", "D5", "C5", "A4", "G4", "F4", "D4"]): pluck(nn, T["why2"] + 0.6 + k * 0.55, 4, 0.4, pan=-0.4 + 0.12 * k)  # downhill
pluck("D3", T["tdrop"], 7, 0.6, slide=-0.02)

# footprints: quiet, steps in sand
pad(["D3", "A3", "E4"], T["more"], T["memory"], gain=0.06, a=3)
for k in range(6): sand_step(T["beach"] + 0.15 + k * 0.5, 0.2, pan=-0.6 + 0.24 * k)
for k, nn in enumerate(["E5", "D5", "A4"]): bell(nn, T["tomorrow"] + 0.5 + k * 0.4, 4, 0.3, pan=0.6)
sand_step(T["stepIn"] + 0.2, 0.3)
granular(T["stepIn"] + 0.25, T["stepIn"] + 1.2, 0.03, 2000, 7000, dens=(200, 30), seed=9)
# memory: warm, slowly pulsing — until the flow stops dead
pad(["D3", "F3", "A3", "C4", "E4"], T["memory"] - 0.2, T["flow"] + 0.05, gain=0.09, a=1.5, r=0.05)
for k in range(int((T["flow"] - T["memory"]) / 0.6)): piano(["D4", "A4", "E4", "A4"][k % 4], T["memory"] + k * 0.6, 2, 0.22)

# Einstein & Besso: solo piano, tender
for k, (nn, d, v) in enumerate([("A3", 0, .3), ("E4", .6, .25), ("C5", 1.2, .35), ("B4", 2.4, .3), ("A4", 3.6, .35), ("E4", 4.8, .25),
                                ("F4", 6.0, .35), ("C5", 6.6, .3), ("A4", 7.8, .35), ("G4", 9.0, .3), ("E4", 10.2, .3), ("A4", 12.0, .35),
                                ("D4", 13.2, .3), ("F4", 13.8, .3), ("A4", 14.4, .35), ("E5", 15.6, .4), ("D5", 16.8, .3)]):
    piano(nn, T["y1955"] + 0.3 + d, 5, v, pan=0.2 * np.sin(k))
for k, ch in enumerate([["A2", "E3"], ["F2", "C3"], ["D2", "A2"], ["E2", "B2"]]):
    for nn in ch: piano(nn, T["y1955"] + 0.3 + k * 4.2, 6, 0.25)
pad(["A2", "E3", "C4"], T["letter"], T["month"], gain=0.05, a=4)
piano("A1", T["month"] + 0.2, 7, 0.5); piano("A2", T["month"] + 0.2, 7, 0.35)
# relativity: crystalline; the two flashes (left, right); the book
pad(["E3", "B3", "F#4", "A4"], T["rel"] + 0.5, T["seng"] - 0.5, gain=0.07, a=3, bright=2000)
for k in range(int((T["seng"] - T["simul"]) / 0.5)): bell(["E5", "B5", "F#5", "A5", "D6", "A5"][k % 6], T["simul"] + k * 0.5, 2.5, 0.18, pan=0.5 * np.sin(k * 0.9))
bell("E6", T["simul"] + 0.6, 4, 0.7, pan=-0.7); bell("E6", T["simul"] + 0.6, 4, 0.7, pan=0.7)
whoosh(T["obs"] + 0.1, 1.4, 0.05, 600, 3500)
page_turn(T["bookP"] + 0.2); page_turn(T["page"] + 0.1, 0.1)
shimmer(T["page"] + 0.3, 0.05, 1174.7)

# Sengzhao (paper): the river rushes … and freezes
drone(T["seng"] - 0.5, T["backInk"], "D2", 0.06)
for k, (nn, d) in enumerate([("D5", 0.4), ("A4", 1.6), ("G4", 2.4), ("F4", 3.2), ("D4", 5.0)]): pluck(nn, T["seng"] + d, 6, 0.5, pan=0.15 * k - 0.3)
for k, nn in enumerate(["A4", "C5", "D5", "F5", "D5", "C5", "A4"]): pluck(nn, T["jh"] + k * 0.32, 4, 0.5, pan=0.4 - 0.13 * k)
FREEZE = T["noDrop"] + 0.5
water_bed(T["rush"] - 0.6, FREEZE, 0.10, rush=True)
for k in range(8): pluck(PENT[(k * 3) % 7], T["rush"] + k * 0.22, 2.0, 0.4, pan=np.sin(k))
cut = int(FREEZE * SR); fx[cut: cut + int(1.2 * SR)] *= np.linspace(0, 1, int(1.2 * SR))[:, None] ** 3; mus[cut: cut + int(1.2 * SR)] *= np.linspace(0, 1, int(1.2 * SR))[:, None] ** 3
bell("D4", FREEZE, 9, 0.9)  # a singing bowl in the stillness
for k, nn in enumerate(["D4", "F4", "A4", "C5", "A4"]): pluck(nn, T["apart"] + k * 1.2, 5, 0.4, pan=-0.5 + 0.25 * k)

# ending: the drop again; the motif returns, warmer
drone(T["backInk"], T_NEXT, "D2", 0.07)
water_bed(T["backInk"], T["late"] + 1.0, 0.03)
water_drop(END_IMPACT, 0.4)
pad(["D3", "A3", "D4", "F4"], END_IMPACT, T["late"] + 0.5, gain=0.09, a=3)
for k, nn in enumerate(MOTIF + ["F5", "E5", "D5"]): piano(nn, END_IMPACT + 0.6 + k * 1.15, 5, 0.33, pan=-0.2 + 0.07 * k)
chord_piano(["A#2", "F3", "A#3", "D4", "F4"], T["late"], 0.42, 0.08, 6)
pad(["A#2", "F3", "D4", "A4"], T["late"], T["aug0"] + 1.0, gain=0.07)
pad(["F2", "C3", "A3", "C4", "E4"], T["aug0"], T["today2"] + 0.5, gain=0.07, a=2)
for k, nn in enumerate(["C5", "A4", "F4", "G4", "A4", "E4"]): piano(nn, T["aug0"] + 0.5 + k * 1.6, 5, 0.28, pan=0.1 * k - 0.25)
pad(["D3", "A3", "D4", "E4", "A4"], T["today2"], T["dunno"] + 0.5, gain=0.07, a=2)
chord_piano(["D3", "A3", "D4", "F4", "A4"], T["dunno"], 0.4, 0.07, 5)
chord_piano(["D2", "A2", "D3", "F#3", "A3", "D4", "F#4", "A4"], T["explore"], 0.55, 0.06, 9)  # "继续探索": D major — open, hopeful
pad(["D3", "A3", "F#4", "A4", "D5"], T["explore"], DUR, gain=0.09, a=0.6, r=4.5)
shimmer(T["explore"] + 0.2, 0.06)
for k, nn in enumerate(MOTIF): bell(nn.replace("5", "6"), T_NEXT + 0.3 + k * 0.6, 4, 0.3, pan=-0.3 + 0.2 * k)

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
