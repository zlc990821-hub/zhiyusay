# zhiyusay · 知予说小工具

小红书「小工具」（Builder Hub）源码。

## 测测你的紫微命盘（v2.0.0，原「测测你的生年四化」）

输入生日与时辰，排出紫微命盘，并把十二宫逐宫讲清楚：

- **一眼看懂**：命宫主星（附 17.5 万张盘中的占比）、身宫、来因宫、现在走的大限、生年四化
- **十二宫逐宫解读**：每宫「看什么」、主星 × 宫位解读（14 × 12 = 168 条）、双星同宫（24 种）、庙旺利陷、空宫借对宫、生年四化入宫、辅星煞星（14 颗，含火贪/铃贪、禄马交驰、左右/昌曲/魁钺同宫等条件判断）、杂曜（38 颗）、三方四正（可点击跳转）、该宫大限年龄
- 点命盘上的宫位可跳到对应解读；结果图、一键晒到笔记、分享给朋友
- 排盘：[iztro](https://github.com/SylarLong/iztro)（MIT），离线运行，无任何网络请求；生日只在本机计算
- 时间校正：可选「精确到分钟 + 出生地」，自动还原 1986–1991 年夏令时并换算真太阳时（`src/timefix.js`、`src/cities.js`）
- 知识体系：`src/knowledge.js`（四化）+ `src/palace.js`（十二宫逐星）+ `src/stats.js`（命宫统计，由 `scripts/stats-soul.mjs` 生成），口径与依据见 [`docs/体系.md`](docs/体系.md)
- 视觉：夜空星垣 × 宣纸 × 矿物颜料配色；标题字体为思源宋体子集（SIL OFL 1.1）
- 容器能力：`postNote` / `writeTempFile` / `saveImageToPhotosAlbum` / `share` / `getWindowInfo`，均按官方文档做版本与方法判空

## 构建

```bash
npm install
npm test                          # 排盘、四化、来因宫、农历换算、夏令时、真太阳时校验
python3 scripts/subset_font.py    # 文案改动后重新裁剪字体（构建会检查缺字）
python3 scripts/gen_paper.py      # 重新生成宣纸纹理（可选）
node scripts/render_brand.cjs     # 重新渲染图标 brand/icon.png 与封面 brand/cover.png（可选）
node scripts/stats-soul.mjs       # 重新统计命宫组合占比（约 1 分钟，含 iztro 抽样复核）
npm run build                     # 生成 dist/ 并打包 release/zhiyusay-ziwei-v<version>.zip（含合规扫描）
```

上传：创作服务平台 → Builder Hub → 小工具 → 上传小工具，上传 `release/*.zip`，图标/封面见 `brand/`。
