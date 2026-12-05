# zhiyusay · 知予说小工具

小红书「小工具」（Builder Hub）源码。

## 测测你的生年四化（v1.0.0）

输入生日与时辰，排出紫微命盘，展示生年四化（禄权科忌）落宫与解读，可保存结果图、一键晒到笔记、分享给朋友。

- 排盘：[iztro](https://github.com/SylarLong/iztro)（MIT），离线运行，无任何网络请求
- 文案：`src/content.js`（四化 × 十二宫 48 条 + 十四主星），口径为传统文化与性格倾向参考，不做吉凶判断
- 容器能力：`postNote` / `writeTempFile` / `saveImageToPhotosAlbum` / `share` / `getWindowInfo`，均按官方文档做版本与方法判空

## 构建

```bash
npm install
npm test        # 排盘引擎快速校验
npm run build   # 生成 dist/ 并打包 release/zhiyusay-sihua-v<version>.zip（含合规扫描）
```

上传：创作服务平台 → Builder Hub → 小工具 → 上传小工具，上传 `release/*.zip`，图标/封面见 `brand/`。
