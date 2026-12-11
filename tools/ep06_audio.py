"""EP06 sound design + mix — NO music (2026-12-10 用户：“BGM 好吵”)。只在动作处放短音效，其余时间留给配音和安静。

Usage: python3 -I tools/ep06_audio.py episodes/EP06_计算
Writes audio/sfx.wav and audio/mix.wav (voice + sfx, -16 LUFS).
Cue times are read from studio/src/ep06/timing.ts (same anchors as the picture), so picture and sound never drift.
All sounds are synthesised here (no licensing issues).
"""
import json, os, re, subprocess, sys, wave
import numpy as np

D = sys.argv[1]
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 48000
subs = json.load(open(os.path.join(D, "subtitles.json")))
ts = open(os.path.join(ROOT, "studio", "src", "ep06", "timing.ts"), encoding="utf-8").read()
DUR = float(re.search(r"EP06_DURATION = ([\d.]+)", ts).group(1)) + 1.0
N = int(DUR * SR)
rng = np.random.default_rng(6)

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

# ═════════════════ cue sheet（按镜头） ═════════════════
# 转场声：撕纸 = 撕；光扫/推 = 轻风；光圈 = 一点亮光
for a in (G.q1, G.maxwell, G.chat, G.stone, G.lastEp, G.bad3, G.three, G.y2012b, G.four): tear(a, 0.07, pan=0.3)
for a in (G.game, G.bennett, G.ok1, G.ok2, G.fsaid, G.q4, G.ruler, G.whose): tear(a, 0.07, pan=-0.3)
for a in (G.ep, G.shannon, G.landauer, G.lloyd, G.more, G.descartes, G.untold): whoosh(a - 0.1, 1.1, 0.05, 300, 3500)
for a in (G.woke, G.dunno): whoosh(a - 0.1, 1.0, 0.05, 150, 1500)
for a in (0.0, G.gpu, G.bit, G.y2012, G.wheeler, G.feynman, G.burn, G.toss, G.inside, G.back): shimmer(a, 0.035, 1568.0, 1.8)

# S01 世界：扫描线变线框；视线所到之处“加载”
whoosh(G.code + 0.2, 1.6, 0.06, 1500, 9000)
granular(G.code + 0.2, G.code + 1.8, 0.012, 2500, 6000, (40, 90), 3)
granular(G.render + 0.2, G.gpu, 0.008, 3000, 7000, (12, 30), 4)
# S02 台灯
switch(G.gpu + 0.25, 0.14); hum(G.gpu + 0.3, G.ep - G.gpu - 0.2, 0.012, 100)
# S03 旧电脑：开机一声，推进屏幕
key_click(G.ep + 0.5, 0.06); hum(G.ep + 0.6, G.q1 - G.ep - 0.6, 0.01, 60)
whoosh(G.title + 2.4, 1.8, 0.07, 200, 5000)
# 验货单：写字、盖章
pen(G.q1 + 0.15, 1.1); pen(G.info + 0.05, 0.6, 0.04)
pen(G.q2 + 0.15, 1.1); pen(G.q3 + 0.15, 1.1); pen(G.q4 + 0.15, 1.1)
stamp(G.ok1 + 0.45, 0.3); stamp(G.ok2 + 0.45, 0.24); stamp(G.bad3 + 0.45, 0.36)
pen(G.r4 + 0.2, 0.8, 0.04)
# S05 二十个问题：每砍一刀一声轻“嗒”，越问越高；最后剩一个：叮
qs = [G.ask + 1.3, G.alive + 0.45]; s0, e0 = G.half + 0.3, G.cut20 + 2.2
qs += [s0 + (e0 - s0) * (i / 17) ** 0.85 for i in range(18)]
for i, q in enumerate(qs): tick(q, (i % 2 - 0.5) * 0.4, 0.07, 900 * 2 ** (i / 14))
ding("E6", qs[-1] + 0.4, 0.12)
# S06 灯泡
hum(G.bit + 0.3, 2.5, 0.01, 120)
# S07 香农：0/1 打字
for i in range(30): tick(G.yesno + i * (G.but + 1.2 - G.yesno) / 30, 0.2, 0.025, 3200 + 400 * (i % 3))
# S08 麦克斯韦妖：隔墙落下；小门开合
pebble(G.door + 0.1, 0.08); r = np.random.default_rng(8); t = G.fast + 0.3
while t < G.landauer - 0.6: tick(t, r.uniform(-0.3, 0.3), 0.03, 1900 + 300 * r.random()); t += 0.25 + 0.6 * r.random()
# S09 ESC：按下去，删了，交热量
key_click(G.erase - 0.2, 0.22); sizzle(G.erase + 0.1, 2.0, 0.025)
# S10 小妖精的记事本：记满、报警、删、热量
for i in range(24): tick(G.remember + 0.3 + i * (G.full - G.remember) / 24, 0.0, 0.03, 2200)
beep(G.full + 0.3, ("E5", "C5"), 0.05)
for i in range(24): tick(G.delete + 0.3 + i * 1.6 / 24, -0.2, 0.025, 1500)
hiss(G.delete + 0.4, G.delete + 2.6, 0.025, 0.2, 1.0, 1500, 6000)
whoosh(G.heat, 1.6, 0.04, 200, 1500)
# S11 玻璃珠滚到另一个坑里，冒出一点热
roll(G.bead + 1.3, 1.3, 0.04); pebble(G.bead + 2.5, 0.05); sizzle(G.bead + 2.4, 0.8, 0.015)
# S12 宇宙收手续费
dot_matrix(G.fee + 0.1, 0.8, 0.035); register(G.fee + 1.0, 0.09)
# S14 频闪石头 + 光进玻璃
for i in range(9): tick(G.stone + 0.2 + i * 0.22, -0.3, 0.035, 1200)
ding("B6", G.stone + 1.4 + 0.47, 0.06, 0.3)
# S15 10^120
boom(G.ops + 0.4, 0.12, 42)
# S16 猜想（轻章）
stamp(G.guess + 0.2, 0.16)
# S18 月亮：尘埃撞上来，一下一下
r = np.random.default_rng(18); t = G.lastEp + 0.6
while t < G.feynman - 0.3: pebble(t, 0.012, r.uniform(-0.6, 0.6)); t += 0.3 + 0.5 * r.random()
# S19 翻倍：前十个一声一声，之后加速成一片，最后发烫
for n in range(1, 10): tick(G.double + 0.2 + (n - 1) * (G.three00 - 0.4 - G.double) / 9, 0, 0.04, 800 * 2 ** (n / 10))
granular(G.three00, G.atoms + 0.4, 0.018, 1500, 7000, (20, 200), 19)
hiss(G.notSave, G.burn + 0.2, 0.03, 0.05, 1.0, 2000, 9000)
# S20 最烧显卡：风扇狂转、滋滋响
fan(G.burn, 2.6, 0.05); sizzle(G.burn + 0.4, 2.4, 0.03)
# S22 量子比特
shimmer(G.qc + 0.3, 0.03, 1760.0, 2.0)
# S24 一扇窗亮起；“科学证明了？”盖章，再划掉
ding("G6", G.you2 + 0.3, 0.05); stamp(G.proved + 0.5, 0.26); pen(G.didnt + 0.2, 0.6, 0.06)
# S25 三张牌翻开；最后一句发冷
for a in (G.c1, G.c2, G.c3): card(a - 0.05, 0.09)
boom(G.uneasy, 0.08, 38)
# S26 宇宙射线一闪；假设的格子出现又消失
shimmer(G.lattice + 0.2, 0.02, 2093.0, 1.5); whoosh(G.ray + 0.35, 1.3, 0.06, 2500, 10000); shimmer(G.notSeen, 0.015, 1046.5, 1.5)
# S30 尺子在镜子里画出来
pen(G.ruler + 0.3, 1.2, 0.025)
# S33 灯泡里的宇宙：亮（是）/ 灭（否）
switch(G.yesNo + 0.05, 0.16); hum(G.yesNo + 0.05, 0.85, 0.015, 120); switch(G.yesNo + 0.95, 0.14)
# S33b 听筒悬在半空：没人接，只有拨号音
dial_tone(G.untold + 0.4, 2.4, 0.02)
# S34 继续探索；片尾字
shimmer(G.explore + 0.2, 0.04, 1318.5, 3.0); ding("E6", G.explore + 3.0, 0.05)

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
