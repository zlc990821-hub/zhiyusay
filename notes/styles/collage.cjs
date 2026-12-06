// 画风：卡片拼贴。米白底 + 圆点纹 + 歪着贴的彩色小卡片和胶带。适合年度、节点、「领一个」类互动。
const { F, doc, brand } = require('../kit.cjs');

const BG = '#F4EFE6', INK = '#2B2622';
const PAL = [['#F6D4D8', '#C24A5A'], ['#D5E6D3', '#3E7A52'], ['#D6E2F2', '#2D5B83'], ['#FBE3B5', '#B06A12'], ['#E5DAF0', '#6A4A8C'], ['#F8D9C4', '#B4502E'], ['#D9EEEC', '#2F7A73']];
const CSS = `body{background:${BG};color:${INK}}
.dots{position:absolute;inset:0;background-image:radial-gradient(rgba(120,100,80,.16) 2.2px,transparent 2.4px);background-size:36px 36px}
.tape{position:absolute;width:120px;height:36px;background:rgba(255,255,255,.62);box-shadow:0 1px 3px rgba(0,0,0,.06)}`;

function card(x, y, w, h, rot, [bg, fg], inner, tape = true) {
  return `<div class="abs" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;transform:rotate(${rot}deg);background:${bg};border-radius:18px;box-shadow:0 10px 22px rgba(80,60,40,.14);color:${fg}">
    ${tape ? `<span class="tape" style="left:${w / 2 - 60}px;top:-16px;transform:rotate(${-rot * 1.5}deg)"></span>` : ''}${inner}</div>`;
}

function cover(o) {
  const cards = o.cards.map(([x, y, rot, star, word], i) => card(x, y, 260, 200, rot, PAL[i % PAL.length],
    `<p style="margin:30px 0 0 28px;font-size:28px;letter-spacing:4px;opacity:.8">${star}</p><p style="margin:8px 0 0 26px;font-family:${F.serif};font-weight:700;font-size:72px;letter-spacing:4px">${word}</p>`)).join('');
  const body = `<div class="dots"></div>
  ${brand({ x: 84, y: 76, seal: '#C24A5A', color: '#8C7A68', size: 44, fs: 24 })}
  <div class="abs fit" style="left:84px;right:60px;top:170px">
    <p style="font-family:${F.qk};font-size:250px;line-height:1;color:#C24A5A;letter-spacing:6px">${o.year}</p>
    <h1 style="margin-top:10px;font-family:${F.serif};font-weight:700;font-size:124px;line-height:1.16;letter-spacing:6px">${o.title}</h1>
    <p style="margin-top:22px;font-size:48px;font-weight:700;letter-spacing:3px">${o.sub}</p>
  </div>
  ${cards}
  ${card(o.ask[0], o.ask[1], 300, 230, o.ask[2], ['#2B2622', '#F4EFE6'], `<p style="margin:44px 0 0 0;text-align:center;font-size:34px;letter-spacing:4px;opacity:.8">你的是</p><p style="margin-top:6px;text-align:center;font-family:${F.serif};font-weight:700;font-size:86px">？</p>`, false)}
  <p class="abs" style="right:84px;top:1366px;font-size:22px;letter-spacing:3px;color:#A8988A">仅作性格倾向参考 · 不是运势预测</p>`;
  return doc(CSS, body);
}

function grid(o) {
  const items = o.items.map(([star, word, text], i) => {
    const [bg, fg] = PAL[i % PAL.length];
    return `<div style="position:relative;width:440px;height:${o.h || 120}px;margin:0 ${i % 2 ? 0 : 32}px 16px 0;background:#FFFFFF;border-radius:18px;box-shadow:0 6px 14px rgba(80,60,40,.10);display:flex;overflow:hidden">
      <div style="flex:none;width:96px;background:${bg};color:${fg};writing-mode:vertical-rl;display:flex;align-items:center;justify-content:center;font-family:${F.serif};font-weight:700;font-size:34px;letter-spacing:8px">${star}</div>
      <div style="padding:14px 0 0 24px"><p style="font-family:${F.serif};font-weight:700;font-size:46px;color:${fg};letter-spacing:3px">${word}</p>
        <p style="margin-top:4px;font-size:25px;line-height:1.4;color:#5A5048;white-space:nowrap">${text}</p></div></div>`;
  }).join('');
  const body = `<div class="dots"></div>
  <div class="abs fit" style="left:84px;right:84px;top:76px;bottom:110px">
    <div style="display:flex;align-items:baseline;justify-content:space-between">
      <h2 style="font-family:${F.serif};font-weight:700;font-size:68px;letter-spacing:4px">${o.title}</h2>
      <span style="font-family:${F.qk};font-size:56px;color:#C24A5A">${o.year}</span></div>
    <p style="margin-top:10px;font-size:28px;color:#8C7A68">${o.desc}</p>
    <div style="margin-top:34px;display:flex;flex-wrap:wrap">${items}</div>
    <p style="margin-top:4px;font-size:26px;line-height:1.55;color:#6E6156">${o.note}</p>
  </div>
  ${brand({ x: 84, y: 1360, seal: '#C24A5A', color: '#8C7A68', size: 38, fs: 22 })}
  <p class="abs" style="right:84px;top:1370px;font-size:21px;letter-spacing:2px;color:#A8988A">@知予说 · 笔记里挂了排盘小工具</p>`;
  return doc(CSS, body);
}

module.exports = { cover, grid, card, PAL };
