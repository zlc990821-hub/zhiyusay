# EP04 STATUS

更新：2026-12-06

## 已完成
- 文案 v2（`SCRIPT.md`、`narration.txt`），用户已配音（豆包，全文无漏读）；按用户要求剪掉结尾“下一期”语音，片尾只出字幕卡“下一期：量子力学里，‘观察’到底改变了什么？”（写作规范第 14 条）。
- 配音剪辑 `audio/edit.json` → `vo_edit.wav`（328.75 s），字幕对齐 `subtitles.json/.srt`。
- 素材 `MATERIALS.md`（玻尔兹曼、爱因斯坦、孔子图册、奥古斯丁版画；洛施密特/贝索用名牌卡）；分镜 `SHOTLIST.md`。
- 合成 `studio/src/ep04/EP04.tsx`（风格 C+：流体墨、粒子状态、宣纸转场、台球精确解、真洗牌、泽尔多维奇宇宙网、沙滩脚印、时空图、书页）。
- 配乐 + 音效 + 混音：`tools/ep04_audio.py` → `audio/score.wav`、`sfx.wav`、`mix.wav`（−16 LUFS，人声处配乐自动压低）。不入 git，可重跑生成。
- 封面四比例 `cover/`（主视觉为模拟帧 `cover/key_ink.png`）；发布文案 `PUBLISH.md`。

## 渲染
- `deliver/work/ep04/render.sh` 分 6 段渲染（无声，CRF 15），之后与 `mix.wav` 合成，再压 1080p / 720p / 分段。

## 已交付（2026-12-06）
- `deliver/EP04_1080p.mp4`（46MB）、`EP04_720p.mp4`（30MB）、`EP04_part1–4.mp4`（13/13/10/9MB，按章节：0:00 / 1:35 / 3:09 / 4:24 切）。
- 时长 5:28.75，音画同长；整体响度 −16.0 LUFS（成片实测）。

## 下一步唯一可执行任务
- 等用户反馈（尤其是配乐是否合适）；有修改则改 `tools/ep04_audio.py` / `studio/src/ep04/` 后重渲对应段，`render.sh` 可断点续跑。
