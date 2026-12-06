// 画风：深色星图。适合「星曜」类速查、干货。金色 + 米白，夜空点星。
const { F, rng, doc, brand, svg } = require('../kit.cjs');

const GOLD = '#E8CD92', CREAM = '#F3EAD8';
function sky(seed = 1, n = 240) {
  const r = rng(seed); let s = '';
  for (let i = 0; i < n; i++) {
    const x = r() * 1080, y = r() * 1440, rad = r() < 0.08 ? 2.6 : r() < 0.4 ? 1.6 : 1, o = 0.25 + r() * 0.6;
    s += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${rad}" fill="#FFF6DF" opacity="${o.toFixed(2)}"/>`;
  }
  return svg(s, { z: 0 });
}
const CSS = `
body{background:radial-gradient(ellipse at 50% 40%,#22325E 0%,#121C3B 55%,#0A1027 100%);color:${CREAM}}
.gold{color:${GOLD}}
`;
const tag = (t) => `<span style="display:inline-block;padding:8px 26px;border:1.5px solid rgba(232,205,146,.6);border-radius:40px;font-size:26px;letter-spacing:5px;color:${GOLD}">${t}</span>`;

// 封面：中央大标题 + 外圈 14 颗星名
function cover(o) {
  const cx = 540, cy = 760, R = 395; let ring = '', names = '';
  ring += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="rgba(232,205,146,.35)" stroke-width="1.5"/>
           <circle cx="${cx}" cy="${cy}" r="${R - 70}" fill="none" stroke="rgba(232,205,146,.18)" stroke-width="1" stroke-dasharray="4 8"/>
           <circle cx="${cx}" cy="${cy}" r="${R + 46}" fill="none" stroke="rgba(232,205,146,.12)" stroke-width="1"/>`;
  const pts = o.stars.map((s, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / o.stars.length; return [cx + Math.cos(a) * R, cy + Math.sin(a) * R, a, s]; });
  // 连线：像星座一样连几段
  (o.links || [[0, 2], [2, 3], [6, 8], [8, 9], [11, 13]]).forEach(([a, b]) => { ring += `<line x1="${pts[a][0]}" y1="${pts[a][1]}" x2="${pts[b][0]}" y2="${pts[b][1]}" stroke="rgba(232,205,146,.22)" stroke-width="1.2"/>`; });
  pts.forEach(([x, y, a, s]) => {
    ring += `<circle cx="${x}" cy="${y}" r="13" fill="rgba(232,205,146,.18)"/><circle cx="${x}" cy="${y}" r="5.5" fill="${GOLD}"/>`;
    const lx = cx + Math.cos(a) * (R + 62), ly = cy + Math.sin(a) * (R + 62);
    names += `<span class="abs" style="left:${lx - 60}px;top:${ly - 22}px;width:120px;text-align:center;font-family:${F.xw};font-size:34px;color:${CREAM};opacity:.92">${s}</span>`;
  });
  const body = `${sky(o.seed || 3)}${svg(ring, { z: 1 })}${names}
  ${brand({ x: 66, y: 60, seal: '#C9A45C', ink: '#16213F', color: GOLD, size: 46, fs: 24 })}
  <div class="abs" style="right:66px;top:64px">${tag(o.kicker)}</div>
  <div class="abs fit" style="left:0;right:0;top:${cy - 190}px;text-align:center;z-index:2">
    <h1 style="font-family:${F.serif};font-weight:900;font-size:${o.size || 128}px;letter-spacing:10px;color:${GOLD};text-shadow:0 0 40px rgba(232,205,146,.35)">${o.title}</h1>
    <p style="margin-top:6px;font-family:${F.xw};font-size:70px;letter-spacing:12px">${o.sub}</p>
    <p style="margin-top:34px;font-size:28px;letter-spacing:4px;opacity:.75">${o.hint}</p>
  </div>
  <p class="abs" style="left:0;right:0;bottom:46px;text-align:center;font-size:22px;letter-spacing:4px;color:rgba(243,234,216,.55)">仅作传统文化与性格倾向参考</p>`;
  return doc(CSS, body);
}

// 内页：两栏星名列表
function list(o) {
  const items = o.items.map(([k, v]) => `<div style="display:flex;align-items:center;padding:33px 6px;border-bottom:1px solid rgba(232,205,146,.18)">
    <span style="flex:none;width:28px;font-size:24px;color:${GOLD}">✦</span>
    <b style="flex:none;width:112px;font-family:${F.xw};font-weight:400;font-size:46px;color:${GOLD}">${k}</b>
    <span style="font-size:30px;line-height:1.35">${v}</span></div>`).join('');
  const body = `${sky((o.seed || 3) + 7, 160)}
  ${brand({ x: 66, y: 60, seal: '#C9A45C', ink: '#16213F', color: GOLD, size: 46, fs: 24 })}
  <div class="abs fit" style="left:72px;right:72px;top:150px;bottom:110px;z-index:2">
    <h2 style="font-family:${F.serif};font-weight:900;font-size:64px;letter-spacing:6px;color:${GOLD}">${o.title}</h2>
    <p style="margin-top:14px;font-size:28px;opacity:.75;letter-spacing:2px">${o.desc}</p>
    <div style="display:grid;grid-template-columns:1fr 1fr;column-gap:44px;margin-top:40px">${items}</div>
    <p style="margin-top:44px;font-size:28px;line-height:1.65;opacity:.75">${o.note}</p>
  </div>
  <p class="abs" style="left:0;right:0;bottom:46px;text-align:center;font-size:22px;letter-spacing:4px;color:rgba(243,234,216,.5)">@知予说 · 笔记里挂了排盘小工具</p>`;
  return doc(CSS, body);
}

module.exports = { cover, list };
