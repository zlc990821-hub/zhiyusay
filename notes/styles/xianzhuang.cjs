// 画风：线装书。封面是靛蓝布面 + 右侧四眼装订线 + 左上竖排题签；内页是米黄书页 + 朱色界栏。
// 适合原典、古典文学跨界（红楼梦等，只用公版文字，不用剧照）。
const { F, doc, brand, PAPER } = require('../kit.cjs');

const INDIGO = '#22304F', THREAD = '#E9E2D0', ZHU = '#A8382B', INK = '#2A2420';

function cover(o) {
  const holes = [170, 470, 770, 1070, 1300];
  const stitch = holes.map(y => `<line x1="1004" y1="${y}" x2="1080" y2="${y}" stroke="${THREAD}" stroke-width="6" stroke-linecap="round"/><circle cx="1004" cy="${y}" r="7" fill="#151E33"/>`).join('')
    + `<line x1="1004" y1="${holes[0]}" x2="1004" y2="${holes[holes.length - 1]}" stroke="${THREAD}" stroke-width="6"/>`;
  const names = o.names.map(col => `<p style="font-size:44px;letter-spacing:22px">${col}</p>`).join('');
  const body = `
  <div class="abs" style="inset:0;background:${INDIGO}"></div>
  <div class="abs" style="inset:0;opacity:.16;background-image:repeating-linear-gradient(0deg,#000 0 1px,transparent 1px 4px),repeating-linear-gradient(90deg,#fff 0 1px,transparent 1px 5px)"></div>
  <div class="abs" style="left:960px;top:0;width:120px;height:1440px;background:rgba(0,0,0,.16)"></div>
  <svg class="abs" style="left:0;top:0" width="1080" height="1440">${stitch}
    <rect x="1040" y="0" width="40" height="40" fill="#C9A46A"/><rect x="1040" y="1400" width="40" height="40" fill="#C9A46A"/></svg>
  <div class="abs" style="left:96px;top:96px;width:290px;height:1080px;background:#EFE6CF;box-shadow:0 6px 16px rgba(0,0,0,.25)">
    <div class="abs" style="inset:14px;border:3px solid ${ZHU}"></div><div class="abs" style="inset:24px;border:1.5px solid ${ZHU}"></div>
    <div class="abs fit" style="top:60px;bottom:60px;left:0;right:0;padding-right:30px;writing-mode:vertical-rl;font-family:${F.serif};color:${INK}">
      <p style="font-weight:700;font-size:140px;line-height:1.05;letter-spacing:16px">${o.title}</p>
      <p style="margin-left:14px;font-size:66px;line-height:1.1;letter-spacing:6px">${o.sub}</p>
    </div>
  </div>
  <div class="abs" style="left:470px;top:120px;writing-mode:vertical-rl;font-family:${F.serif};color:${THREAD};opacity:.62;line-height:1.9">${names}</div>
  <div class="abs" style="left:470px;top:1010px;font-family:${F.serif};color:${THREAD}">
    <p style="font-size:46px;letter-spacing:6px;line-height:1.5">${o.hint}</p>
  </div>
  ${brand({ x: 470, y: 1180, seal: ZHU, ink: '#F6EBDA', color: THREAD, size: 52, fs: 26, font: F.serif })}
  <p class="abs" style="left:96px;top:1330px;font-size:22px;letter-spacing:3px;color:#A9B1C6">仅作传统文化与性格倾向参考</p>`;
  return doc('', body);
}

function page(o) {
  const rows = o.rows.map(([star, name, text]) => `<div style="display:flex;align-items:baseline;padding:6px 0 5px;border-top:1.5px solid rgba(168,56,43,.45)">
    <span style="flex:none;width:96px;font-family:${F.serif};font-weight:700;font-size:35px;color:${ZHU}">${star}</span>
    <span style="flex:none;width:150px;font-family:${F.serif};font-weight:700;font-size:36px">${name}</span>
    <span style="font-family:${F.wk};font-size:29px;line-height:1.3;color:#4A3F35">${text}</span></div>`).join('');
  const body = `
  <div class="abs" style="inset:0;background:#F2EAD6 url(${PAPER});background-size:540px"></div>
  <div class="abs" style="left:56px;right:56px;top:56px;bottom:56px;border:3px solid ${ZHU}"></div>
  <div class="abs" style="left:68px;right:68px;top:68px;bottom:68px;border:1.2px solid ${ZHU}"></div>
  <div class="abs fit" style="left:110px;right:110px;top:110px;bottom:120px;color:${INK}">
    <h2 style="font-family:${F.serif};font-weight:700;font-size:62px;letter-spacing:5px">${o.title}</h2>
    <p style="margin-top:6px;font-size:24px;color:#8C7458;letter-spacing:2px">${o.desc}</p>
    <div style="margin-top:20px;border-bottom:1.5px solid rgba(168,56,43,.45)">${rows}</div>
    <p style="margin-top:22px;font-family:${F.wk};font-size:27px;line-height:1.55;color:#6B5540">${o.note}</p>
  </div>
  ${brand({ x: 110, y: 1318, seal: ZHU, ink: '#F6EBDA', color: '#8C7458', size: 38, fs: 22, font: F.serif })}
  <p class="abs" style="right:110px;top:1328px;font-size:21px;letter-spacing:2px;color:#8C7458">@知予说 · 笔记里挂了排盘小工具</p>`;
  return doc('', body);
}

module.exports = { cover, page };
