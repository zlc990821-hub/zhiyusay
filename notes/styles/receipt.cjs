// 画风：购物小票。适合「钱」相关、清单类内容。
const { F, rng, doc, brand } = require('../kit.cjs');

function paperPath(W, H, t = 26, d = 12) {
  let p = `M0 ${d}`;
  for (let x = 0; x < W; x += t) p += ` L${x + t / 2} 0 L${Math.min(x + t, W)} ${d}`;
  p += ` L${W} ${H - d}`;
  for (let x = W; x > 0; x -= t) p += ` L${x - t / 2} ${H} L${Math.max(x - t, 0)} ${H - d}`;
  return p + ' Z';
}
function barcode(seed, w = 420, h = 70) {
  const r = rng(seed); let x = 0, s = '';
  while (x < w) { const bw = 2 + Math.floor(r() * 6); if (r() > 0.35) s += `<rect x="${x}" y="0" width="${bw}" height="${h}" fill="#2A2420"/>`; x += bw + 2 + Math.floor(r() * 3); }
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${s}</svg>`;
}

const CSS = (o) => `
body{background:radial-gradient(circle at 25% 15%,${o.bg1 || '#F4C15F'} 0%,${o.bg2 || '#DE962B'} 70%,${o.bg3 || '#C97F1C'} 100%)}
.dots{position:absolute;inset:0;background-image:radial-gradient(rgba(255,255,255,.18) 2px,transparent 2.5px);background-size:36px 36px}
.rc{position:absolute;left:${o.left || 150}px;top:${o.top || 100}px;width:${o.w || 780}px;height:${o.h || 1200}px;transform:rotate(${o.rot ?? -1.6}deg);filter:drop-shadow(0 26px 30px rgba(110,60,0,.32))}
.rc svg.paper{position:absolute;left:0;top:0}
.in{position:absolute;left:58px;right:58px;top:52px;bottom:40px;color:#2A2420;font-family:${F.mono}}
.c{text-align:center}.sm{font-size:24px;letter-spacing:4px;color:#6B6058}
.hr{border-top:3px dashed #8F8478;margin:22px 0}
.row{display:flex;align-items:baseline;font-size:31px;line-height:1.25;margin:16px 0}
.row b{font-family:${F.sans};font-weight:900}
.row .ld{flex:1;margin:0 12px;border-bottom:3px dotted #A39789;transform:translateY(-8px)}
.row em{font-style:normal;font-family:${F.sans};font-weight:500}
.bar{display:flex;justify-content:center;margin-top:18px}
`;

function shell(o, inner) {
  const W = o.w || 780, H = o.h || 1200;
  return `<div class="dots"></div>
  <div class="rc"><svg class="paper" width="${W}" height="${H}"><path d="${paperPath(W, H)}" fill="#FFFDF7"/></svg><div class="in">${inner}</div></div>`;
}

function cover(o) {
  const inner = `
  <p class="c sm">知予说 · 紫微斗数</p>
  <p class="c" style="margin-top:8px;font-size:30px;letter-spacing:10px;font-weight:700">${o.head}</p>
  <div class="hr"></div>
  <div style="display:flex;justify-content:space-between" class="sm"><span>${o.metaL}</span><span>${o.metaR}</span></div>
  <div class="hr"></div>
  <h1 class="c" style="font-family:${F.qk};font-weight:400;font-size:${o.size || 176}px;line-height:1.05;letter-spacing:6px;margin-top:14px">${o.title}</h1>
  <p class="c" style="font-family:${F.sans};font-weight:900;font-size:${o.subSize || 70}px;margin-top:10px;letter-spacing:2px">${o.sub}</p>
  <div class="hr" style="margin-top:34px"></div>
  ${o.rows.map(([k, v]) => `<div class="row"><b>${k}</b><span class="ld"></span><em>${v}</em></div>`).join('')}
  <div class="hr"></div>
  <div class="row" style="font-size:38px"><b>${o.totalK}</b><span class="ld"></span><b>${o.totalV}</b></div>
  <div class="bar">${barcode(o.seed || 7)}</div>
  <p class="c sm" style="margin-top:12px;font-size:21px">仅作传统文化与性格倾向参考</p>`;
  const sticker = o.sticker ? `<div class="abs" style="right:52px;bottom:120px;width:190px;height:190px;border-radius:50%;background:#C8372D;color:#FFF4E2;transform:rotate(12deg);
    display:flex;flex-direction:column;align-items:center;justify-content:center;box-shadow:0 10px 24px rgba(120,30,10,.35);border:5px dashed rgba(255,244,226,.6);font-family:${F.sans};font-weight:900">
    <span style="font-size:62px;line-height:1">${o.sticker[0]}</span><span style="font-size:28px;margin-top:6px;letter-spacing:2px">${o.sticker[1]}</span></div>` : '';
  return doc(CSS(o), shell(o, inner) + sticker);
}

function list(o) {
  const inner = `
  <p class="c sm">知予说 · 紫微斗数</p>
  <p class="c" style="margin-top:10px;font-family:${F.sans};font-weight:900;font-size:52px;letter-spacing:4px">${o.title}</p>
  <p class="c sm" style="margin-top:8px">${o.desc}</p>
  <div class="hr"></div>
  ${o.items.map(([k, v]) => `<div class="row" style="margin:13px 0"><b style="font-size:34px">${k}</b><span class="ld"></span><em style="font-size:30px">${v}</em></div>`).join('')}
  <div class="hr"></div>
  ${o.notes.map(n => `<p style="font-family:${F.sans};font-size:26px;line-height:1.55;color:#4A4038">${n}</p>`).join('')}
  <div class="bar" style="margin-top:14px">${barcode((o.seed || 7) + 3, 360, 56)}</div>
  <p class="c sm" style="margin-top:8px;font-size:21px">@知予说 · 笔记里挂了排盘小工具</p>`;
  return doc(CSS(o), shell({ top: 52, h: 1336, ...o, rot: o.rot ?? 1.1 }, inner));
}

module.exports = { cover, list };
