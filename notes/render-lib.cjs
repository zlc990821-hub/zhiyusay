// 把 [id, html] 列表渲染成 1080×1440 的 jpg
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

async function renderAll(jobs, outDir, only) {
  fs.mkdirSync(outDir, { recursive: true });
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 1080, height: 1440 }, deviceScaleFactor: 1 });
  const tmp = path.join(outDir, '_tmp.html');
  for (const [id, html] of jobs) {
    if (only && !only.includes(id)) continue;
    fs.writeFileSync(tmp, html);
    await pg.goto('file://' + tmp, { waitUntil: 'load' });
    await pg.evaluate(() => document.fonts.ready);
    await pg.waitForTimeout(400);
    // 超框检查：标了 .fit 的元素不能超出画布
    const bad = await pg.evaluate(() => [...document.querySelectorAll('.fit')].filter(e => { const r = e.getBoundingClientRect(); return r.bottom > 1440 || r.right > 1080 || r.left < 0 || r.top < 0 || (e.style.bottom && e.scrollHeight > e.clientHeight + 2); }).map(e => e.className));
    await pg.screenshot({ path: path.join(outDir, id + '.jpg'), type: 'jpeg', quality: 92 });
    console.log('rendered', id, bad.length ? 'OVERFLOW ' + bad.join(',') : '');
  }
  fs.unlinkSync(tmp);
  await b.close();
}
module.exports = { renderAll };
