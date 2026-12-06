// 画风：古籍竖排（界行、题签、朱色圈点、朱印）。适合原典栏目。
const { F, PAPER, doc, brand } = require('../kit.cjs');

const INK = '#2E2218', ZHU = '#B8372B';
const CSS = `body{background:#E8DABB;color:${INK}}
.tex{position:absolute;inset:0;background:url(${PAPER});background-size:420px;mix-blend-mode:multiply;opacity:.55}
.age{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 45%,transparent 55%,rgba(120,80,30,.22) 100%)}
.frame{position:absolute;left:64px;right:64px;top:64px;bottom:64px;border:7px solid ${INK}}
.frame:after{content:"";position:absolute;inset:9px;border:2px solid ${INK}}
.v{writing-mode:vertical-rl;text-orientation:upright}
.qd{position:relative;display:inline-block}.qd:after{content:"";position:absolute;right:4px;top:50%;width:20px;height:20px;margin-top:-10px;border:3.5px solid ${ZHU};border-radius:50%}
`;

// 竖排栏：cols = [{t, size, dot}]，从右往左；带界行
function columns(cols, { right = 96, top = 96, h = 860, gap = 0, colW } = {}) {
  let x = right; let s = '';
  for (const c of cols) {
    const w = colW || c.size * 1.5;
    s += `<div class="abs v ${c.dot ? 'dot' : ''}" style="right:${x}px;top:${top}px;height:${h}px;width:${w}px;line-height:${w}px;font-family:${F.tc};font-weight:${c.weight || 900};font-size:${c.size}px;letter-spacing:${c.ls ?? 6}px;color:${c.color || INK};padding-top:${c.pt || 30}px">${c.t}</div>
          <div class="abs" style="right:${x + w}px;top:${top}px;height:${h}px;border-left:1.5px solid rgba(46,34,24,.55)"></div>`;
    x += w + gap;
  }
  return s;
}
function zhuSeal(x, y, text = '知予', size = 120) {
  return `<div class="abs" style="left:${x}px;top:${y}px;width:${size}px;height:${size}px;border:5px solid ${ZHU};color:${ZHU};border-radius:6px;transform:rotate(-3deg);
    font-family:${F.serif};font-weight:900;font-size:${size * 0.36}px;line-height:${size * 0.42}px;text-align:center;padding-top:${size * 0.08}px;opacity:.9">${text.split('').join('<br>')}</div>`;
}
function titleSlip(x, y, text, h = 420) {
  return `<div class="abs v" style="left:${x}px;top:${y}px;height:${h}px;width:78px;background:#F5EEDD;border:2px solid ${INK};box-shadow:3px 3px 0 rgba(46,34,24,.25);
    font-family:${F.tc};font-weight:700;font-size:34px;line-height:74px;letter-spacing:8px;padding-top:24px">${text}</div>`;
}

function doc2(body) { return doc(CSS, `<div class="tex"></div><div class="age"></div><div class="frame"></div>${body}`); }

module.exports = { doc2, columns, zhuSeal, titleSlip, INK, ZHU };
