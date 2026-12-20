// Deterministic frame renderer: serves the film folder, drives window.renderAt(t) in headless Chromium,
// captures each frame and pipes it to ffmpeg.
//   node tools/render.mjs --snap 0.5,2,5 --outdir qa/r1          (stills)
//   node tools/render.mjs --fps 30 --start 0 --end 159.7 --out exports/part.mp4
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = Object.fromEntries(process.argv.slice(2).reduce((a, v, i, arr) => (v.startsWith('--') ? [...a, [v.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : true]] : a), []));
const fps = +(args.fps || 30);

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.ttf': 'font/ttf', '.json': 'application/json', '.css': 'text/css' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;

const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--font-render-hinting=none', '--disable-lcd-text'] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.error('[page]', m.text()); });
page.on('response', (r) => { if (r.status() >= 400) console.error('[404]', r.url()); });
page.on('pageerror', (e) => console.error('[pageerror]', e.message));
await page.goto(`http://127.0.0.1:${port}/index.html`);
await page.waitForFunction('window.__ready === true', null, { timeout: 120000 });
const cdp = await page.context().newCDPSession(page);
async function shot(format = 'jpeg') {
  const r = await cdp.send('Page.captureScreenshot', { format, quality: format === 'jpeg' ? 93 : undefined, optimizeForSpeed: true, captureBeyondViewport: false });
  return Buffer.from(r.data, 'base64');
}

if (args.snap) {
  const outdir = path.resolve(ROOT, args.outdir || 'qa/snap'); fs.mkdirSync(outdir, { recursive: true });
  for (const s of String(args.snap).split(',')) {
    const t = +s; await page.evaluate((tt) => window.renderAt(tt), t);
    fs.writeFileSync(path.join(outdir, `t${t.toFixed(2).padStart(7, '0')}.jpg`), await shot('jpeg'));
    process.stdout.write(`snap ${t}\n`);
  }
} else {
  const DUR = await page.evaluate(() => window.DUR);
  const start = +(args.start || 0), end = Math.min(+(args.end || DUR), DUR);
  const f0 = Math.round(start * fps), f1 = Math.round(end * fps);
  const out = path.resolve(ROOT, args.out || 'exports/_raw.mp4');
  const ff = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(fps), '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p', '-r', String(fps), out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const t0 = Date.now();
  for (let f = f0; f < f1; f++) {
    await page.evaluate((tt) => window.renderAt(tt), f / fps);
    const buf = await shot('jpeg');
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if ((f - f0) % 60 === 0) { const el = (Date.now() - t0) / 1000, done = f - f0 + 1; process.stdout.write(`frame ${f}/${f1} t=${(f / fps).toFixed(2)} ${(el / done).toFixed(3)}s/f eta ${((f1 - f) * el / done / 60).toFixed(1)}min\n`); }
  }
  ff.stdin.end(); await new Promise((r) => ff.on('close', r));
  process.stdout.write(`done ${out} in ${((Date.now() - t0) / 60000).toFixed(1)} min\n`);
}
await browser.close(); server.close();
