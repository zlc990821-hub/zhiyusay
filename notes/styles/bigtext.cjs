// 画风：大字报 + 荧光笔 + 红笔圈。小红书最常见的「文字封面」，像随手做的，点击率高。
// 内页：杂志目录式编号清单。
const { F, doc, brand, roughEllipse, roughLine, svg } = require('../kit.cjs');

const RED = '#E0402A';
const CSS = (o) => `
body{background:${o.bg || '#FAF8F3'};color:#1D1B19}
.mk{background:linear-gradient(transparent 50%,${o.marker || '#FFE14D'} 50%,${o.marker || '#FFE14D'} 90%,transparent 90%);padding:0 8px}
`;

function cover(o) {
  const body = `
  <p class="abs" style="left:84px;top:84px;font-size:28px;font-weight:700;letter-spacing:4px;color:#6E6760">知予说｜紫微斗数</p>
  <div class="abs fit" style="left:84px;right:40px;top:${o.top || 230}px">
    ${o.lines.map(l => `<p style="font-weight:900;font-size:${o.size || 190}px;line-height:1.16;letter-spacing:2px">${l}</p>`).join('')}
    <p style="margin-top:46px;font-weight:700;font-size:${o.subSize || 64}px;letter-spacing:2px">${o.sub}</p>
  </div>
  ${o.note ? `<div class="abs" style="left:${o.noteX || 600}px;top:${o.noteY || 1150}px;text-align:center;font-family:${F.wk};font-weight:700;font-size:40px;line-height:1.4;color:${RED};transform:rotate(-6deg)">${o.note}</div>` : ''}
  ${o.arrow ? svg(roughLine(o.arrow, { color: RED, w: 6, seed: 22 }) + roughLine(o.arrowHead, { color: RED, w: 6, seed: 23 })) : ''}
  <p class="abs" style="left:84px;bottom:60px;font-size:22px;letter-spacing:3px;color:#9A938B">仅作传统文化与性格倾向参考</p>`;
  return doc(CSS(o), body);
}

function list(o) {
  const items = o.items.map(([k, v], i) => `<div style="display:flex;align-items:baseline;padding:13px 0;border-top:2px solid #1D1B19">
    <span style="flex:none;width:76px;font-family:${F.mono};font-weight:700;font-size:34px;color:${RED}">${String(i + 1).padStart(2, '0')}</span>
    <div><b style="font-size:40px;font-weight:900">${k}</b><p style="margin-top:4px;font-size:28px;line-height:1.4;color:#4B4743">${v}</p></div></div>`).join('');
  const body = `
  <div class="abs fit" style="left:76px;right:76px;top:70px;bottom:96px">
    <div style="display:flex;justify-content:space-between;align-items:flex-end;padding-bottom:16px;border-bottom:8px solid #1D1B19">
      <h2 style="font-weight:900;font-size:68px;letter-spacing:2px">${o.title}</h2>
      <span style="font-family:${F.mono};font-size:24px;letter-spacing:3px;color:#6E6760">${o.no || ''}</span></div>
    <p style="margin-top:20px;font-size:30px;font-weight:700"><span class="mk">${o.desc}</span></p>
    <div style="display:grid;grid-template-columns:1fr 1fr;column-gap:48px;margin-top:20px">${items}</div>
    <p style="margin-top:6px;padding-top:18px;border-top:2px solid #1D1B19;font-size:26px;line-height:1.55;color:#4B4743">${o.note}</p>
  </div>
  <p class="abs" style="left:76px;bottom:44px;font-size:22px;letter-spacing:3px;color:#9A938B">@知予说 · 笔记里挂了排盘小工具</p>`;
  return doc(CSS(o), body);
}

// 用红笔圈住一个词（自动跟随文字位置）
function circled(word, w, h, seed = 21) {
  return `<span style="position:relative;display:inline-block;margin:0 22px">${word}<svg class="abs" style="left:-26px;top:-16px;overflow:visible" width="${w + 52}" height="${h + 32}">${roughEllipse((w + 52) / 2, (h + 32) / 2, (w + 40) / 2, (h + 16) / 2, { color: RED, w: 7, seed })}</svg></span>`;
}
module.exports = { cover, list, circled, RED };
