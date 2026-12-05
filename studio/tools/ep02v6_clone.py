"""第 02 期 v6 配音第一步：克隆句按情绪参考分组生成（src=real 的句子不生成，第二步直接从用户录音里剪）。
用法（在 studio/ 下，F5-TTS 环境）：
  /root/ttsenv/bin/python -I tools/ep02v6_clone.py ../episodes/02_求神不问真假/voice_v6.json public/ep02/voice_rec.wav media_src/ep02/v6
情绪靠参考录音带出来：F5-TTS 会模仿参考那一段的语气和节奏，所以同一个人的录音里，挑讲述、轻松、低缓、真诚、发问五段当参考。
相邻、参考相同、语速相同的句子合成一组（不超过约 60 字）。每组末尾垫一句「就这样。」（模型常把最后一个字截半），第二步切掉。
输出：输出目录/ref_*.wav、g_XX.wav 和 groups.json。断了重跑会跳过已生成的组。
稿子改了也能重跑：已生成的组按「参考＋语速＋文字」认（manifest.json，第一次从 gen.log 补齐），只生成新的组，编号接着往后排。
"""
import sys, os, json, re
import numpy as np, soundfile as sf
from f5_tts.api import F5TTS

plan_path, rec_path, out_dir = sys.argv[1:4]
os.makedirs(out_dir, exist_ok=True)
plan = json.load(open(plan_path, encoding="utf-8"))
TAIL = "就这样。"
QUOTES = "「」『』“”"

rec, sr = sf.read(rec_path, dtype="float32")
refs = {}
for k, r in plan["refs"].items():
    p = os.path.join(out_dir, f"ref_{k}.wav")
    a, b = r["at"]
    seg = rec[int(a * sr): int(b * sr)].copy()
    n = int(0.01 * sr); seg[:n] *= np.linspace(0, 1, n); seg[-n:] *= np.linspace(1, 0, n)
    sf.write(p, seg, sr)
    refs[k] = (p, r["text"].translate({ord(c): None for c in QUOTES}))

groups, cur = [], None
for i, it in enumerate(plan["items"]):
    if "say" not in it or it.get("src") == "real":
        cur = None; continue
    key = (it["ref"], it["speed"])
    if cur and cur["key"] == key and sum(len(plan["items"][j]["say"]) for j in cur["idx"]) + len(it["say"]) <= 60:
        cur["idx"].append(i)
    else:
        cur = {"key": key, "idx": [i]}; groups.append(cur)

# 已生成的组：参考|语速|文字 → 文件
man_path = os.path.join(out_dir, "manifest.json")
man = json.load(open(man_path, encoding="utf-8")) if os.path.exists(man_path) else {}
log_path = os.path.join(out_dir, "gen.log")
if os.path.exists(log_path):
    for m in re.finditer(r"(g_\d+\.wav) \[(\w+) x([\d.]+)\] [\d.]+s (.*?)" + TAIL, open(log_path, encoding="utf-8", errors="ignore").read()):
        man.setdefault(f"{m[2]}|{float(m[3])}|{m[4]}", m[1])
man = {k: v for k, v in man.items() if os.path.exists(os.path.join(out_dir, v))}
taken = {int(v[2:-4]) for v in man.values()} | {int(f[2:-4]) for f in os.listdir(out_dir) if re.fullmatch(r"g_\d+\.wav", f)}
for grp in groups:
    grp["says"] = [plan["items"][j]["say"] for j in grp["idx"]]
    grp["text"] = "".join(grp["says"]).translate({ord(c): None for c in QUOTES})
    grp["gkey"] = f"{grp['key'][0]}|{float(grp['key'][1])}|{grp['text']}"
    grp["tail"] = TAIL
    if grp["gkey"] in man: grp["file"] = man[grp["gkey"]]
    else:
        n = max(taken, default=0) + 1; taken.add(n); grp["file"] = f"g_{n:02d}.wav"
print("要生成：", [g["file"] for g in groups if g["gkey"] not in man], flush=True)
if os.environ.get("DRY"): sys.exit()          # DRY=1：只看要生成哪几组

def save():
    json.dump(man, open(man_path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    json.dump([{k: (list(v) if k == "key" else v) for k, v in x.items() if k not in ("text", "gkey")} for x in groups],
              open(os.path.join(out_dir, "groups.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
save()

tts = F5TTS(model="F5TTS_v1_Base", device="cpu")
for grp in groups:
    path = os.path.join(out_dir, grp["file"])
    if grp["gkey"] in man and os.path.exists(path): continue
    text = grp["text"] + TAIL
    ref, ref_text = refs[grp["key"][0]]
    wav, osr, _ = tts.infer(ref_file=ref, ref_text=ref_text, gen_text=text, nfe_step=32, speed=grp["key"][1],
                            remove_silence=False, show_info=lambda *a: None)
    sf.write(path, np.asarray(wav, dtype=np.float32) * 0.5, osr)   # 模型输出会超过 1.0，先降 6dB
    print(f"{grp['file']} [{grp['key'][0]} x{grp['key'][1]}] {len(wav)/osr:.1f}s {text}", flush=True)
    man[grp["gkey"]] = grp["file"]; save()
save()
print("ALL DONE", len(groups), flush=True)
