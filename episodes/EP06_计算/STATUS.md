# EP06 STATUS

更新：2026-12-11

## 已完成
- 开工前 `python3 -I tools/pin_sync.py`：无新图（素材库仍为 L001–L196）。
- 文字稿 v1 → v2（用户：开头直接把假设当真讲，后面一条一条验证；改成“验货清单”结构）：`SCRIPT.md`（旁白 + 趣味设计 + 视觉构想 + 事实核查 + 两份自查）、纯旁白 `narration.txt`（约 1640 字，预计 5:30）。
- `PROJECT_BRIEF.md`。

- 用户 2026-12-10 发来豆包配音（录屏 .mov，画面全黑）→ `audio/vo_raw.m4a`（274.3 s，约 4:34，比预估短，语速比 EP05 快）。说明读的是 v2，视为文字稿 v2 已确认。
- 用户要求：本期**不做 BGM**，只放合适的音效（已写入 CLAUDE.md 第 3 条）。
- ASR 逐句核对（`audio/asr_raw.json/.log`，可疑处截短片段复核）：其余全文无漏读；**漏了两句**：
  1. “还记得第4期吗？”（只读了“熵，只能增加”，不影响理解，可以不补）
  2. “你每删一条聊天记录，宇宙都要收一笔手续费。”（名场面候选，67 s / 100.9 s 处前后都没有停顿空档，确认不在录音里）
  - ASR 的“尼凯尔 / 庄舟 / 蓝道尔 / 露线 / 是难的吗”是识别错误，字幕按文字稿。

- 用户补录两句 → `audio/vo_pickup.m4a`，`tools/splice_vo.py`（`audio/splice.json`）插回 → `vo_edit.wav`（312.3 s，含停顿 `audio/edit.json`）；字幕 `subtitles.json`（136 行，对齐编辑后配音的 ASR）。
- 分镜 `SHOTLIST.md`；素材包 `tools/ep06_pack.py` → `assets/pack/`（不入 git，可重建）。用户又发 10 张（L197–L206：电话、蝴蝶、灯泡、电路板、光柱、月亮公路、台灯城市）。
- 扩图：本地 SD 扩图被用户否决（不自然）。**用户会自己用豆包 / Seedream 扩好 6 张发来**：L198(IMG_5389) L199(5388) L200(5387) L202(5385) L203(5384) L204(5383) → 存为 `library/wide/Lxxx_169.jpg` 后重跑 `ep06_pack.py`。在那之前用“原图居中 + 自身虚化”的临时版。

- 2026-12-11 用户发来扩好的 6 张：L197 L198 L199 L200 L202 L203（L204 月亮公路**这次没有**，仍用临时版；收到后存 `library/wide/L204_169.jpg`，重跑 `python3 -I tools/ep06_pack.py`，只需重渲第 11 段 `deliver/work/ep06/render.sh 10`）。L197 绿色听筒加在“这个比特，宇宙还没告诉我们”（S33b）。
- 合成 `studio/src/ep06/`（kit / sims / scenesA / scenesB / EP06 / Stills / Cover06），35 个镜头，静帧逐镜检查过（二十问改成 LED 点阵、双势阱修正、验货单避开角标）。分镜表已按成片更新。
- 音效 `tools/ep06_audio.py`（**无配乐**，只有动作音效，比人声低 4–8 dB）→ `audio/mix.wav`（-16 LUFS）。
- 封面 4 比例 `cover/`；发布文案 `PUBLISH.md`。
- 渲染：`deliver/work/ep06/render.sh`（可续跑，11 段）→ `assemble.sh` 出 1080p / 720p / part1–4。

## 下一步唯一可执行任务
- **已交付（2026-12-11）**：`deliver/EP06_1080p.mp4`（44.6MB）、`EP06_720p.mp4`（29.6MB）、`EP06_part1–4.mp4`（10–13MB），5:13，−16 LUFS，无配乐。交付前修正：西文衬线数字改为等高数字（10¹²⁰ 不再像 IO）、片尾“下一期”加暗底。
- 等用户反馈；用户发来 L204（通往月亮的路）扩图后：存 `library/wide/L204_169.jpg` → `python3 -I tools/ep06_pack.py` → 删 `deliver/work/ep06/c10.mp4` → `render.sh 10` → `assemble.sh`。
