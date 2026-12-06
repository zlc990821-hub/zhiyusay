// 画风：深色数据图表。大数字 + 单色系横向条形图（一个色相，只给重点条换亮一档），数值直接标注。
// 适合统计、对比、比例类内容。
const { F, doc, brand } = require('../kit.cjs');

const BG = '#0F1528', TXT = '#E9EBF1', SUB = '#98A0B3', LINE = 'rgba(255,255,255,.08)';
const GOLD = ['#5C5036', '#A68B58', '#E3C384']; // 同一色相：暗 → 亮
const CSS = `body{background:${BG};color:${TXT}}
.grid{position:absolute;inset:0;background-image:linear-gradient(${LINE} 1px,transparent 1px),linear-gradient(90deg,${LINE} 1px,transparent 1px);background-size:60px 60px;background-position:30px 30px}
.mono{font-family:${F.mono}}`;

function cover(o) {
  const dots = Array.from({ length: 6 }, (_, i) => i === 5
    ? `<span style="display:inline-block;width:112px;height:112px;margin-right:${i < 5 ? 26 : 0}px;border-radius:50%;background:${GOLD[2]};color:${BG};text-align:center;line-height:112px;font-family:${F.serif};font-weight:700;font-size:52px">空</span>`
    : `<span style="display:inline-block;width:112px;height:112px;margin-right:26px;border-radius:50%;border:4px solid #3A4466"></span>`).join('');
  const mini = o.mini.map(([k, v, w, hi]) => `<div style="display:flex;align-items:center;margin-top:20px">
    <span style="flex:none;width:190px;font-size:32px;color:${SUB}">${k}</span>
    <span style="flex:none;width:${w}px;height:34px;border-radius:0 6px 6px 0;background:${hi ? GOLD[2] : GOLD[1]}"></span>
    <span class="mono" style="margin-left:18px;font-size:32px;font-weight:700">${v}</span></div>`).join('');
  const body = `<div class="grid"></div>
  <p class="abs mono" style="left:90px;top:92px;font-size:30px;letter-spacing:3px;color:${SUB}">${o.kicker}</p>
  ${brand({ x: 810, y: 76, seal: GOLD[2], ink: BG, color: SUB, size: 44, fs: 24 })}
  <div class="abs fit" style="left:84px;right:60px;top:190px">
    <p class="mono" style="font-weight:700;font-size:250px;line-height:1;letter-spacing:-6px;color:${GOLD[2]}">${o.big}</p>
    <h1 style="margin-top:40px;font-family:${F.serif};font-weight:700;font-size:112px;line-height:1.2;letter-spacing:4px">${o.title}</h1>
    <p style="margin-top:26px;font-size:46px;color:#C9CEDA;letter-spacing:2px">${o.sub}</p>
    <div style="margin-top:54px;white-space:nowrap">${dots}</div>
    <div style="margin-top:44px">${mini}</div>
  </div>
  <p class="abs" style="left:90px;top:1352px;font-size:22px;letter-spacing:2px;color:#6E7891">${o.foot}</p>`;
  return doc(CSS, body);
}

// 内页：横向条形图 + 一条 100% 堆叠条
function chart(o) {
  const max = o.max, W = o.barW || 600;
  const rows = o.groups.map(g => `<p style="margin:${g.first ? 0 : 14}px 0 4px 132px;font-size:23px;letter-spacing:2px;color:${SUB}">${g.caption}</p>` +
    g.rows.map(([k, v, label, hi]) => `<div style="display:flex;align-items:center;height:39px">
      <span style="flex:none;width:116px;margin-right:16px;text-align:right;font-size:29px;font-weight:700;color:${hi ? TXT : '#CDD2DD'}">${k}</span>
      <span style="flex:none;width:${Math.max(6, Math.round(v / max * W))}px;height:25px;border-radius:0 5px 5px 0;background:${hi ? GOLD[2] : GOLD[1]}"></span>
      <span class="mono" style="margin-left:14px;font-size:26px;font-weight:700;color:${hi ? TXT : '#CDD2DD'}">${label || v + '%'}</span></div>`).join('')).join('');
  const seg = o.stack.map(([k, v], i) => `<div style="flex:none;width:${v}%;height:100%;${i ? 'border-left:3px solid ' + BG + ';' : ''}background:${GOLD[i]};color:${i === 0 ? TXT : BG};display:flex;align-items:center;justify-content:center;white-space:nowrap;font-size:25px;font-weight:700">${k} ${v}%</div>`).join('');
  const body = `<div class="grid"></div>
  <div class="abs fit" style="left:84px;right:70px;top:80px;bottom:100px">
    <h2 style="font-family:${F.serif};font-weight:700;font-size:70px;letter-spacing:3px">${o.title}</h2>
    <p style="margin-top:10px;font-size:28px;color:${SUB}">${o.desc}</p>
    <div style="margin-top:28px">${rows}</div>
    <p style="margin-top:34px;font-family:${F.serif};font-weight:700;font-size:44px;letter-spacing:2px">${o.stackTitle}</p>
    <div style="margin-top:18px;display:flex;height:66px;border-radius:8px;overflow:hidden">${seg}</div>
    <p style="margin-top:14px;font-size:26px;color:${SUB}">${o.stackNote}</p>
  </div>
  ${brand({ x: 84, y: 1362, seal: GOLD[2], ink: BG, color: SUB, size: 38, fs: 22 })}
  <p class="abs" style="right:70px;top:1372px;font-size:21px;letter-spacing:2px;color:#6E7891">${o.foot}</p>`;
  return doc(CSS, body);
}

module.exports = { cover, chart, GOLD };
