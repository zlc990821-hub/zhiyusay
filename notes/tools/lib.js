const { chromium } = require('playwright');
const DIR = '/tmp/claude-0/s/974464540969/scratchpad/xhs';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
// 每次运行自己启动持久化浏览器（登录态保存在 profile 目录），用完即关
exports.connect = async () => {
  const ctx = await chromium.launchPersistentContext(DIR + '/profile', {
    headless: true, viewport: { width: 1280, height: 860 }, locale: 'zh-CN', timezoneId: 'Asia/Shanghai',
    deviceScaleFactor: 1, userAgent: UA, args: ['--user-agent=' + UA, '--lang=zh-CN'],
  });
  const page = ctx.pages()[0] || await ctx.newPage();
  page.on('dialog', d => d.accept().catch(() => {}));
  return { browser: { close: () => ctx.close() }, ctx, page };
};
