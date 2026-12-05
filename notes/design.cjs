// 「知予说」笔记视觉系统：宣纸 × 暖色远山 × 矿物色印章。各批次 render 脚本共用。
const path = require('path');
const PAPER = 'file://' + path.join(__dirname, '..', 'public', 'static', 'paper.png');
const C = { lu: '#3B7558', quan: '#A8382B', ke: '#2D5B83', ji: '#3F3550' };
// 栏目主色：同一栏目统一，主页看起来成系列
const COL = {
  money: { accent: '#9A6A2A', soft: 'rgba(154,106,42,.12)' }, // 赭金：钱与事业
  love: { accent: '#A0434F', soft: 'rgba(160,67,79,.10)' }, // 胭脂：关系
  dry: { accent: '#2D5B83', soft: 'rgba(45,91,131,.10)' }, // 黛蓝：干货速查
  year: { accent: '#A8382B', soft: 'rgba(168,56,43,.10)' }, // 朱砂：年度
  classic: { accent: '#4A3A28', soft: 'rgba(74,58,40,.08)' }, // 墨：原典
  self: { accent: '#3B7558', soft: 'rgba(59,117,88,.10)' }, // 石绿：自我
};

function rng(seed) { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
function ridge(W, H, base, amp, waves, seed) {
  const r = rng(seed); const ph = waves.map(() => r() * 6.28);
  const pts = [];
  for (let x = -10; x <= W + 10; x += 6) {
    let y = base; waves.forEach((w, i) => { y -= w[1] * amp * Math.sin(x / w[0] + ph[i]); });
    pts.push(`${x} ${y.toFixed(1)}`);
  }
  return `M-10 ${H} L` + pts.join(' L') + ` L${W + 10} ${H} Z`;
}
function mountains(top, seed = 0, sun = true) {
  const W = 1080, H = 1440;
  return `<svg class="mt" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
  <defs>
    <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E2B57A" stop-opacity=".75"/><stop offset="1" stop-color="#F3E4CB" stop-opacity="0"/></linearGradient>
    <linearGradient id="g2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#CF9152" stop-opacity=".7"/><stop offset="1" stop-color="#F1E2C6" stop-opacity="0"/></linearGradient>
    <linearGradient id="g3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#857055" stop-opacity=".6"/><stop offset="1" stop-color="#F1E2C6" stop-opacity="0"/></linearGradient>
    <radialGradient id="sun" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#E7A869" stop-opacity=".55"/><stop offset="1" stop-color="#E7A869" stop-opacity="0"/></radialGradient>
  </defs>
  ${sun ? `<circle cx="880" cy="200" r="190" fill="url(#sun)"/><circle cx="880" cy="200" r="70" fill="#D9824E" fill-opacity=".3"/>` : ''}
  <path d="${ridge(W, H, top, 90, [[120, .55], [47, .3], [17, .15]], 11 + seed)}" fill="url(#g1)"/>
  <path d="${ridge(W, H, top + 120, 110, [[160, .6], [61, .28], [23, .12]], 5 + seed)}" fill="url(#g2)"/>
  <path d="${ridge(W, H, top + 300, 120, [[210, .6], [80, .3], [29, .1]], 23 + seed)}" fill="url(#g3)"/>
  </svg>`;
}

const BASE_CSS = `
*{margin:0;padding:0;box-sizing:border-box}
body{width:1080px;height:1440px;overflow:hidden;font-family:"Noto Sans CJK SC",sans-serif;color:#4A3A28;
 background:linear-gradient(180deg,#F8F0E1 0%,#F2E4CA 100%)}
.paper{position:absolute;left:0;top:0;width:1080px;height:1440px;background:url(${PAPER});background-size:420px 420px;opacity:.9}
.mt{position:absolute;left:0;top:0}
.serif{font-family:"Noto Serif CJK SC",serif}
.brand{position:absolute;left:72px;top:64px;display:flex;align-items:center;font-size:28px;letter-spacing:6px;color:#8C7458}
.seal{display:inline-block;position:relative;width:58px;height:58px;margin-right:18px;padding-top:5px;background:#A8382B;color:#FBEFE0;border-radius:5px;
 text-align:center;font-family:"Noto Serif CJK SC",serif;font-weight:900;font-size:21px;line-height:23px;transform:rotate(-4deg)}
.seal:after{content:"";position:absolute;left:5px;top:5px;right:5px;bottom:5px;border:2px solid rgba(251,239,224,.55);border-radius:3px}
.pill{display:inline-block;padding:10px 30px;border:2px solid #C9A15B;border-radius:40px;font-size:30px;letter-spacing:3px;color:#6B4E2E;background:rgba(253,248,238,.7)}
.mk{display:inline-block;width:64px;height:64px;line-height:64px;border-radius:50%;text-align:center;color:#FBF2E4;
 font-family:"Noto Serif CJK SC",serif;font-weight:900;font-size:36px;box-shadow:0 0 0 4px #FBF5EA,0 0 0 6px rgba(168,128,63,.4)}
.foot{position:absolute;left:0;right:0;bottom:56px;text-align:center;font-size:26px;letter-spacing:4px;color:#9C8468}
`;
const BRAND = `<div class="brand"><span class="seal">知<br>予</span>知予说 · 紫微斗数</div>`;

function cover(n) {
  const col = COL[n.col] || COL.money;
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>${BASE_CSS}
.card{position:absolute;left:150px;right:150px;top:250px;bottom:250px;padding:76px 50px 0;text-align:center;
 background:rgba(253,248,238,.84);border:2px solid rgba(201,161,91,.75);box-shadow:0 30px 80px rgba(120,80,30,.12)}
.card:before{content:"";position:absolute;left:12px;top:12px;right:12px;bottom:12px;border:1px solid rgba(201,161,91,.55)}
.card:after{content:"";position:absolute;left:50%;top:0;width:120px;margin-left:-60px;height:8px;background:${col.accent}}
.pill.tag{color:${col.accent};border-color:${col.accent}}
h1{margin-top:${n.titleTop || 140}px;font-family:"Noto Serif CJK SC",serif;font-weight:900;font-size:${n.size || 100}px;line-height:1.32;letter-spacing:6px;color:#4A3A28;white-space:nowrap}
h1 em{font-style:normal;color:${col.accent}}
.sub{margin-top:56px;font-size:34px;letter-spacing:2px;color:#6B5540}
.dots{margin-top:56px}.dots .mk{margin:0 14px}
.bottom{position:absolute;left:0;right:0;bottom:70px}
</style></head><body><div class="paper"></div>${mountains(760, n.seed || 0)}
${BRAND}
<div class="card">
 <span class="pill tag serif">${n.tag}</span>
 <h1>${n.title.replace(/\n/g, '<br>')}</h1>
 <p class="sub">${n.sub}</p>
 ${n.dots ? `<div class="dots">${(n.dots === true ? [['禄', C.lu], ['权', C.quan], ['科', C.ke], ['忌', C.ji]] : n.dots).map(([t, c]) => `<span class="mk" style="background:${c}">${t}</span>`).join('')}</div>` : ''}
 <div class="bottom"><span class="pill">${n.pill}</span></div>
</div>
<p class="foot">仅作传统文化与性格倾向参考</p>
</body></html>`;
}

function page(p, inner, extraCss = '') {
  const col = COL[p.col] || COL.money;
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>${BASE_CSS}
.head{position:absolute;left:72px;right:72px;top:150px}
.head .pill{font-size:26px;padding:8px 24px;color:${col.accent};border-color:${col.accent}}
.head h2{margin-top:22px;font-family:"Noto Serif CJK SC",serif;font-weight:900;font-size:64px;letter-spacing:4px}
.head p{margin-top:12px;font-size:28px;color:#7A6550;letter-spacing:1px}
.box{position:absolute;left:72px;right:72px;top:${p.top || 400}px;padding:${p.pad || '26px 36px'};background:rgba(253,248,238,.88);
 border:2px solid rgba(201,161,91,.6);border-radius:28px;box-shadow:0 24px 60px rgba(120,80,30,.1)}
.tip{position:absolute;left:72px;right:72px;bottom:120px;font-size:27px;line-height:1.7;color:#7A6550;text-align:center}
.acc{color:${col.accent}}
${extraCss}
</style></head><body><div class="paper"></div>${mountains(p.mt || 1250, p.seed || 0)}
${BRAND}
<div class="head"><span class="pill serif">${p.tag}</span><h2>${p.title}</h2>${p.desc ? `<p>${p.desc}</p>` : ''}</div>
<div class="box">${inner}</div>
${p.tip ? `<p class="tip">${p.tip}</p>` : ''}
<p class="foot">@知予说 · 点笔记里的小工具一键排盘</p>
</body></html>`;
}

// 十四主星两栏卡片
function grid14(p, items) {
  const col = COL[p.col] || COL.money;
  const css = `.g{display:grid;grid-template-columns:1fr 1fr;column-gap:22px;row-gap:14px}
.c{display:flex;align-items:center;padding:21px 20px;border-radius:18px;background:${col.soft}}
.c b{flex:none;width:100px;font-family:"Noto Serif CJK SC",serif;font-weight:900;font-size:38px;color:${col.accent};letter-spacing:2px}
.c span{font-size:29px;line-height:1.35;color:#4A3A28}`;
  const inner = `<div class="g">${items.map(([k, v]) => `<div class="c"><b>${k}</b><span>${v}</span></div>`).join('')}</div>`;
  return page(p, inner, css);
}

module.exports = { C, COL, mountains, BASE_CSS, BRAND, cover, page, grid14 };
