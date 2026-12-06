// 「知予说」配图工具箱：字体、品牌小印、手绘线条等。各批次 render 共用。
// 画风轮换原则见 docs/视觉规范.md：同一周内不重复画风，品牌只靠角落的小印识别。
const path = require('path');
const NM = path.join(__dirname, '..', 'node_modules');
const link = f => `<link rel="stylesheet" href="file://${path.join(NM, f)}">`;
const FONTS = [
  'lxgw-wenkai-webfont/lxgwwenkai-regular.css', 'lxgw-wenkai-webfont/lxgwwenkai-bold.css',
  '@fontsource/ma-shan-zheng/index.css', '@fontsource/zcool-xiaowei/index.css',
  '@fontsource/zcool-qingke-huangyou/index.css', '@fontsource/zhi-mang-xing/index.css',
].map(link).join('');
const PAPER = 'file://' + path.join(__dirname, '..', 'public', 'static', 'paper.png');
// 字体（均为 SIL OFL 开源可商用）
const F = {
  wk: "'LXGW WenKai',serif", msz: "'Ma Shan Zheng',serif", xw: "'ZCOOL XiaoWei',serif",
  qk: "'ZCOOL QingKe HuangYou',sans-serif", zmx: "'Zhi Mang Xing',serif",
  serif: "'Noto Serif CJK SC',serif", tc: "'Noto Serif CJK TC',serif",
  sans: "'Noto Sans CJK SC',sans-serif", mono: "'Noto Sans Mono CJK SC',monospace",
};
const C = { lu: '#3B7558', quan: '#A8382B', ke: '#2D5B83', ji: '#4A3B5E' };

function rng(seed) { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }

function doc(css, body) {
  return `<!DOCTYPE html><html><head><meta charset="UTF-8">${FONTS}<style>
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:1080px;height:1440px;overflow:hidden}
body{position:relative;font-family:${F.sans};-webkit-font-smoothing:antialiased}
.abs{position:absolute}
${css}</style></head><body>${body}</body></html>`;
}

// 品牌小印：方印 + 「知予说」，颜色随画风变
function brand({ x = 64, y = 60, seal = '#A8382B', ink = '#FBEFE0', color = '#8C7458', size = 50, font = F.sans, label = '知予说', rot = -4, ls = 5, fs = 26 } = {}) {
  return `<div class="abs" style="left:${x}px;top:${y}px;display:flex;align-items:center;gap:14px;color:${color};font-family:${font};font-size:${fs}px;letter-spacing:${ls}px">
  <span style="position:relative;display:inline-block;width:${size}px;height:${size}px;background:${seal};color:${ink};border-radius:4px;transform:rotate(${rot}deg);
   font-family:${F.serif};font-weight:900;font-size:${size * 0.36}px;line-height:${size * 0.4}px;text-align:center;padding-top:${size * 0.1}px">知<br>予
   <i style="position:absolute;left:4px;top:4px;right:4px;bottom:4px;border:1.5px solid ${ink};opacity:.5;border-radius:2px"></i></span>${label}</div>`;
}

// 手绘椭圆圈（荧光笔/红笔圈重点）
function roughEllipse(cx, cy, rx, ry, { color = '#E0402A', w = 6, seed = 1, turns = 1.12 } = {}) {
  const r = rng(seed); const pts = []; const n = 70;
  for (let i = 0; i <= n * turns; i++) {
    const a = (i / n) * Math.PI * 2 - 0.6; const j = 1 + (r() - 0.5) * 0.05 + i / (n * turns) * 0.06;
    pts.push(`${(cx + Math.cos(a) * rx * j).toFixed(1)},${(cy + Math.sin(a) * ry * j).toFixed(1)}`);
  }
  return `<polyline points="${pts.join(' ')}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
}
// 手绘线（有轻微抖动）
function roughLine(pts, { color = '#3A2E2A', w = 4, seed = 2, jitter = 2.2, dash = '' } = {}) {
  const r = rng(seed); const out = [];
  for (let k = 0; k < pts.length - 1; k++) {
    const [x1, y1] = pts[k], [x2, y2] = pts[k + 1]; const n = Math.max(2, Math.round(Math.hypot(x2 - x1, y2 - y1) / 18));
    for (let i = 0; i <= n; i++) { const t = i / n; out.push(`${(x1 + (x2 - x1) * t + (r() - 0.5) * jitter).toFixed(1)},${(y1 + (y2 - y1) * t + (r() - 0.5) * jitter).toFixed(1)}`); }
  }
  return `<polyline points="${out.join(' ')}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${dash ? `stroke-dasharray="${dash}"` : ''}/>`;
}
function svg(inner, { x = 0, y = 0, w = 1080, h = 1440, z = 1 } = {}) {
  return `<svg class="abs" style="left:${x}px;top:${y}px;z-index:${z}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${inner}</svg>`;
}

module.exports = { F, C, FONTS, PAPER, rng, doc, brand, roughEllipse, roughLine, svg };
