// 渲染小工具图标（512×512）与 3:4 封面（1080×1440）：node scripts/render_brand.cjs
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const dir = path.join(__dirname, '..', 'brand');
  const b = await chromium.launch();
  const p = await b.newPage({ deviceScaleFactor: 1 });
  await p.setViewportSize({ width: 512, height: 512 });
  await p.goto('file://' + path.join(dir, 'icon.html')); await p.waitForTimeout(400);
  await p.screenshot({ path: path.join(dir, 'icon.png') });
  await p.setViewportSize({ width: 1080, height: 1440 });
  await p.goto('file://' + path.join(dir, 'cover.html')); await p.waitForTimeout(600);
  await p.screenshot({ path: path.join(dir, 'cover.png') });
  await b.close();
})();
