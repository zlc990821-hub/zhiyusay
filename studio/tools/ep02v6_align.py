"""第 02 期 v6 配音第二步：克隆组切成逐句、真录音句直接剪出，按计划里的停顿拼成一条人声，写出时间轴。
用法（在 studio/ 下，系统 Python）：
  python3 tools/ep02v6_align.py ../episodes/02_求神不问真假/voice_v6.json public/ep02/voice_rec.wav media_src/ep02/v6 public/ep02/voice_v6.wav src/ep02/timeline_v6.json
- 克隆组：faster-whisper 逐字识别，和稿子对齐，在句间静音处下刀；末尾垫的「就这样。」切掉。
- 真录音句：按 at 起止剪，两端收到静音处。
- 响度：克隆句按有声部分的均方根，对齐到真录音句的中位数，避免一句响一句轻。
- 停顿：每句后停 after 秒；gap 照留；段落（sec）前停 2.6 秒，章回纸页在这段安静里出现。
同时在克隆目录写 对齐报告.txt（识别结果和稿子不一样的字）。哪组有问题，删掉 g_XX.wav 重跑第一步即可。
"""
import sys, os, json, difflib
import wave
import numpy as np


class sf:
    """系统 Python 没有 soundfile：用标准库 wave 读写 16 位单声道"""
    @staticmethod
    def read(path, dtype="float32"):
        with wave.open(path) as w:
            assert w.getsampwidth() == 2
            x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
            if w.getnchannels() > 1: x = x.reshape(-1, w.getnchannels()).mean(1)
            return x, w.getframerate()

    @staticmethod
    def write(path, y, sr, subtype=None):
        with wave.open(path, "wb") as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr)
            w.writeframes((np.clip(y, -1, 1) * 32767).astype(np.int16).tobytes())
from scipy.signal import resample_poly
from scipy.interpolate import CubicSpline
from faster_whisper import WhisperModel
from opencc import OpenCC
from pypinyin import lazy_pinyin

plan_path, rec_path, clone_dir, out_wav, out_json = sys.argv[1:6]
plan = json.load(open(plan_path, encoding="utf-8"))
groups = json.load(open(os.path.join(clone_dir, "groups.json"), encoding="utf-8"))
SR = 48000
PUN = set("，。？！；：、「」『』“”‘’（）…—,.?!;:\"' \n*《》【】")
SEC_GAP = 2.6
cc = OpenCC("t2s")
model = WhisperModel("small", device="cpu", compute_type="int8")
rec, rsr = sf.read(rec_path, dtype="float32")
assert rsr == SR


def rms_frames(x, hop):
    n = len(x) // hop
    return np.sqrt(np.mean(x[: n * hop].reshape(n, hop) ** 2, axis=1) + 1e-12)


def fade(seg, ms=10):
    k = min(len(seg) // 2, int(SR * ms / 1000))
    if k: seg = seg.copy(); seg[:k] *= np.linspace(0, 1, k); seg[-k:] *= np.linspace(1, 0, k)
    return seg


def active_rms(x):
    r = rms_frames(x, 480)
    v = r[r > r.max() * 0.1]
    return float(np.sqrt(np.mean(v ** 2))) if len(v) else 1e-6


def trim_real(a, b):
    """真录音：起止各往里收到最安静的 10ms 帧（在给定边界 ±0.12 秒内）"""
    hop = 480
    def quiet(t, lo, hi):
        s, e = int((t + lo) * SR), int((t + hi) * SR)
        r = rms_frames(rec[s:e], hop)
        return (s + int(np.argmin(r)) * hop) / SR
    a2 = quiet(a, -0.12, 0.08); b2 = quiet(b, -0.08, 0.12)
    return rec[int(a2 * SR): int(b2 * SR)]


def split_group(grp):
    """克隆组 → 每句一段（48kHz），外加对齐报告一行"""
    x24, sr = sf.read(os.path.join(clone_dir, grp["file"]), dtype="float32")
    x24 = x24.astype(np.float64)
    clip = np.abs(x24) >= 32700 / 32768          # 存盘时个别采样削了顶：用三次样条补回峰形
    if clip.any():
        good = np.where(~clip)[0]; yv = CubicSpline(good, x24[good])(np.where(clip)[0])
        x24[clip] = np.sign(x24[clip]) * np.clip(np.abs(yv), 1.0, 1.15)
    x24 = x24.astype(np.float32)
    sents = [plan["items"][j]["say"] for j in grp["ids"]] + [grp["tail"]]
    segs, _ = model.transcribe(resample_poly(x24, 2, 3).astype(np.float32), language="zh", word_timestamps=True, beam_size=5,
                               condition_on_previous_text=False, initial_prompt="以下是普通话的句子。")
    ac, at = [], []
    for s in segs:
        for w in s.words or []:
            chars = [c for c in cc.convert(w.word) if c not in PUN]
            for k, c in enumerate(chars):
                d = (w.end - w.start) / len(chars)
                ac.append(c); at.append((w.start + k * d, w.start + (k + 1) * d))
    sc, owner = [], []
    for j, say in enumerate(sents):
        for c in say:
            if c not in PUN: sc.append(c); owner.append(j)
    sm = difflib.SequenceMatcher(None, sc, ac, autojunk=False)
    st, en = [None] * len(sc), [None] * len(sc)
    for a, b, n in sm.get_matching_blocks():
        for k in range(n): st[a + k], en[a + k] = at[b + k]
    known = [i for i in range(len(sc)) if st[i] is not None]
    for i in range(len(sc)):
        if st[i] is None:
            pv = max([k for k in known if k < i], default=None); nx = min([k for k in known if k > i], default=None)
            if pv is None and nx is None: st[i] = en[i] = len(x24) / sr * i / len(sc)
            elif pv is None: st[i] = en[i] = st[nx]
            elif nx is None: st[i] = en[i] = en[pv]
            else: f = (i - pv) / (nx - pv); st[i] = en[i] = en[pv] + (st[nx] - en[pv]) * f
    tstart = owner.index(len(sents) - 1)
    diffs, bad = [], 0
    for op, a, b, c, d in sm.get_opcodes():
        if op == "equal" or a >= tstart: continue
        same = lazy_pinyin("".join(sc[a:b])) == lazy_pinyin("".join(ac[c:d]))
        bad += 0 if same else max(b - a, d - c)
        diffs.append(f"稿「{''.join(sc[a:b])}」→听「{''.join(ac[c:d])}」" + ("(同音)" if same else ""))
    line = f"{grp['file']} [{grp['key'][0]}] {'⚠ ' if bad >= 2 else ''}对上 {sum(1 for i in known if i < tstart)}/{tstart}  " + ("；".join(diffs) if diffs else "全对")

    r = rms_frames(x24, 240); thr = max(np.percentile(r, 10) * 4, r.max() * 0.025)
    voiced = r > thr; vi = np.where(voiced)[0]
    first = lambda j: owner.index(j)
    last = lambda j: len(owner) - 1 - owner[::-1].index(j)
    out, a0 = [], max(0, vi[0] - 5) if len(vi) else 0
    if len(vi) > 40:                              # 开头偶尔多出一个很短的音（不到 0.18 秒，后面紧跟一个深谷）：是参考录音带出来的残音，切掉
        db = 20 * np.log10(r + 1e-9); v0 = vi[0]
        w0, w1 = v0 + 5, min(len(r) - 1, v0 + 25)
        m = w0 + int(np.argmin(db[w0:w1]))
        after = np.median(db[m + 3: m + 33])
        d0 = next((k for k in range(w0, m + 1) if db[k] < after - 15), m)   # 谷从哪一帧开始
        # 只在这段短音不是稿子第一个字时切：识别出的第一个字落在谷之前，说明那是真字（如「这不太像」的「这」）
        if d0 - v0 < 18 and after - db[m] > 18 and st[0] >= (m - 2) / 100 - 0.06:
            a0 = max(a0, m - 2); line_note = f"  （切掉开头 {(m - v0) / 100:.2f}s 残音）"
        else: line_note = ""
    else: line_note = ""
    blocks = sm.get_matching_blocks()
    if not line_note and blocks and blocks[0][0] == 0 and blocks[0][1] > 0:
        # 识别出稿子第一个字前面还有字（多出来的音）：在多出的字和第一个字之间最安静处下刀
        b = blocks[0][1]; lo = int((at[b - 1][0] + at[b - 1][1]) / 2 * 100); hi = max(lo + 2, int(at[b][0] * 100) + 4)
        m = lo + int(np.argmin(r[lo:hi])); a0 = max(a0, m - 1)
        line_note = f"  （识别出开头多了「{''.join(ac[:b])}」，切到 {m / 100:.2f}s）"
    for j in range(len(sents) - 1):
        if j + 1 == len(sents) - 1 and len(vi):
            # 和垫句「就这样」之间：识别的时间有时早有时晚，不可靠。垫句固定三个字，
            # 就在有声部分结束前 0.4~0.9 秒里找最安静的地方下刀（平滑后取最低点，再退到这段安静的开头）
            le = int(vi[-1]); lo2, hi2 = max(a0 + 1, le - 90), max(a0 + 2, le - 40)
            rs = np.convolve(r, np.ones(3) / 3, "same"); m = lo2 + int(np.argmin(rs[lo2:hi2]))
            k = m
            while k > lo2 and not voiced[k - 1]: k -= 1
            cut = min(m, k + 6) if not voiced[m] else m
            out.append(resample_poly(x24[a0 * 240: (cut + 1) * 240], 2, 1).astype(np.float32))
            continue
        lo = int(max(0, en[last(j)] - 0.2) * 100); hi = int(min(len(r) - 1, st[first(j + 1)] * 100 + 20))
        if hi <= lo: hi = lo + 1
        win = ~voiced[lo:hi]; best, run, bs = (0, lo, lo), 0, lo
        for k, q in enumerate(win):
            if q:
                if run == 0: bs = lo + k
                run += 1
                if run > best[0]: best = (run, bs, lo + k + 1)
            else: run = 0
        if best[0] == 0:
            m = lo + int(np.argmin(r[lo:hi])); best = (0, m, m)
        seg = x24[a0 * 240: (best[1] + 6) * 240]
        out.append(resample_poly(seg, 2, 1).astype(np.float32))
        a0 = max(best[1] + 6, best[2] - 4)
    return out, line + line_note


# 1. 切好每一句
IDX = {it["say"]: j for j, it in enumerate(plan["items"]) if "say" in it}
for grp in groups:                                # 按文字认句子（稿子增删过句子，序号会变）
    grp["ids"] = [IDX[x] for x in grp["says"]] if "says" in grp else grp["idx"]
lines, report = {}, []
for grp in groups:
    segs, rep = split_group(grp); report.append(rep); print(rep, flush=True)
    for j, seg in zip(grp["ids"], segs): lines[j] = seg
real_rms = []
for j, it in enumerate(plan["items"]):
    if it.get("src") == "real":
        lines[j] = trim_real(*it["at"]); real_rms.append(active_rms(lines[j]))
target = float(np.median(real_rms))
for j, it in enumerate(plan["items"]):
    if "say" in it and it.get("src") != "real":
        lines[j] = lines[j] * min(4.0, target / active_rms(lines[j]))

# 2. 拼接
pieces, items, t = [], [], 0.0
def silence(sec):
    global t
    pieces.append(np.zeros(int(round(sec * SR)), np.float32)); t += sec
silence(0.3)
for j, it in enumerate(plan["items"]):
    if "sec" in it:
        if it["no"] > 0: silence(SEC_GAP)
        items.append({"type": "section", "at": round(t - (SEC_GAP if it["no"] > 0 else 0), 3), "title": it["sec"], "no": it["no"]}); continue
    if "gap" in it:
        items.append({"type": "gap", "at": round(t, 3), "len": it["gap"], "hint": it["hint"]}); silence(it["gap"]); continue
    seg = fade(lines[j]); start = t
    pieces.append(seg); t += len(seg) / SR
    items.append({"type": "line", "start": round(start, 3), "end": round(t, 3), "text": it["say"],
                  "src": it.get("src", "clone"), "ref": it.get("ref", "")})
    silence(it.get("after", 0.5))
silence(0.5)
y = np.concatenate(pieces)
peak = np.abs(y).max()
if peak > 0.95: y *= 0.95 / peak
sf.write(out_wav, y, SR, subtype="PCM_16")
json.dump({"duration": round(t, 3), "voice": "v6：用户录音＋同一录音克隆（F5-TTS，分情绪参考）", "items": items},
          open(out_json, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
open(os.path.join(clone_dir, "对齐报告.txt"), "w", encoding="utf-8").write("\n".join(report) + "\n")
print(f"done {t:.1f}s  lines={sum(1 for i in items if i['type']=='line')}")
