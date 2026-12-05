// 扫码登录：node login.js  → 生成 xhs-login-qr.png，让账号主人用小红书 App「扫一扫」扫码
// 已登录则直接输出 ALREADY_LOGGED_IN。二维码过期会自动刷新并覆盖图片。
const { connect } = require('./lib');
const fs = require('fs');
const OUT = process.env.QR_OUT || 'xhs-login-qr.png';
const log = m => { console.log(new Date().toISOString(), m); fs.writeFileSync(OUT + '.status', m); };
(async () => {
  const { browser, ctx, page } = await connect();
  try {
    await page.goto('https://creator.xiaohongshu.com/new/home', { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(5000);
    if (!/login/.test(page.url())) { log('ALREADY_LOGGED_IN'); return; }
    // 创作平台登录框右上角 64x64 的小图标是「切换到扫码登录」
    const switcher = await page.evaluateHandle(() => [...document.querySelectorAll('img')].find(e => { const r = e.getBoundingClientRect(); return e.offsetParent && Math.round(r.width) === 64 && Math.round(r.height) === 64; }));
    if (switcher.asElement()) await switcher.asElement().click();
    await page.waitForTimeout(3000);
    const snap = async n => {
      const h = await page.evaluateHandle(() => [...document.querySelectorAll('img, canvas')].filter(e => e.offsetParent).map(e => [e, e.getBoundingClientRect()]).filter(([, r]) => r.width >= 120 && Math.abs(r.width - r.height) < 4).map(([e]) => e)[0]);
      const b = h.asElement() ? await h.asElement().boundingBox() : null;
      if (b && b.width > 100) await page.screenshot({ path: OUT, clip: { x: b.x - 20, y: b.y - 20, width: b.width + 40, height: b.height + 40 } });
      else await page.screenshot({ path: OUT });
      log('QR_READY #' + n);
    };
    let n = 1; await snap(n);
    const t0 = Date.now();
    while (Date.now() - t0 < 6 * 60 * 1000) {
      await page.waitForTimeout(3000);
      if (!/login/.test(page.url())) { log('LOGGED_IN'); return; }
      const body = await page.evaluate(() => document.body.innerText);
      if (/过期|失效/.test(body)) {
        const r = page.getByText(/刷新|重新获取/).first();
        if (await r.count()) await r.click().catch(() => {});
        await page.waitForTimeout(2500); await snap(++n);
      }
    }
    log('TIMEOUT');
  } finally { await browser.close(); }
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
