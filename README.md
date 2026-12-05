# zhiyusay · 知予说小工具

小红书「小工具」（Builder Hub）源码。

## 测测你的生年四化（v1.0.0）

输入生日与时辰，排出紫微命盘：生年四化（禄权科忌）落宫与解读、来因宫、命宫主星、身宫、十二宫大限，可保存结果图、一键晒到笔记、分享给朋友。

- 排盘：[iztro](https://github.com/SylarLong/iztro)（MIT），离线运行，无任何网络请求；生日只在本机计算
- 时间校正：可选「精确到分钟 + 出生地」，自动还原 1986–1991 年夏令时并换算真太阳时（`src/timefix.js`、`src/cities.js`）
- 知识体系：`src/knowledge.js`（四化表、十二宫义、39 组星曜化象、48 条四化入宫、12 条来因宫、14 主星），口径与依据见 [`docs/体系.md`](docs/体系.md)
- 视觉：夜空星垣（北斗、紫微垣按真实星位投影）× 宣纸 × 矿物颜料配色；标题字体为思源宋体子集（SIL OFL 1.1）
- 容器能力：`postNote` / `writeTempFile` / `saveImageToPhotosAlbum` / `share` / `getWindowInfo`，均按官方文档做版本与方法判空

## 构建

```bash
npm install
npm test                          # 排盘、四化、来因宫、农历换算、夏令时、真太阳时校验
python3 scripts/subset_font.py    # 文案改动后重新裁剪字体（构建会检查缺字）
python3 scripts/gen_paper.py      # 重新生成宣纸纹理（可选）
node scripts/render_brand.cjs     # 重新渲染图标 brand/icon.png 与封面 brand/cover.png（可选）
npm run build                     # 生成 dist/ 并打包 release/zhiyusay-sihua-v<version>.zip（含合规扫描）
```

上传：创作服务平台 → Builder Hub → 小工具 → 上传小工具，上传 `release/*.zip`，图标/封面见 `brand/`。
