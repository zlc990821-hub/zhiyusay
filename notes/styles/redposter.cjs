// 画风：朱红新年海报（毛笔大字 + 金色双线框）。适合年度、节点类内容。
const { F, C, PAPER, doc, brand } = require('../kit.cjs');

const RED = '#B3261E', GOLD = '#F1D28F', CREAM = '#FBEBD0';
const frame = (inset, color) => `<div class="abs" style="inset:${inset}px;border:3px solid ${color}"></div><div class="abs" style="inset:${inset + 12}px;border:1.2px solid ${color}"></div>
  ${[[0, 0], [1, 0], [0, 1], [1, 1]].map(([r, b]) => `<div class="abs" style="${r ? 'right' : 'left'}:${inset - 10}px;${b ? 'bottom' : 'top'}:${inset - 10}px;width:34px;height:34px;border:3px solid ${color};background:${r ^ b ? 'transparent' : color}"></div>`).join('')}`;

function cover(o) {
  const css = `body{background:radial-gradient(ellipse at 50% 30%,#C8352B 0%,${RED} 55%,#8E1B15 100%);color:${CREAM}}
  .tex{position:absolute;inset:0;background:url(${PAPER});background-size:420px;mix-blend-mode:multiply;opacity:.35}`;
  const seals = o.mutagens.map(([m, s, c]) => `<div style="text-align:center">
    <div style="width:128px;height:128px;border-radius:50%;background:${CREAM};color:${c};font-family:${F.serif};font-weight:900;font-size:66px;line-height:128px;box-shadow:0 0 0 5px rgba(241,210,143,.5)">${m}</div>
    <p style="margin-top:18px;font-family:${F.serif};font-weight:700;font-size:34px;color:${GOLD};letter-spacing:4px">${s}</p></div>`).join('');
  const body = `<div class="tex"></div>${frame(48, 'rgba(241,210,143,.75)')}
  ${brand({ x: 96, y: 96, seal: CREAM, ink: RED, color: GOLD, size: 46, fs: 24 })}
  <p class="abs" style="right:100px;top:104px;font-size:26px;letter-spacing:6px;color:${GOLD}">${o.kicker}</p>
  <div class="abs fit" style="left:0;right:0;top:210px;text-align:center">
    <p style="font-family:${F.serif};font-weight:900;font-size:120px;letter-spacing:26px;color:${GOLD}">${o.year}</p>
    <p style="font-family:${F.msz};font-size:330px;line-height:1.05;color:${CREAM};text-shadow:0 8px 30px rgba(80,0,0,.35)">${o.big}</p>
    <p style="margin-top:6px;font-family:${F.serif};font-weight:900;font-size:62px;letter-spacing:8px;color:${CREAM}">${o.title}</p>
    <div style="display:flex;justify-content:center;gap:54px;margin-top:64px">${seals}</div>
  </div>
  <p class="abs" style="left:0;right:0;bottom:150px;text-align:center;font-size:30px;letter-spacing:6px;color:${GOLD}">${o.foot}</p>
  <p class="abs" style="left:0;right:0;bottom:84px;text-align:center;font-size:21px;letter-spacing:4px;color:rgba(241,210,143,.7)">仅作传统文化与性格倾向参考</p>`;
  return doc(css, body);
}

// 内页：米色底 + 红色题头
function page(o, inner, extraCss = '') {
  const css = `body{background:#F7ECDA;color:#3D2A20}
  .tex{position:absolute;inset:0;background:url(${PAPER});background-size:420px;opacity:.6}
  .band{position:absolute;left:0;right:0;top:0;height:300px;background:linear-gradient(180deg,#C0302A,${RED})}
  ${extraCss}`;
  const body = `<div class="tex"></div><div class="band"></div>
  ${brand({ x: 72, y: 60, seal: CREAM, ink: RED, color: GOLD, size: 44, fs: 24 })}
  <div class="abs" style="left:72px;right:72px;top:118px;display:flex;align-items:flex-end;justify-content:space-between">
    <h2 style="font-family:${F.msz};font-weight:400;font-size:120px;line-height:1.1;color:${CREAM}">${o.title}</h2>
    <p style="margin-bottom:22px;font-size:28px;letter-spacing:3px;color:${GOLD};text-align:right;line-height:1.5">${o.desc}</p></div>
  <div class="abs fit" style="left:72px;right:72px;top:340px;bottom:110px">${inner}</div>
  <p class="abs" style="left:0;right:0;bottom:48px;text-align:center;font-size:22px;letter-spacing:4px;color:#9C7D62">@知予说 · 笔记里挂了排盘小工具</p>`;
  return doc(css, body);
}

module.exports = { cover, page, RED, GOLD, CREAM };
