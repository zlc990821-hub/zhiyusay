// 画风：冷知识引用卡片。浅灰底 + 白卡片 + 大引号 + 一句话，借「冷知识」赛道的原生 UI 感。
// 系列编号放在卡片左上角（紫微冷知识 #01、#02 ……）。
const { F, doc, brand } = require('../kit.cjs');

const INK = '#1F2430';
const CSS = (o) => `
body{background:${o.bg || '#E9ECEF'};color:${INK}}
.card{position:absolute;left:64px;right:64px;top:${o.cardTop || 120}px;bottom:${o.cardBottom || 150}px;background:#FFFFFF;border-radius:40px;box-shadow:0 18px 50px rgba(30,40,60,.10)}
.pill{display:inline-block;padding:10px 26px;border-radius:999px;background:${o.accentSoft || '#E4ECF5'};color:${o.accent || '#2D5B83'};font-weight:700;font-size:30px;letter-spacing:3px}
.no{font-family:${F.mono};font-weight:700;color:${o.accent || '#2D5B83'}}
.chip{display:inline-block;text-align:center;border-radius:22px;background:#F3F5F8;border:2px solid #DCE2EA}
.mk{background:linear-gradient(transparent 58%,${o.marker || '#FFE27A'} 58%,${o.marker || '#FFE27A'} 92%,transparent 92%);padding:0 6px}
`;

function cover(o) {
  const A = o.accent || '#2D5B83';
  const chips = (o.chips || []).map(([k, v]) => `<div class="chip" style="width:${o.chipW || 262}px;height:150px;margin:0 22px 22px 0;padding-top:20px">
    <p style="font-family:${F.serif};font-weight:700;font-size:58px;line-height:1.1">${k}</p>
    <p style="margin-top:10px;font-size:26px;color:#7A8494;letter-spacing:2px">${v}</p></div>`).join('');
  const body = `<div class="card"></div>
  <div class="abs fit" style="left:130px;right:120px;top:${(o.cardTop || 120) + 70}px">
    <div style="display:flex;align-items:center;justify-content:space-between">
      <span class="pill">${o.series}</span><span class="no" style="font-size:44px">${o.no}</span></div>
    <p style="margin-top:40px;font-family:${F.serif};font-weight:700;font-size:250px;line-height:.8;height:120px;color:${A};opacity:.9">“</p>
    <h1 style="font-family:${F.serif};font-weight:700;font-size:${o.size || 112}px;line-height:1.22;letter-spacing:4px">${o.quote}</h1>
    <div style="margin-top:56px;display:flex;flex-wrap:wrap;margin-right:-22px">${chips}</div>
    <p style="margin-top:18px;font-size:40px;font-weight:700;letter-spacing:2px">${o.sub}</p>
  </div>
  ${brand({ x: 64, y: 1316, seal: A, color: '#6B7482', size: 46, fs: 26 })}
  <p class="abs" style="right:70px;top:1330px;font-size:22px;letter-spacing:3px;color:#8C95A3">仅作传统文化与性格倾向参考</p>`;
  return doc(CSS(o), body);
}

// 内页：同一张白卡片，内容自由
function page(o, inner, css = '') {
  const A = o.accent || '#2D5B83';
  const body = `<div class="card" style="top:70px;bottom:120px"></div>
  <div class="abs fit" style="left:120px;right:120px;top:130px;bottom:160px">
    <div style="display:flex;align-items:center;justify-content:space-between">
      <span class="pill">${o.series}</span><span class="no" style="font-size:36px">${o.no}</span></div>
    <h2 style="margin-top:30px;font-family:${F.serif};font-weight:700;font-size:72px;letter-spacing:3px">${o.title}</h2>
    ${o.desc ? `<p style="margin-top:14px;font-size:30px;color:#6B7482">${o.desc}</p>` : ''}
    ${inner}
  </div>
  ${brand({ x: 64, y: 1352, seal: A, color: '#6B7482', size: 40, fs: 24 })}
  <p class="abs" style="right:70px;top:1362px;font-size:22px;letter-spacing:3px;color:#8C95A3">@知予说 · 笔记里挂了排盘小工具</p>`;
  return doc(CSS(o) + css, body);
}

module.exports = { cover, page, INK };
