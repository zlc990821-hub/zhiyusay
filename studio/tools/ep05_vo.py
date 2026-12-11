"""第 05 期「死亡」配音版：用户录音 → 剪掉三魂段、排停顿 → 字幕对齐 → 画面时间映射 → BGM 剪接。
用法（在 studio/ 下，系统 Python）：
  python3 tools/ep05_vo.py media_src/ep05/voice_proc.wav media_src/ep05/asr_raw.json
输入：voice_proc.wav（voice_chain → voice_clarity → de_breath 处理过的人声，48k 单声道，时长不变）
      asr_raw.json（faster-whisper 对原录音的逐词时间）
输出：src/ep05/vo.json（新字幕、画面时间映射 WARP、片尾时间）
      media_src/ep05/voice_track.wav（排好停顿的人声，成片时间）
      media_src/ep05/music_track.wav（剪接、拉伸好的 BGM，成片时间，未压低）

做法：
1 字幕以稿子为准。稿子逐字转拼音，和识别结果的拼音对齐，得到每个字的时间。
2 停顿：句间保留原来的自然停顿；标题、揭晓前、去掉三魂后的空档按下面的规则改长。停顿里录音本来就是静音，插入的是零。
3 画面不重做：旧画面按小节写好（timeline.ts 的 tb），这里给每句配音配一个旧画面时间点（ANCHOR），
  成片时间 → 旧画面时间按这些点分段线性映射（Death.tsx 的 toOld）。
4 BGM：第 5 小节旋律进来对上标题；第 40–43 小节的前奏里补两小节一组的重复，让第 44 小节旋律重新进来正好落在
  「这么看下来」（全片揭晓）；第 44 小节以后整体轻微拉伸（Rubber Band），让第 78 小节最后一个和弦落在最后一问开口时。
"""
import json, re, subprocess, sys, wave
import numpy as np
from pypinyin import lazy_pinyin
import difflib
import pedalboard

wav_in, asr_in = sys.argv[1], sys.argv[2]
SR = 48000
LEAD = 1.5          # 配音前先放 1.5 秒心电图
TITLE_LEAD = 0.45   # 「一瞬间吗？」说完多久出标题
END_HOLD = 2.2      # 最后一问说完到最后一个和弦
AFTER_LIU = 3.0     # 刘丰那句之后（原来三魂的位置）留的空档，球往上飞走
REF_DUR, OUTRO_DUR = 6.5, 8.0

# ---------- 字幕（稿子原文；hidden=引文卡已经把这句写在画面中间，底部不再重复） ----------
L = [
    ("医院里，监护仪上那条线拉平，", None),
    ("嘀的一声长响，我们就会说：人走了。", None),
    ("好像死就是那一下的事。", None),
    ("可是，死真的只是一瞬间吗？", None),                      # 3 → 标题
    ("我们先换个看法。", None),
    ("把一个人想成一栋亮着灯的楼。", None),
    ("你身上大概有三十万亿个细胞，", "三十万亿"),
    ("就当它是三十万亿盏灯。", None),
    ("以前判断死很简单，心跳一停，就算死了。", None),
    ("后来有了呼吸机，麻烦就来了：", "呼吸机"),
    ("有的人心还在跳，脑子却再也醒不过来。", None),            # 10
    ("这到底算活着，还是死了？", None),
    ("1968年，哈佛医学院的一个委员会给了一个答案，", "1968年"),
    ("把死的那条线从心挪到了脑。", None),
    ("所以你看，死的那条线，是人画的。", None),
    ("可就算按脑来算，事情也没那么干脆。", None),              # 15
    ("2013年，有科学家记录了老鼠临死时的大脑。", "2013年"),
    ("心跳停下以后 30 秒之内，", "30 秒"),
    ("它的大脑突然亮了一下，", None),
    ("脑电比醒着的时候还要同步。", None),
    ("到了2023年，又有人看了四位临终病人，", "2023年"),         # 20
    ("撤掉呼吸机以后，其中两位的大脑也这样亮了一阵。", None),
    ("那一刻他们看见了什么？没人知道。", None),
    ("有一部藏地的经，叫《中阴闻教得度》，", None),
    ("也有人叫它《西藏度亡经》。", None),
    ("它是在临终的人耳边念的，里面有一句：", None),            # 25
    ("你的呼吸就要停了，你将见到那明光。", "HIDE"),
    ("这两件事有没有关系？我不知道。", None),
    ("还有更奇怪的。", None),
    ("2017年有一项研究发现，", "2017年"),
    ("小鼠和斑马鱼死了以后，", None),                          # 30
    ("有一千多个基因反而变得更活跃，", "一千多个"),
    ("有的要到死后一两天才升起来。", "一两天"),
    ("这么看下来，死不像有人一下拉掉了总闸，", None),          # 33 揭晓
    ("更像一栋楼，灯一层一层地灭。", None),
    ("那灯灭了以后，光去了哪里？", None),                      # 35
    ("孔子说，未知生，焉知死，", None),
    ("连生都还没弄明白，怎么弄得明白死。", None),
    ("庄子就不一样了。", None),
    ("他妻子死了，他一开始也难过，", None),
    ("后来却坐在地上敲着盆唱起歌来。", None),                  # 40
    ("他还说过一句：", None),
    ("人之生，气之聚也；聚则为生，散则为死。", "HIDE"),
    ("两千多年以后，物理告诉我们：", None),
    ("你身上的碳和铁，是在恒星里造出来的。", "恒星"),
    ("人死了，它们不会消失，只是散开了。", None),              # 45
    ("一百多年前有一本小说，叫《平面国》，", None),
    ("写的是一个只有长和宽的世界。", "长和宽"),
    ("有一天，一个球从这个平面穿了过去。", None),
    ("平面上的人看见的是：", None),
    ("一个点冒出来，长成一个圆，", None),                      # 50
    ("越来越大，又越来越小，最后不见了。", None),
    ("在他们眼里，这就是一个东西出生、长大、死去。", None),
    ("可在球看来，它只是路过。", None),
    ("刘丰老师讲过一个意思：", None),
    ("在更高的维度里，", "更高的维度"),                        # 55
    ("生和死这样的开始和结束，已经被超越了。", None),          # 56 之后是三魂段（剪掉）
    ("托利在《当下的力量》里说，", None),
    ("死，是把所有不是你的东西都剥掉。", None),
    ("那剥到最后，还亮着的那一盏，是什么？", None),            # 59
]
I_TITLE, I_REVEAL, I_LIU, I_TOLLE, I_LAST = 3, 33, 56, 57, 59

# 每句配一个旧画面时间点：（句号，句内第几个字，旧小节，拍）
ANCHOR = [
    (4, 0, 7, 1.5), (6, 0, 11, 0), (8, 0, 13, 0), (9, 0, 15, 0), (12, 0, 17, 0), (13, 0, 19, 0),
    (14, 0, 20, 0), (15, 0, 22, 0), (16, 0, 24, 0), (17, 0, 26, 0), (18, 0, 27, 1.5), (19, 0, 28, 1.5),
    (20, 0, 30, 0), (22, 0, 32, 0), (23, 0, 34, 0), (26, 0, 36, 0), (27, 0, 39, 0), (28, 0, 40, 0),
    (29, 0, 41, 0), (32, 0, 43, 0), (33, 0, 44, 0), (34, 0, 46, 0), (35, 0, 48, 0), (36, 0, 50, 0),
    (38, 0, 51, 1), (40, 0, 52, 0), (41, 0, 53, 2), (42, 0, 54, 0), (43, 0, 56, 0), (45, 0, 58, 0),
    (46, 0, 59, 2), (48, 0, 62, 0), (50, 0, 63, 0), (53, 0, 65, 0.6), (54, 0, 66, 0), (57, 0, 74, 0),
    (59, 0, 76, 0),
]

PUN = set("，。？！；：、「」『』“”‘’（）…—,.?!;:\"' 《》")

# ---------- 旧画面的小节时间（和 timeline.ts 一样） ----------
BARS = json.loads(re.search(r"=\s*(\[.*\])", open("src/ep05/bars.ts").read()).group(1))
PRE = 6.0


def tb(bar, beat=0.0):
    total = bar - 1 + beat / 3
    i = max(0, int(np.floor(total))); f = total - i; last = len(BARS) - 1
    s = BARS[i] if i <= last else BARS[last] + (i - last) * 2.334
    e = BARS[i + 1] if i + 1 <= last else s + 2.334
    return PRE + s + f * (e - s)


# ---------- 1 对齐 ----------
asr = json.load(open(asr_in))
ac = []   # (字, 起, 止)
for seg in asr:
    for s, e, wd in seg["w"]:
        cs = [c for c in wd if c not in PUN]
        for k, c in enumerate(cs):
            ac.append((c, s + (e - s) * k / len(cs), s + (e - s) * (k + 1) / len(cs)))
py = lambda c: lazy_pinyin(c)[0]
sc = [(i, c) for i, (txt, _) in enumerate(L) for c in txt if c not in PUN]
A = [py(c) for _, c in sc]; B = [py(c) for c, _, _ in ac]
times = [None] * len(sc)
sm = difflib.SequenceMatcher(None, A, B, autojunk=False)
for a, b, n in sm.get_matching_blocks():
    for k in range(n):
        times[a + k] = (ac[b + k][1], ac[b + k][2])
miss = [sc[k][1] for k in range(len(sc)) if times[k] is None]
# 没对上的字：在前后对上的字之间插值
known = [k for k in range(len(sc)) if times[k]]
for k in range(len(sc)):
    if times[k] is None:
        p = max([j for j in known if j < k], default=None); q = min([j for j in known if j > k], default=None)
        if p is None: times[k] = (times[q][0], times[q][0])
        elif q is None: times[k] = (times[p][1], times[p][1])
        else:
            u = (k - p) / (q - p); t = times[p][1] + u * (times[q][0] - times[p][1]); times[k] = (t, t)
line_chars = {}
for k, (i, c) in enumerate(sc): line_chars.setdefault(i, []).append(times[k])
LS = [line_chars[i][0][0] for i in range(len(L))]
LE = [line_chars[i][-1][1] for i in range(len(L))]
print("没对上的字：", "".join(miss))

# ---------- 2 剪辑：在句间停顿的最低能量处下刀，按规则改停顿 ----------
with wave.open(wav_in) as w:
    assert w.getframerate() == SR and w.getnchannels() == 1
    x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
env = np.sqrt(np.convolve(x.astype(np.float64) ** 2, np.ones(480) / 480, "same"))


def quiet(a, b):
    i0, i1 = int(a * SR), int(b * SR)
    return (i0 + int(np.argmin(env[i0:i1]))) / SR if i1 > i0 else a


# 三魂段：刘丰那句说完 → 托利之前，整段删掉
cut_a = quiet(LE[I_LIU] + 0.05, LE[I_LIU] + 0.45)
cut_b = quiet(LS[I_TOLLE] - 0.45, LS[I_TOLLE] - 0.05)
print(f"删掉三魂段：{cut_a:.2f}–{cut_b:.2f}（{cut_b - cut_a:.1f} 秒）")

# 插入点：（原录音时间，插入的静音秒数），先只放结构性的；标题和揭晓前的长度后面解出来
def build(title_gap, reveal_extra):
    ins = []
    g = LS[I_TITLE + 1] - LE[I_TITLE]
    ins.append((quiet(LE[I_TITLE] + 0.05, LS[I_TITLE + 1] - 0.05), title_gap - g))
    ins.append((quiet(LE[I_REVEAL - 1] + 0.05, LS[I_REVEAL] - 0.05), reveal_extra))
    g2 = (cut_a - LE[I_LIU]) + (LS[I_TOLLE] - cut_b)
    ins.append((cut_a, AFTER_LIU - g2))
    return sorted(ins)


def o2n(t, ins):
    """原录音时间 → 成片时间"""
    if cut_a <= t < cut_b: t = cut_a
    off = LEAD
    for p, d in ins:
        if t > p: off += d
    if t >= cut_b: off -= (cut_b - cut_a)
    return t + off


# 标题时间、揭晓时间都依赖标题空档；用两小节一组的重复去凑第 44 小节
VAMP = BARS[43] - BARS[41]      # 第 42–43 小节，约 4.67 秒
best = None
for nv in range(0, 4):
    for tg in np.arange(5.0, 8.01, 0.01):
        ins = build(tg, 0.0)
        t_title = o2n(LE[I_TITLE], ins) + TITLE_LEAD
        m0 = t_title - BARS[4]
        bar44 = m0 + BARS[43] + nv * VAMP
        diff = bar44 - o2n(LS[I_REVEAL], ins)       # 需要在揭晓前补的停顿
        if 0.0 <= diff <= 0.6:
            cand = (abs(tg - 6.0) + diff, tg, diff, nv)
            if best is None or cand < best: best = cand
assert best, "凑不上第 44 小节"
_, TG, RX, NV = best
INS = build(TG, RX)
T_TITLE = o2n(LE[I_TITLE], INS) + TITLE_LEAD
M0 = T_TITLE - BARS[4]
BAR44 = M0 + BARS[43] + NV * VAMP
T_LAST_END = o2n(LE[I_LAST], INS)
T78 = o2n(LS[I_LAST], INS)          # 最后一个和弦落在最后一问开口的那一刻，余音一直拖到参考文献
F = (T78 - BAR44) / (BARS[77] - BARS[43])
print(f"标题空档 {TG:.2f}s，揭晓前补 {RX:.2f}s，补 {NV} 组前奏；音乐从 {M0:.2f}s 起；第 44 小节 {BAR44:.2f}s；"
      f"第 78 小节 {T78:.2f}s；后半段拉伸 ×{F:.3f}")

# 输出人声
REF_S = T_LAST_END + END_HOLD; REF_E = REF_S + REF_DUR; OUTRO_S = REF_E; TOTAL = OUTRO_S + OUTRO_DUR
N = int(np.ceil(TOTAL * SR))
out = np.zeros(N, np.float32)
# 逐段拷贝：原录音被插入点/删除段切开的每一段，放到 o2n 算出来的位置
bounds = sorted(set([0.0, len(x) / SR] + [p for p, _ in INS] + [cut_a, cut_b]))
for a, b in zip(bounds, bounds[1:]):
    if cut_a <= a < cut_b: continue
    seg = x[int(a * SR): int(b * SR)]
    j = int(round(o2n(a + 1e-6, INS) * SR))
    out[j: j + len(seg)] += seg[: max(0, N - j)]
with wave.open("media_src/ep05/voice_track.wav", "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.clip(out, -1, 1) * 32767).astype(np.int16).tobytes())

# ---------- 3 BGM 剪接 ----------
MUSIC = "media_src/ep05/Gymnopedie No 1 - Kevin MacLeod (CC BY 4.0).mp3"
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", MUSIC, "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
m = np.frombuffer(raw, np.float32).reshape(-1, 2)
S = lambda t: int(round(t * SR))
XF = S(0.06)


def join(a, b):
    r = np.linspace(0, 1, XF, dtype=np.float32)[:, None]
    ga, gb = np.cos(r * np.pi / 2), np.sin(r * np.pi / 2)
    return np.concatenate([a[:-XF], a[-XF:] * ga + b[:XF] * gb, b[XF:]])


# 接缝放在重拍前 60ms 里（同一个和弦的余音），重拍的起音不被交叉淡化碰到
first = m[: S(BARS[43])]                            # 第 1–43 小节
vamp = m[S(BARS[41]) - XF: S(BARS[43])]             # 第 42–43 小节（第 41、43 小节是同一个和弦）
second = m[S(BARS[43]) - XF:]                       # 第 44 小节到曲终
second = pedalboard.time_stretch(second.T.copy(), SR, stretch_factor=1.0 / F, high_quality=True).T.astype(np.float32)
mus = first
for _ in range(NV): mus = join(mus, vamp)
mus = join(mus, second)
track = np.zeros((N, 2), np.float32)
j0 = S(M0)
n = min(len(mus), N - j0)
track[j0: j0 + n] = mus[:n]
t = np.arange(N) / SR
track *= np.clip((OUTRO_S + 0.6 - t) / 1.2, 0, 1)[:, None].astype(np.float32)
with wave.open("media_src/ep05/music_track.wav", "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.clip(track, -1, 1) * 32767).astype(np.int16).tobytes())

# ---------- 4 字幕和画面时间映射 ----------
subs = []
for i, (txt, hl) in enumerate(L):
    s, e = o2n(LS[i], INS), o2n(LE[i], INS)
    nxt = o2n(LS[i + 1], INS) if i + 1 < len(L) else e + 1.5
    e2 = min(e + 0.6, nxt - 0.08)         # 说完多留一会儿，但不压到下一句
    subs.append({"s": round(s - 0.08, 3), "e": round(min(max(e2, e), nxt - 0.08), 3), "text": txt,
                 **({"hl": hl} if hl and hl != "HIDE" else {}), **({"hidden": True} if hl == "HIDE" else {})})

ci = lambda i, k: line_chars[i][k][0]
warp = [(0.0, 0.0)]
# 冷开场：四下心跳跟着「监护仪上那条线拉平」，长音从「嘀」开始
wds = [c for seg in asr if seg["s"] < 8 for c in seg["w"]]
t_di = o2n(next(s for s, e, wd in wds if wd.startswith("敌") or wd.startswith("嘀")), INS)
warp.append((3.95, t_di - 0.05))
warp.append((tb(1, 0.6), o2n(LS[1] + (LE[1] - LS[1]) * 0.45, INS)))   # 「我们就会说」
warp.append((tb(3), o2n(LS[2], INS)))
warp.append((tb(5), T_TITLE))
for (i, k, bar, beat) in ANCHOR:
    warp.append((tb(bar, beat), o2n(ci(i, k), INS)))
# 引文卡第二行（旧画面里比第一行晚 0.7 秒出来）跟着「你将」
k_ni = L[26][0].replace("，", "").index("你将")
warp.append((tb(36) + 0.7, o2n(ci(26, k_ni), INS)))
k_ju = L[42][0].replace("，", "").replace("；", "").index("聚则")
warp.append((tb(54) + 0.7, o2n(ci(42, k_ju), INS)))
# 刘丰说完：球悬停（68–72 小节没有新东西，快进过去），再往上飞走（72–74）
warp.append((tb(68), o2n(LE[I_LIU], INS) + 0.25))
warp.append((tb(72), o2n(LE[I_LIU], INS) + 0.55))
warp.append((tb(78), REF_S))
warp.append((tb(78) + REF_DUR, REF_E))
warp.sort()
for (a0, b0), (a1, b1) in zip(warp, warp[1:]):
    assert a1 > a0 and b1 > b0, f"时间映射不是单调的：{(a0, b0)} → {(a1, b1)}"
speeds = [((a1 - a0) / (b1 - b0), round(b0, 1)) for (a0, b0), (a1, b1) in zip(warp, warp[1:])]
print("画面快慢（旧/新）最小、最大：", min(speeds), max(speeds))

json.dump({"lead": LEAD, "musicStart": M0, "titleT": T_TITLE, "bar44": BAR44, "stretch": F, "vamp": NV,
           "refS": REF_S, "refE": REF_E, "outroS": OUTRO_S, "total": TOTAL,
           "warp": [[round(a, 4), round(b, 4)] for a, b in warp], "subs": subs},
          open("src/ep05/vo.json", "w"), ensure_ascii=False, indent=1)
print(f"总长 {TOTAL:.2f}s；字幕 {len(subs)} 句；写出 src/ep05/vo.json")
