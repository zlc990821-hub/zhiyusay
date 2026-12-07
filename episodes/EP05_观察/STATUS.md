# EP05 STATUS

更新：2026-12-07

## 已完成
- 文字稿 v4（用户确认，锁定）：`SCRIPT.md`、`narration.txt`。
- 配音：用户 2026-12-07 豆包录音 → `audio/vo_raw.m4a`；ASR 逐句核对全文无漏读（`audio/asr_raw.json/.log`）。
- 配音剪辑 `audio/edit.json` → `vo_edit.wav`（321.94 s，约 5:22）：在笑点、条纹长出来、标题、段落处插入停顿（`tools/edit_vo.py`）。
- 用户发来一组 AI 审美短片截图，要求学习其美学 → 新规范 `docs/画面美学规范.md`（风格 D「真实之美」），CLAUDE.md 已指向它。
- 风格样片 `studio/src/ep05/ArcTest.tsx`（`EP05-ArcTest`），输出 `deliver/EP05_styletest.mp4`：NASA 真实月球（LRO 颜色 + 高程）→ 电子落点条纹屏 → NASA Black Marble 夜景地球，同一道弧线做匹配剪辑。素材在 `assets/style/`（NASA，公有领域）。

- 素材库：用户 Pinterest（`library/pinterest.json`，`tools/pin_sync.py` 每次开工同步）新增 L033–L055；SD1.5 扩图 `tools/outpaint.py`（L006/L011/L013/L016 已出 16:9，L027 已出；L003 扩图效果差弃用，改为原图完整居中 + 自身虚化背景 `print` 模式）。
- 画面：超现实拼贴 + 风格 D，代码 `studio/src/ep05/`（timing / fx / collage / scenesA / scenesB / EP05.tsx），31 个镜头全部锚定字幕；转场全是光圈 / 撕纸 / 光扫 / 横推 / 匹配剪辑。检查用 `EP05-Stills`。
- NASA 月球、夜景地球球体预渲染：`tools/ep05_spheres.py`。
- 配乐与音效（自制，A 小调 → 结尾 C 大调）：`tools/ep05_audio.py` → `audio/mix.wav`（−16 LUFS）。
- 封面四比例 `cover/EP05_cover_*.jpg`（`studio/src/ep05/Cover05.tsx`）；发布文案 `PUBLISH.md`。

- **成片已交付**（含自制配乐与音效，-16 LUFS）：`deliver/EP05_1080p.mp4`（≈46MB）、`EP05_720p.mp4`（≈31MB）、`EP05_part1–4.mp4`（按章节 0:00 / 1:28 / 2:42 / 3:57 切，均 ≤14MB）。分段渲染与合成脚本：`deliver/work/ep05/render.sh`、`assemble.sh`（不入 git）。

- **v2（按用户反馈“素材多时布局怪”）**：11 个拥挤镜头按 `docs/画面美学规范.md` 二·五·一 减到“一屏一主体”；S19b 问句移回画内；S20f（一百年了）改用 L057 原图完整居中 + 自身虚化背景（`ep05_pack.py` 的 `print!` 模式；之前的“拉丝 / 地平线延展”两种扩边都有接缝，已删），三种说法写在塔脚下，“一百年了”竖排在左侧虚化区，“还在争”印章在右侧。
- 用户又发来 128 张素材 → 入库 L072–L196（另 3 张与旧图重复未入）。本期只修上面的镜头，新素材主要留给后续期（ESC 键、数表撕开、电脑头 → 下一期“宇宙是不是计算机”）。
- 重渲：`deliver/work/ep05/chain.sh`（等 render3 跑完，补渲 0–6、8、9 段，11 段齐了自动 `assemble.sh`；可断点续跑，容器重启后再跑一次 `nohup ./chain.sh &` 即可）。旧段在 `old2/`。

- **v2 成片已交付**（2026-12-07 12:49）：`deliver/EP05_1080p.mp4`（46MB）、`EP05_720p.mp4`（31MB）、`EP05_part1–4.mp4`（11–13MB）；抽帧总览检查通过。注意：每次 `remotion render` 会在 /tmp 留下约 800MB 的打包目录，`render.sh` 现在每段渲完会删掉（之前写满磁盘导致 4 段失败）。

## 下一步唯一可执行任务
- 等用户看 EP05 v2 反馈；之后开始 EP06（下一期：宇宙会不会是一台计算机？）文字稿，素材可先看 `library/README.md` 第四、五批里标了“下期”的图。
