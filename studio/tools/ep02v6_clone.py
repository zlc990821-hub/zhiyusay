"""第 02 期 v6 配音第一步：克隆句按情绪参考分组生成（src=real 的句子不生成，第二步直接从用户录音里剪）。
用法（在 studio/ 下，F5-TTS 环境）：
  /root/ttsenv/bin/python -I tools/ep02v6_clone.py ../episodes/02_求神不问真假/voice_v6.json public/ep02/voice_rec.wav media_src/ep02/v6
情绪靠参考录音带出来：F5-TTS 会模仿参考那一段的语气和节奏，所以同一个人的录音里，挑讲述、轻松、低缓、真诚、发问五段当参考。
相邻、参考相同、语速相同的句子合成一组（不超过约 60 字）。每组末尾垫一句「就这样。」（模型常把最后一个字截半），第二步切掉。
输出：输出目录/ref_*.wav、g_XX.wav 和 groups.json。断了重跑会跳过已生成的组。
"""
import sys, os, json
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

tts = F5TTS(model="F5TTS_v1_Base", device="cpu")
for g, grp in enumerate(groups, 1):
    grp["file"] = f"g_{g:02d}.wav"; grp["tail"] = TAIL
    path = os.path.join(out_dir, grp["file"])
    if os.path.exists(path): continue
    text = "".join(plan["items"][j]["say"] for j in grp["idx"]).translate({ord(c): None for c in QUOTES}) + TAIL
    ref, ref_text = refs[grp["key"][0]]
    wav, osr, _ = tts.infer(ref_file=ref, ref_text=ref_text, gen_text=text, nfe_step=32, speed=grp["key"][1],
                            remove_silence=False, show_info=lambda *a: None)
    sf.write(path, np.asarray(wav, dtype=np.float32) * 0.5, osr)   # 模型输出会超过 1.0，先降 6dB
    print(f"{grp['file']} [{grp['key'][0]} x{grp['key'][1]}] {len(wav)/osr:.1f}s {text}", flush=True)
    json.dump([{**x, "key": list(x["key"])} for x in groups], open(os.path.join(out_dir, "groups.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
json.dump([{**x, "key": list(x["key"])} for x in groups], open(os.path.join(out_dir, "groups.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("ALL DONE", len(groups), flush=True)
