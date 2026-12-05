// 用法：node publish_note.js <id> <YYYY-MM-DD> [--dry]
// 批次目录用环境变量 BATCH 指定（默认 batch1），如：BATCH=batch2 node publish_note.js 08 2026-12-13
const { connect } = require('./lib');
const fs = require('fs');
const path = require('path');
const BATCH_DIR = path.join(__dirname, '..', process.env.BATCH || 'batch1');
const DATA = JSON.parse(fs.readFileSync(path.join(BATCH_DIR, 'notes.json'), 'utf8'));
const IMG = path.join(BATCH_DIR, 'img') + '/';
const TOOL = '测测你的生年四化';
const [id, date, flag] = process.argv.slice(2);
const dry = flag === '--dry';
const note = DATA.notes.find(n => n.id === id);
const when = `${date} ${DATA.time}`;
const log = (...a) => console.log(`[${id}]`, ...a);

(async () => {
  if (!note || !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('bad args');
  const { browser, page } = await connect();
  try {
    await page.goto('https://creator.xiaohongshu.com/publish/publish?source=official&from=menu&target=image', { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForSelector('input.upload-input', { state: 'attached', timeout: 30000 });
    await page.setInputFiles('input.upload-input', note.images.map(f => IMG + f));
    await page.waitForSelector('input[placeholder*="填写标题"]', { timeout: 60000 });
    await page.waitForFunction(n => document.body.innerText.includes(`${n}/18`), note.images.length, { timeout: 60000 });
    await page.waitForTimeout(2500);
    const know = page.getByText('我知道了', { exact: true });
    if (await know.count()) await know.first().click().catch(() => {});

    // 标题
    await page.fill('input[placeholder*="填写标题"]', note.title);

    // 正文
    const ed = page.locator('.tiptap.ProseMirror');
    await ed.click();
    for (let i = 0; i < note.body.length; i++) {
      if (note.body[i]) await page.keyboard.insertText(note.body[i]);
      await page.keyboard.press('Enter');
    }
    await page.keyboard.press('Enter');

    // 话题
    for (const t of note.topics) {
      await page.keyboard.type('#' + t, { delay: 70 });
      const item = page.locator('#creator-editor-topic-container .item').filter({ has: page.locator('.name', { hasText: new RegExp('^#' + t + '$') }) }).first();
      await item.waitFor({ state: 'visible', timeout: 15000 });
      await item.click();
      await page.waitForTimeout(600);
    }
    const topicNodes = await ed.evaluate(e => [...e.querySelectorAll('a, [class*="tag"], [data-type]')].map(x => x.innerText.trim()).filter(s => s.startsWith('#')));
    log('话题节点', topicNodes.join(' '));

    // 小工具
    const trig = page.getByText('添加小工具', { exact: true }).first();
    await trig.scrollIntoViewIfNeeded();
    await trig.click();
    await page.waitForTimeout(1500);
    let opt = page.locator('.d-popover:visible, .d-dropdown:visible').getByText(TOOL, { exact: true }).first();
    if (!(await opt.count())) {
      await page.keyboard.type(TOOL, { delay: 60 });
      await page.waitForTimeout(2500);
      opt = page.locator('.d-popover:visible, .d-dropdown:visible').getByText(TOOL, { exact: true }).first();
    }
    await opt.waitFor({ state: 'visible', timeout: 15000 });
    await opt.click();
    await page.waitForTimeout(1500);

    // 定时发布
    const sw = page.locator('.post-time-switch-container .d-switch').first();
    await sw.scrollIntoViewIfNeeded();
    const checked = await page.locator('.post-time-switch-container input[type=checkbox]').first().isChecked();
    if (!checked) await sw.click();
    const dt = page.locator('.date-picker-container input.d-text').first();
    await dt.waitFor({ state: 'visible', timeout: 10000 });
    await dt.click();
    await page.keyboard.press('Control+A');
    await page.keyboard.type(when, { delay: 40 });
    await page.keyboard.press('Enter');
    await page.waitForTimeout(800);
    await page.mouse.click(1150, 200);
    await page.waitForTimeout(800);

    // 校验
    const st = await page.evaluate(() => ({
      title: document.querySelector('input[placeholder*="填写标题"]').value,
      body: document.querySelector('.tiptap.ProseMirror').innerText,
      when: (document.querySelector('.date-picker-container input.d-text') || {}).value,
      page: document.body.innerText,
    }));
    const checks = {
      title: st.title === note.title,
      when: st.when === when,
      tool: (st.page.match(new RegExp(TOOL, 'g')) || []).length >= 1 && !/添加小工具\n/.test(st.page.split('添加组件')[1] || '') ,
      body: note.body.filter(Boolean).every(l => st.body.replace(/\s/g, '').includes(l.replace(/\s/g, ''))),
      topics: note.topics.every(t => st.body.includes('#' + t)),
      noAI: !/笔记含AI合成内容/.test(st.page.split('添加内容类型声明')[0].slice(-200)),
    };
    log('校验', JSON.stringify(checks), '| 时间', st.when, '| 正文字数', [...st.body].length);
    await page.locator('.tiptap.ProseMirror').scrollIntoViewIfNeeded();
    await page.setViewportSize({ width: 1280, height: 2200 }); await page.waitForTimeout(500);
    await page.locator('.tiptap.ProseMirror').screenshot({ path: `pubshot_${id}_top.png` });
    await page.setViewportSize({ width: 1280, height: 860 }); await page.waitForTimeout(500);
    await page.screenshot({ path: `pubshot_${id}_a.png` });
    await page.locator('.post-time-switch-container').scrollIntoViewIfNeeded();
    await page.screenshot({ path: `pubshot_${id}_b.png` });
    const bad = Object.entries(checks).filter(([, v]) => !v).map(([k]) => k);
    if (bad.length) throw new Error('校验未通过: ' + bad.join(','));
    if (dry) { log('DRY RUN，未发布'); return; }

    const pb = page.locator('xhs-publish-btn').first();
    const bb = await pb.boundingBox();
    log('按钮区域', JSON.stringify(bb));
    if (!bb || Math.round(bb.width) !== 680 || Math.round(bb.height) !== 90) throw new Error('发布按钮位置与预期不符，停止');
    await pb.screenshot({ path: `pubshot_${id}_btn.png` });
    const fsx = require('fs');
    const clickPublish = () => pb.click({ position: { x: 412, y: 45 } });
    const grabQR = async (tag) => {
      const dlg = page.locator('text=扫码验证').first();
      const box = page.locator('img').filter({ has: page.locator('xpath=.') }).last();
      const q = page.locator('[class*="qrcode"] img, [class*="qr"] img, [class*="qrcode"] canvas, [class*="qr"] canvas').first();
      const out = `qr_live.png`;
      const tip = page.getByText(/二维码.*失效/).first();
      const tb = (await tip.count()) ? await tip.boundingBox() : null;
      const clip = tb ? { x: tb.x + tb.width / 2 - 105, y: tb.y - 225, width: 210, height: 210 } : { x: 535, y: 391, width: 210, height: 210 };
      await page.screenshot({ path: out, clip });
      await page.screenshot({ path: 'qr_full.png' });
      fsx.writeFileSync('qr_status.txt', tag + ' ' + Date.now());
      log(tag);
    };
    await clickPublish();
    const t0 = Date.now();
    let verified = false, published = false;
    await page.waitForTimeout(3000);
    if (await page.getByText('扫码验证', { exact: true }).count()) {
      await grabQR('QR_READY');
      while (Date.now() - t0 < 240000) {
        await page.waitForTimeout(2000);
        const txt = await page.evaluate(() => document.body.innerText);
        if (!txt.includes('扫码验证')) { verified = true; break; }
        if (/失效|过期|刷新/.test(txt.split('扫码验证')[1] || '')) {
          const r = page.getByText(/刷新|点击刷新|重新获取/).first();
          if (await r.count()) await r.click().catch(() => {}); else { await page.locator('[class*="qr"]').first().click().catch(() => {}); }
          await page.waitForTimeout(2000);
          await grabQR('QR_REFRESHED');
        }
      }
      log(verified ? '验证弹窗已关闭' : '等待验证超时');
      fsx.writeFileSync('qr_status.txt', (verified ? 'VERIFIED ' : 'TIMEOUT ') + Date.now());
      if (!verified) throw new Error('未完成扫码验证');
      await page.waitForTimeout(4000);
      if (/publish\/publish/.test(page.url()) && await page.locator('xhs-publish-btn').count()) {
        log('验证后再次点击定时发布');
        await page.screenshot({ path: `pubshot_${id}_beforeRetry.png` });
        await clickPublish();
      }
    }
    await page.waitForTimeout(6000);
    const after = await page.evaluate(() => location.href + ' | ' + document.body.innerText.slice(0, 300).replace(/\n/g, ' '));
    log('发布后', after);
    await page.screenshot({ path: `pubshot_${id}_done.png` });
    if (await page.getByText('扫码验证', { exact: true }).count()) throw new Error('再次要求扫码验证');
  } catch (e) {
    await page.screenshot({ path: `pubshot_${id}_err.png` }).catch(() => {});
    throw e;
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(`[${id}] ERR`, e.message); process.exit(1); });
