// 画风：手帐 / 方格本。适合关系、情绪、自我类内容。字体：霞鹜文楷。
const { F, doc, brand, roughEllipse, roughLine, svg } = require('../kit.cjs');

const CSS = (o) => `
body{background:#FBF6EC;font-family:${F.wk};color:#3A2E2A}
.grid{position:absolute;inset:0;background-image:linear-gradient(rgba(150,125,95,.16) 1.5px,transparent 1.5px),linear-gradient(90deg,rgba(150,125,95,.16) 1.5px,transparent 1.5px);background-size:45px 45px;background-position:22px 22px}
.tape{position:absolute;height:58px;width:230px;opacity:.82;background:repeating-linear-gradient(45deg,${o.tape || '#F2A7B5'} 0 14px,${o.tape2 || '#F7C6CF'} 14px 28px);box-shadow:0 2px 4px rgba(0,0,0,.06)}
.hl{background:linear-gradient(transparent 52%,${o.hl || 'rgba(242,128,150,.42)'} 52%,${o.hl || 'rgba(242,128,150,.42)'} 92%,transparent 92%);padding:0 6px}
.sticky{position:absolute;padding:34px 34px;background:#FFE9A6;box-shadow:0 14px 24px rgba(120,90,30,.16);font-family:${F.wk}}
.sticky:before{content:"";position:absolute;left:50%;top:-18px;width:120px;height:36px;margin-left:-60px;background:rgba(255,255,255,.55)}
.foot{position:absolute;left:0;right:0;bottom:44px;text-align:center;font-size:22px;color:#9C8A78;letter-spacing:3px}
`;

function cover(o) {
  const body = `<div class="grid"></div>
  <div class="tape" style="left:-30px;top:120px;transform:rotate(-24deg)"></div>
  <div class="tape" style="right:-40px;top:70px;transform:rotate(18deg);background:repeating-linear-gradient(45deg,#BFD8C2 0 14px,#D6E8D7 14px 28px)"></div>
  ${brand({ x: 90, y: 1300, font: F.wk, color: '#8C7458', seal: '#A0434F', size: 46, fs: 26 })}
  <div class="abs fit" style="left:90px;top:190px;right:60px">
    <p style="font-size:34px;color:#A0434F;letter-spacing:4px">${o.kicker}</p>
    <h1 style="font-weight:700;font-size:${o.size || 150}px;line-height:1.18;margin-top:18px;letter-spacing:4px">${o.title}</h1>
  </div>
  ${o.diagram || ''}
  ${o.sticky ? `<div class="sticky" style="right:80px;top:${o.stickyTop || 880}px;width:330px;transform:rotate(4deg)">${o.sticky}</div>` : ''}
  <p class="foot" style="text-align:right;right:70px;left:auto">仅作传统文化与性格倾向参考</p>`;
  return doc(CSS(o), body);
}

// 自由版内页：inner 为正文 HTML
function page(o, inner, css = '') {
  const body = `<div class="grid"></div>
  <div class="tape" style="left:400px;top:28px;transform:rotate(-3deg);width:280px"></div>
  ${brand({ x: 80, y: 1330, font: F.wk, color: '#8C7458', seal: '#A0434F', size: 42, fs: 24 })}
  <div class="abs fit" style="left:80px;right:80px;top:110px;bottom:120px">
    <h2 style="font-weight:700;font-size:76px;letter-spacing:4px">${o.title}</h2>
    ${svg(roughLine([[0, 8], [380, 2], [420, 10]], { color: o.ink || '#A0434F', w: 7, seed: 5 }), { x: 0, y: 100, w: 440, h: 20 })}
    ${o.desc ? `<p style="margin-top:44px;font-size:30px;color:#7A6550">${o.desc}</p>` : ''}
    ${inner}
  </div>
  <p class="foot" style="text-align:right;right:80px;left:auto">@知予说</p>`;
  return doc(CSS(o) + css, body);
}

module.exports = { cover, page, roughEllipse, roughLine, svg };
