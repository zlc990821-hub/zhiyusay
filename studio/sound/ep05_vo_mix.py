"""第 05 期「死亡」配音版的声音：用户的人声、心电图、BGM（说话时压低）、少量音效、片尾。
先跑 tools/ep05_vo.py（生成 vo.json、voice_track.wav、music_track.wav），再在 studio/ 下：
  python3 sound/ep05_vo_mix.py out/ep05
输出：ep05_vo_mix.wav（带 BGM）、ep05_vo_nomusic.wav（不带 BGM，方便在抖音里另选音乐库的曲子）
音效的时间点还是按旧画面（小节）写的，用 vo.json 的 WARP 换成成片时间，和画面一一对上。
"""
import json, os, re, subprocess, sys, wave
import numpy as np
from scipy.ndimage import uniform_filter1d

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sfxlib import SR, Track, bell, bowl, bp, lib, shimmer, ts, whoosh  # noqa: E402

OUT = sys.argv[1] if len(sys.argv) > 1 else "out/ep05"
os.makedirs(OUT, exist_ok=True)
VO = json.load(open("src/ep05/vo.json"))
BARS = json.loads(re.search(r"=\s*(\[.*\])", open("src/ep05/bars.ts").read()).group(1))
PRE = 6.0
WO = [w[0] for w in VO["warp"]]
WN = [w[1] for w in VO["warp"]]


def tb(bar, beat=0.0):
    total = bar - 1 + beat / 3
    i = max(0, int(np.floor(total))); f = total - i; last = len(BARS) - 1
    s = BARS[i] if i <= last else BARS[last] + (i - last) * 2.334
    e = BARS[i + 1] if i + 1 <= last else s + 2.334
    return PRE + s + f * (e - s)


def nt(t_old):
    """旧画面时间 → 成片时间"""
    return float(np.interp(t_old, WO, WN)) if WO[0] <= t_old <= WO[-1] else t_old - WO[-1] + WN[-1]


TOTAL = VO["total"]; OUTRO_S = VO["outroS"]
N = int(np.ceil(TOTAL * SR))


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
    return bell(f0, dur=1.0, decay=0.18, partials=(1, 1.48, 2.21, 3.1), bright=0.5)


fx = Track(TOTAL)
# 冷开场：四下心跳的「滴」；「嘀的一声长响」那里拉平的长音（压低一点，不盖住人声）
for s in [0.55, 1.42, 2.36, 3.42]:
    fx.add(tone(960, 0.11), at=nt(s), gain=0.30, wet=0.12)
fx.add(tone(960, 1.7, fade_in=0.01, fade_out=0.3), at=nt(3.95), gain=0.13, wet=0.15)
fx.add(shimmer(2.2), at=nt(tb(5)) - 0.15, gain=0.16, wet=0.5)                 # 标题
fx.add(lib("sparkle_touch"), at=nt(tb(11)), gain=0.12, wet=0.4)               # 放大镜
fx.add(whoosh(0.9, 250, 1800), at=nt(tb(19)), gain=0.10, wet=0.4)             # 线挪到脑
fx.add(lib("marker_line"), at=nt(tb(20)), gain=0.14, wet=0.25)                # 笔重新画
fx.add(whoosh(1.6, 180, 1200), at=nt(tb(24)) - 0.1, gain=0.10, wet=0.5)       # 推近脑
fx.add(lib("light_aura"), at=nt(tb(27, 2)), gain=0.20, wet=0.5)               # 脑的最后一亮
fx.add(lib("sparkle_touch"), at=nt(tb(30, 0.4)), gain=0.10, wet=0.5)
fx.add(bowl(196, 7.0), at=nt(tb(35, 2)), gain=0.14, wet=0.6)                  # 明光
fx.add(whoosh(1.4, 900, 200), at=nt(tb(39)), gain=0.09, wet=0.5)              # 拉回全景
F = 22
for f in range(F):                                                            # 灯一层一层地灭
    at = nt(tb(46) + ((F - 1 - f) / (F - 1)) * (tb(47, 2) - tb(46)))
    fx.add(click(f), at=at, gain=0.05, pan=(f % 5 - 2) * 0.15, wet=0.3)
for b in (52, 53):                                                            # 敲盆
    for k in range(3):
        fx.add(pot(), at=nt(tb(b, k)), gain=0.09 if k == 0 else 0.05, wet=0.35)
fx.add(whoosh(2.2, 140, 900), at=nt(tb(59, 2)), gain=0.12, wet=0.55)          # 世界倒成一张纸
fx.add(bowl(146.8, 6.0), at=nt(tb(62, 1)), gain=0.10, wet=0.6)                # 球穿过平面
fx.add(shimmer(2.0), at=nt(tb(64)), gain=0.07, wet=0.6)
fx.add(whoosh(1.8, 300, 1600), at=nt(tb(72)), gain=0.06, wet=0.6)             # 球飞走
fx.add(shimmer(2.6), at=nt(tb(74, 0.6)), gain=0.09, wet=0.6)                  # 剥掉
fx.add(bell(784, 3.5, decay=1.2), at=nt(tb(75, 1)), gain=0.07, wet=0.6)       # 最后一盏灯
fxs = fx.render(rev_seconds=2.4)


def read_wav(path):
    with wave.open(path) as w:
        assert w.getframerate() == SR
        x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float64) / 32768
        x = x.reshape(-1, w.getnchannels())
    if x.shape[1] == 1: x = np.repeat(x, 2, 1)
    y = np.zeros((N, 2)); y[: min(N, len(x))] = x[:N]
    return y


def read_any(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64).reshape(-1, 2)


voice = read_wav("media_src/ep05/voice_track.wav")
music = read_wav("media_src/ep05/music_track.wav")

# BGM 压低：人声响的时候压 7dB，起 80ms、回 600ms；整体比人声低约 8dB（人声 -16、BGM 原本 -20 LUFS）
lv = np.sqrt(uniform_filter1d(voice[:, 0] ** 2, int(0.05 * SR)))
act = (lv > 10 ** (-42 / 20)).astype(np.float64)
act = uniform_filter1d(act, int(0.25 * SR))   # 句中 0.25 秒以内的短空隙不回弹
act = (act > 0.02).astype(np.float64)
g = np.empty(N); cur = 0.0
a_up, a_dn = np.exp(-1 / (0.08 * SR)), np.exp(-1 / (0.6 * SR))
for i in range(0, N, 480):            # 10ms 一步的包络
    tgt = act[i]
    k = a_up ** 480 if tgt > cur else a_dn ** 480
    cur = tgt + (cur - tgt) * k
    g[i: i + 480] = cur
duck = 10 ** (-7 * g / 20)
music *= (10 ** (-4 / 20) * duck)[:, None]

outro = np.zeros((N, 2))
o = read_any("out/brand_outro.wav")
j0 = int(OUTRO_S * SR)
outro[j0: j0 + min(len(o), N - j0)] = o[: N - j0]

full = voice + music + fxs + outro * 0.55
nom = voice + fxs + outro * 0.55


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


for name, x in [("ep05_vo_mix.wav", full), ("ep05_vo_nomusic.wav", nom)]:
    peak = np.max(np.abs(x))
    tmp = os.path.join(OUT, "_tmp.wav")
    write(tmp, x / peak * 0.5)
    gain = 10 ** ((-16.0 - lufs(tmp)) / 20) * 0.5 / peak
    write(os.path.join(OUT, name), limit(x * gain))
    os.remove(tmp)
    print(name, "gain_db", round(20 * np.log10(gain), 1), "loudness", lufs(os.path.join(OUT, name)))
print("total", round(TOTAL, 2))
