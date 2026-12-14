# 第 06 期 · 意识 · 状态（2026-12-14）

## 已完成
- 选题、五个视角、字幕（中英）、出处核对：`SCRIPT.md`、`docs/知识库/主题_意识.md`。
- 画面代码 `studio/src/ep06v/`，合成 `Ep06Vibe`（2:50）；两轮截帧检查，问题已改。
- 音效与混音 `studio/sound/ep06v_mix.py`：带歌预览版、无音乐发布版，两版响度一致（−16 LUFS）。

## 交付
- 预览版（带霓虹兔，只看节拍）和发布版（无音乐）都切成 ≤8MB 的小段发给用户。

## 待用户
- 看片反馈；确认发布文案（`SCRIPT.md` 末尾）。
- 发布无音乐版时，在抖音音乐库加《霓虹兔 - Vibe知识大赏》，从头开始、不裁剪。

## 下一步唯一任务
- 按用户反馈修改；之后做世界观的更新和改名（先把大纲 21 节分成「用户自己的模型 / 借古籍的概念 / 小说情节」，请用户挑要留的，再提名字）。

## 重做方法
```
cd studio
python3 tools/ep06v_chars.py            # 改字后重跑
npx remotion render src/index.ts Ep06Vibe out/ep06v/ep06v_video.mp4 --public-dir=public_empty --concurrency=4 --crf=18 --muted
python3 sound/ep06v_mix.py out/ep06v    # 需要 media_src/ep06/ 里的 mp3
```
