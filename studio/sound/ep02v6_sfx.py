"""第 02 期 v6（竖屏）音效与原声轨，不含人声。时间全部从 src/ep02/timeline_v6.json 读。
用法（在 studio/ 下）：python3 sound/ep02v6_sfx.py public/ep02/sfx_v6.wav
原则（2026-12-05 用户：不要像工业垃圾）：声音只用鼓词现场的原声、翻纸和写字声；不用嗖嗖声、叮叮声、闪光声。
画面是现场素材时，底下很轻地垫着它的现场声（庙里的唱、台上的鼓）；纸页上安静。只有「天元」一段垫一层很低的长音。
"""
import sys, json, wave
import numpy as np
sys.path.insert(0, "sound")
from sfxlib import Track, SR, pad, lib, soft_tone, strike, thump

out = sys.argv[1]
TL = json.load(open("src/ep02/timeline_v6.json", encoding="utf-8"))
lines = [i for i in TL["items"] if i["type"] == "line"]
def L(head):
    return next(l for l in lines if l["text"].startswith(head))
def A(head, w=None, end=False):
    l = L(head)
    if end: return l["end"]
    if not w: return l["start"]
    k = l["text"].index(w); return l["start"] + (l["end"] - l["start"]) * k / len(l["text"])
SEC = {i["no"]: i["at"] for i in TL["items"] if i["type"] == "section"}
GAP = {i["hint"]: i for i in TL["items"] if i["type"] == "gap"}
gap = lambda key: next(v for k, v in GAP.items() if key in k)
OUTRO = 5.0
END = TL["duration"] + OUTRO
tr = Track(END)


def load(path):
    w = wave.open(path); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float64) / 32768
    return x.reshape(-1, w.getnchannels()) if w.getnchannels() == 2 else np.stack([x, x], 1)
drum, temple = load("media_src/ep02/guci_drum.wav"), load("media_src/ep02/guci_temple.wav")
def seg(x, a, d, fi=0.05, fo=0.4):
    y = x[int(a * SR): int((a + d) * SR)].copy(); n1, n2 = int(fi * SR), int(fo * SR)
    if n1: y[:n1] *= np.linspace(0, 1, n1)[:, None]
    if n2: y[-n2:] *= np.linspace(1, 0, n2)[:, None]
    return y
def loop(x, a, d, fi=0.6, fo=0.8):
    """现场声不够长时，从 a 开始循环（接缝处交叉淡化）"""
    src = x[int(a * SR):]; n = int(d * SR); xf = int(0.4 * SR)
    outp = np.zeros((n, 2)); pos = 0
    while pos < n:
        k = min(len(src), n - pos); piece = src[:k].copy()
        if pos: piece[:xf] *= np.linspace(0, 1, min(xf, k))[:, None]
        if k == len(src) and pos + k < n: piece[-xf:] *= np.linspace(1, 0, xf)[:, None]
        outp[pos: pos + k] += piece; pos += k - (xf if pos + k < n else 0)
    return seg(outp, 0, d, fi, fo)
hit = seg(drum, 1.30, 1.6, fi=0.005, fo=0.8)          # 一记鼓

# ---------- 开场：庙里正在唱，3 秒原声放满，之后压低垫在讲述下 ----------
# v7：开场庙里的视频从 0 秒完整放 10 秒，现场声和画面同步，从 0 秒起
op = gap("原声"); title = gap("片头")
d = loop(temple, 0, title["at"] + 0.4, fi=0.02, fo=0.6)
env = np.full(len(d), 0.13); k0 = int((op["at"] + op["len"]) * SR); k1 = k0 + int(0.9 * SR)
env[:k0] = 1.0; env[k0:k1] = np.linspace(1.0, 0.13, k1 - k0)
tr.add(d * env[:, None], 0, gain=0.8, wet=0.08)
# 片头：一记鼓，庙里的声音退下去
tr.add(hit, title["at"] + 0.1, gain=0.9, wet=0.35)

# ---------- 每一回：翻一页纸，纸页上安静 ----------
for no in (1, 2, 3, 4, 5):
    tr.add(lib("page_turn"), SEC[no] - 0.05, gain=0.32, wet=0.12)

# ---------- 现场声跟着画面走（很轻） ----------
def bed(x, a, start, stop, gain):
    tr.add(loop(x, a, stop - start + 0.3), start, gain=gain, wet=0.1)
# v7：第一回先生打鼓的视频完整放 35.6 秒，现场声和画面同步
DRUM_AT = A("这叫鼓词") - 0.3
tr.add(seg(drum, 0, 35.6, fi=0.3, fo=0.9), DRUM_AT, gain=0.2, wet=0.08)
bed(temple, 6, A("唱得最多"), A("后来被人供"), 0.09)
bed(temple, 1, A("一千多个人"), SEC[3], 0.1)
bed(drum, 16, A("你可能没注意"), A("过去唱词的先生"), 0.12)
bed(drum, 22, A("温州作家"), A("台下还有人么？") - 0.3, 0.2)
bed(temple, 2, A("台下就一起喊"), A("喊声大"), 0.14)
bed(drum, 25, A("喊声大"), A("可台下的人"), 0.22)
bed(temple, 4.5, A("那生意"), A("哈佛商学院"), 0.1)
bed(drum, 8, A("心定了"), A("我愿意再往前"), 0.2)
bed(drum, 10, A("只是现在"), A("来听的"), 0.16)
bed(temple, 1.5, A("来听的"), A("等有一天"), 0.07)

# 「台下还有人么？」：鼓停一下，再问
tr.add(seg(drum, 27.2, 1.4, fi=0.005, fo=0.9), A("台下还有人么？") - 1.0, gain=0.45, wet=0.3)

# ---------- 纸上的动作：写字、划掉、盖章（都很轻） ----------
tr.add(lib("pen_write", seconds=1.4), A("我问我妈") + 1.6, gain=0.1, wet=0.1)              # 问题写出来
tr.add(lib("pen_write", seconds=0.9), A("她说我是傻瓜", "肯定") - 0.05, gain=0.1, wet=0.1)
tr.add(strike(0.5), A("在他们眼里", "这种质疑"), gain=0.16, wet=0.12)                    # 一笔红划掉问题
for w in ("不是经", "也不是求"):
    tr.add(strike(0.35), A("可我去查", w) + 0.45, gain=0.12, wet=0.12)
for at in (A("先欠着", "再还"), A("这不太像拜神", "人情")):
    tr.add(thump(0.35, f0=95, f1=60, decay=0.12), at, gain=0.22, wet=0.15)                 # 盖章
tr.add(lib("pen_write", seconds=0.9), A("那生意", "到底"), gain=0.1, wet=0.1)

# ---------- 纸上的字：写字声 ----------
for head, w in (("一百年前", "雇一个"), ("一百年前", "台下男男"), ("一百年前", "不下一千"), ("一百年前", "五更天")):
    tr.add(lib("pencil_write", seconds=1.3), A(head, w), gain=0.12, wet=0.1)
tr.add(lib("pen_write", seconds=1.0), A("过去唱词的先生", "瞽词"), gain=0.12, wet=0.1)
for w in ("画下", "撒点盐", "数到五", "揉成"):
    tr.add(lib("pencil_write", seconds=0.8), A("让人上台", w), gain=0.1, wet=0.1)
tr.add(lib("pencil_write", seconds=2.0), A("结果，相信", "心跳"), gain=0.1, wet=0.1)
for w in ("病好了", "孩子来了", "生意好了"):
    tr.add(lib("paper_slide", seconds=0.6), A("他们也在等", w) - 0.1, gain=0.12, wet=0.15)

# ---------- 天元：一层很低的长音，从「我愿意」到「互相」 ----------
a, b = A("我愿意再往前"), A("互相", end=True) + 1.5
drone = pad([65.4, 98.0, 130.8], b - a + 2.0, cutoff=700)
pts = [(0, 0), (a, 0), (a + 2.0, 0.05), (A("这些声音"), 0.07), (A("人用香火"), 0.06), (b, 0.0), (END, 0)]
drone = drone.mean(1) if drone.ndim == 2 else drone
padded = np.zeros(int(END * SR)); n = min(len(drone), len(padded) - int(a * SR)); padded[int(a * SR): int(a * SR) + n] = drone[:n]
tr.bed(padded, pts, wet=0.4)
tr.add(hit, A("互相") - 0.05, gain=0.55, wet=0.5)

# ---------- 尾声：最后一记鼓，余音拖长 ----------
tr.add(seg(drum, 33.1, 2.4, fi=0.005, fo=2.0), A("等有一天") - 0.4, gain=0.6, wet=0.6)
tr.add(soft_tone(110, 5.0, attack=1.2, release=3.0), A("她会不会"), gain=0.05, wet=0.6)
# 片尾：一记鼓
tr.add(hit, TL["duration"] + 0.2, gain=0.7, wet=0.5)

tr.write(out, fade_out=1.5)
print("ok", out, f"{END:.1f}s")
