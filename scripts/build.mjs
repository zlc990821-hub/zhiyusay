// 构建小红书小工具 zip：esbuild 打包为 ES2017 / Chrome 61 经典脚本，扫描容器禁用能力，再压缩成上传包。
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const dist = path.join(root, 'dist');
const release = path.join(root, 'release');

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });
fs.mkdirSync(release, { recursive: true });

const licenseBanner = [
  '/*! 知予说 · 紫微命盘小工具 v' + pkg.version,
  ' * 排盘算法：iztro (MIT, (c) 2023 All Contributors)、lunar-lite (MIT, (c) 2023 Sylar)、',
  ' * lunar-typescript (MIT, (c) 2020 6tail)、dayjs (MIT, (c) 2018-present iamkun)、i18next (MIT, (c) i18next)。',
  ' * MIT License: Permission is hereby granted, free of charge, to any person obtaining a copy of this software',
  ' * and associated documentation files, to deal in the Software without restriction, subject to including the',
  ' * above copyright notice and this permission notice in all copies or substantial portions of the Software.',
  ' * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND. */'
].join('\n');

const common = {
  bundle: true,
  format: 'iife',
  target: ['es2017', 'chrome61'],
  minify: true,
  legalComments: 'none',
  sourcemap: false,
  logLevel: 'warning',
};

await build({ ...common, entryPoints: [path.join(root, 'src/app.js')], outfile: path.join(dist, 'app.js') });
await build({ ...common, entryPoints: [path.join(root, 'src/engine.js')], outfile: path.join(dist, 'engine.js'), banner: { js: licenseBanner } });
for (const f of ['index.html', 'style.css']) fs.copyFileSync(path.join(root, 'public', f), path.join(dist, f));
fs.cpSync(path.join(root, 'public', 'static'), path.join(dist, 'static'), { recursive: true });

// ---- 字体子集覆盖检查：源码里出现的字必须都在 zyserif.woff2 里 ----
{
  const have = new Set(fs.readFileSync(path.join(root, 'scripts', 'font-chars.txt'), 'utf8'));
  const srcFiles = fs.readdirSync(path.join(root, 'src')).filter(f => f.endsWith('.js')).map(f => path.join(root, 'src', f));
  srcFiles.push(path.join(root, 'public', 'index.html'));
  const missing = new Set();
  for (const f of srcFiles) for (const ch of fs.readFileSync(f, 'utf8')) if (ch.codePointAt(0) >= 0x2000 && !have.has(ch)) missing.add(ch);
  if (missing.size) {
    console.error('字体子集缺字（请运行 python3 scripts/subset_font.py）：' + [...missing].join(''));
    process.exit(1);
  }
}

// ---- 合规扫描（对照在线文档 §2.6 / §4） ----
const problems = [];
const ALLOWED = new Set(['.html', '.css', '.js', '.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.woff', '.woff2', '.json', '.mp3', '.m4a', '.aac', '.wav', '.mp4']);
const files = fs.readdirSync(dist, { recursive: true }).map(String).filter(f => fs.statSync(path.join(dist, f)).isFile());
for (const f of files) {
  if (!ALLOWED.has(path.extname(f).toLowerCase())) problems.push(`不允许的文件类型: ${f}`);
}
const html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
if (/xmlns\s*=/.test(html)) problems.push('index.html 含 xmlns（内联 SVG 不需要）');
if (/<script(?![^>]*\bsrc=)[^>]*>/i.test(html)) problems.push('index.html 含内联 <script>');
if (/\son[a-z]+\s*=/i.test(html)) problems.push('index.html 含行内事件 on*=');
if (/type\s*=\s*["']module["']/i.test(html)) problems.push('index.html 含 module 脚本');
if (/<base\s|<iframe|<object|http-equiv\s*=\s*["']Content-Security-Policy/i.test(html)) problems.push('index.html 含 base/iframe/object/CSP meta');
if (/(src|href)\s*=\s*["'](https?:)?\/\//i.test(html)) problems.push('index.html 引用外部资源');
const css = fs.readFileSync(path.join(dist, 'style.css'), 'utf8');
if (/url\(\s*["']?(https?:)?\/\//i.test(css)) problems.push('style.css 引用外部资源');
const banned = [
  [/\beval\s*\(/, 'eval('], [/new\s+Function\s*\(/, 'new Function('], [/\bWebAssembly\b/, 'WebAssembly'],
  [/\bfetch\s*\(/, 'fetch('], [/\bXMLHttpRequest\b/, 'XMLHttpRequest'], [/\bWebSocket\b/, 'WebSocket'], [/\bEventSource\b/, 'EventSource'],
  [/\blocalStorage\b/, 'localStorage'], [/\bsessionStorage\b/, 'sessionStorage'], [/\bindexedDB\b/, 'indexedDB'],
  [/navigator\.geolocation/, 'navigator.geolocation'], [/navigator\.clipboard/, 'navigator.clipboard'],
  [/window\.open\s*\(/, 'window.open('], [/\bimport\s*\(/, 'dynamic import('], [/serviceWorker/, 'serviceWorker'],
];
for (const f of files.filter(f => f.endsWith('.js'))) {
  const code = fs.readFileSync(path.join(dist, f), 'utf8');
  for (const [re, name] of banned) if (re.test(code)) problems.push(`${f} 含禁用能力 ${name}`);
  if (/(^|[^.\w])(import|export)\s+[{*\w]/.test(code.replace(/\/\*[\s\S]*?\*\//g, ''))) problems.push(`${f} 含 import/export 语句`);
}
if (problems.length) {
  console.error('合规扫描未通过:\n - ' + problems.join('\n - '));
  process.exit(1);
}

// ---- 打包：压缩 dist 目录"内容"，index.html 位于 zip 根 ----
const zipName = `zhiyusay-ziwei-v${pkg.version}.zip`;
const zipPath = path.join(release, zipName);
fs.rmSync(zipPath, { force: true });
execFileSync('zip', ['-r', '-X', zipPath, '.', '-x', '*.DS_Store'], { cwd: dist, stdio: 'ignore' });

const sizes = files.map(f => `${f} ${(fs.statSync(path.join(dist, f)).size / 1024).toFixed(1)} KiB`);
console.log('合规扫描通过');
console.log(sizes.join('\n'));
console.log(`zip: ${zipPath} ${(fs.statSync(zipPath).size / 1024).toFixed(1)} KiB`);
