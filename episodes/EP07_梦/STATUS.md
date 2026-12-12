# EP07 第7期《人为什么会做梦？》STATUS

更新：2026-12-12

## 已完成
- 开工前同步素材：`python3 -I tools/pin_sync.py` 新增 L207（揭开银色餐盖、空托盘），已整理入库，用于“无梦深睡里，‘你’去哪了？”。
- 文字稿 v1（1714 字）被用户退回：“没讲清楚为什么，例子太多，要像上课一样一二三讲清楚”。
- 文字稿 v2（1308 字）：上课式“结论 + 一二三 + 三句话总结”。用户随后要求参考现有文献和优秀视频。
- 参考调研：`RESEARCH.md`（TED-Ed、Vsauce、PBS、Quanta/Zadra；NEXTUP、过拟合大脑、夜间治疗等理论）。
- 文字稿 v3：`SCRIPT.md`，骨架同 v2；第一点讲机制，第二点讲功能，第三点加反转“离谱可能正是用处”（加入勒维的故事、AI 掺噪声）。`narration.txt` 1484 字，约 4:45。
- 文字稿 v4：按用户要求加入天元视角（片尾约 45 秒，三魂七魄：七魄管身体那把锁，人魂是下班的审稿人，看梦的也许是天魂；明确标注假说）。`narration.txt` 1708 字，约 5:25。用户评：还是不对；单独说“以下是天元”逻辑差。
- 用户选定方向：以“谁在看梦”为主线（原书第 12 回）。
- 文字稿 v5：排除法（身体 / 白天的你 / 记忆）→ 答出“为什么做梦” → 回到“谁在看” → 天元猜想作为第四个位置的候选自然接上。`narration.txt` 约 1420 字，约 4:30。

- 用户发来 v5 全文配音（248.6s）。ASR 核对与 v5 完全一致，视为文字稿锁定（未加笛卡尔句）。
- 配音剪辑：`audio/edit.json` → `vo_edit.wav` 265.9s，−16 LUFS；字幕 125 行（`subtitles.txt/json/srt`），对齐完成。
- 素材包：`tools/ep07_pack.py` → `assets/pack/`（32 张，不入 git），`assets/contact.jpg` 已过目。

- 分镜 `SHOTLIST.md`；画面 `studio/src/ep07/`（软木板排除法、只有一个座位的放映厅、云上睡着的人贯穿）；关键帧全片检查并修正。
- 音效 `tools/ep07_audio.py`（无配乐）→ `audio/mix.wav`（−16 LUFS）。
- 封面四比例 `cover/`；发布文案 `PUBLISH.md`。
- 渲染：`tools/render_chunks.sh EP07 8007 deliver/work/ep07`（可续跑）→ `tools/assemble.sh EP07 deliver/work/ep07 episodes/EP07_梦/audio/mix.wav deliver 65.39 148.47 214.35`。

## 待确认
- 下一期（EP08 季终）片名（暂不做片尾预告）。
- 用户看片反馈。

## 下一步唯一可执行任务
- 渲染完成 → 合成交付 → 检查时长/响度/体积 → 交付。
