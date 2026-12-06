// 画风：心理测试四宫格。「凭第一感觉选一张」，四张自绘矢量小场景（不用他人图片、不用 AI 人物插画）。
// 内页揭晓答案。
const { F, doc, brand, rng } = require('../kit.cjs');

const BG = '#F5EFE6', INK = '#2A2420';

function stars(seed, n, ymax, color = '#FFFFFF') {
  const r = rng(seed); let s = '';
  for (let i = 0; i < n; i++) s += `<circle cx="${(r() * 440).toFixed(1)}" cy="${(r() * ymax).toFixed(1)}" r="${(0.8 + r() * 1.8).toFixed(1)}" fill="${color}" opacity="${(0.35 + r() * 0.55).toFixed(2)}"/>`;
  return s;
}

// 1 山顶城楼（暮色）
function scene1(p) {
  return `<defs><linearGradient id="${p}sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1B2346"/><stop offset=".55" stop-color="#4B5B8E"/><stop offset="1" stop-color="#E7A98A"/></linearGradient>
    <radialGradient id="${p}glow"><stop offset="0" stop-color="#FFD27A" stop-opacity=".55"/><stop offset="1" stop-color="#FFD27A" stop-opacity="0"/></radialGradient></defs>
  <rect width="440" height="440" fill="url(#${p}sky)"/>${stars(11, 40, 170)}
  <path d="M0 300 L70 255 L130 282 L200 228 L262 262 L332 214 L440 268 L440 440 L0 440Z" fill="#3A4775" opacity=".85"/>
  <circle cx="220" cy="128" r="110" fill="url(#${p}glow)"/>
  <path d="M0 365 L105 305 L165 252 L220 176 L272 246 L334 292 L440 332 L440 440 L0 440Z" fill="#232D52"/>
  <g fill="#141A33">
    <rect x="166" y="160" width="108" height="20"/>
    <polygon points="150,160 290,160 276,146 164,146"/><rect x="176" y="124" width="88" height="24"/>
    <polygon points="162,126 278,126 266,112 174,112"/><rect x="194" y="96" width="52" height="18"/>
    <polygon points="182,98 258,98 248,84 192,84"/><rect x="218" y="72" width="4" height="14"/>
  </g>
  <g fill="#FFD27A"><rect x="186" y="130" width="10" height="13"/><rect x="204" y="130" width="10" height="13"/><rect x="226" y="130" width="10" height="13"/><rect x="244" y="130" width="10" height="13"/>
    <rect x="203" y="100" width="9" height="11"/><rect x="228" y="100" width="9" height="11"/><rect x="214" y="164" width="12" height="16"/></g>
  <path d="M0 402 Q120 362 222 392 T440 378 L440 440 L0 440Z" fill="#11172F"/>`;
}

// 2 迎风出海的红帆船（日落）
function scene2(p) {
  const waves = [300, 326, 352, 380, 410].map((y, i) => `<path d="M${-20 + i * 13} ${y} q20 -8 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0" fill="none" stroke="#FFFFFF" stroke-opacity="${0.18 + i * 0.04}" stroke-width="3"/>`).join('');
  return `<defs><linearGradient id="${p}sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E0795A"/><stop offset=".6" stop-color="#F3B177"/><stop offset="1" stop-color="#FAE0AE"/></linearGradient>
    <linearGradient id="${p}sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2F6079"/><stop offset="1" stop-color="#1A3A50"/></linearGradient></defs>
  <rect width="440" height="440" fill="url(#${p}sky)"/>
  <circle cx="318" cy="246" r="54" fill="#FFF0CC" opacity=".95"/>
  <rect y="272" width="440" height="168" fill="url(#${p}sea)"/>
  <g stroke="#FCE3B2" stroke-width="4" stroke-linecap="round" opacity=".8"><line x1="282" y1="288" x2="352" y2="288"/><line x1="294" y1="304" x2="340" y2="304"/><line x1="304" y1="320" x2="330" y2="320"/></g>
  ${waves}
  <path d="M112 318 L262 318 L240 344 L134 344Z" fill="#2B1E1A"/>
  <line x1="188" y1="318" x2="188" y2="150" stroke="#2B1E1A" stroke-width="5"/>
  <path d="M192 156 Q262 214 254 310 L192 310Z" fill="#C8442E"/>
  <path d="M184 170 L184 310 L128 310Z" fill="#E86A4C"/>
  <path d="M188 150 L214 158 L188 166Z" fill="#C8442E"/>
  <g fill="none" stroke="#5A3A30" stroke-width="3" stroke-linecap="round"><path d="M62 112 q10 -10 20 0 q10 -10 20 0"/><path d="M110 82 q8 -8 16 0 q8 -8 16 0"/><path d="M352 120 q7 -7 14 0 q7 -7 14 0"/></g>
  <g stroke="#FFFFFF" stroke-opacity=".55" stroke-width="3" stroke-linecap="round"><line x1="30" y1="200" x2="96" y2="196"/><line x1="52" y1="226" x2="104" y2="223"/></g>`;
}

// 3 月光照进来的书桌
function scene3(p) {
  return `<defs><linearGradient id="${p}win" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0C1530"/><stop offset="1" stop-color="#26396A"/></linearGradient>
    <clipPath id="${p}clip"><path d="M110 262 L110 152 A110 110 0 0 1 330 152 L330 262Z"/></clipPath>
    <mask id="${p}moon"><rect width="440" height="440" fill="#fff"/><circle cx="278" cy="104" r="31" fill="#000"/></mask>
    <linearGradient id="${p}beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7E7B4" stop-opacity=".22"/><stop offset="1" stop-color="#F7E7B4" stop-opacity=".04"/></linearGradient></defs>
  <rect width="440" height="440" fill="#1E2844"/>
  <path d="M110 262 L110 152 A110 110 0 0 1 330 152 L330 262Z" fill="url(#${p}win)"/>
  <g clip-path="url(#${p}clip)">${stars(33, 26, 250)}</g>
  <circle cx="262" cy="118" r="34" fill="#F7E7B4" mask="url(#${p}moon)"/>
  <path d="M110 262 L110 152 A110 110 0 0 1 330 152 L330 262Z" fill="none" stroke="#3B4C78" stroke-width="10"/>
  <line x1="220" y1="44" x2="220" y2="262" stroke="#3B4C78" stroke-width="7"/><line x1="110" y1="170" x2="330" y2="170" stroke="#3B4C78" stroke-width="7"/>
  <polygon points="140,262 330,262 410,440 40,440" fill="url(#${p}beam)"/>
  <rect y="322" width="440" height="22" fill="#6B4A33"/><rect y="344" width="440" height="96" fill="#3F2C21"/>
  <path d="M162 322 L216 310 L216 322Z" fill="#E9E0CC"/><path d="M216 310 L272 314 L272 322 L216 322Z" fill="#F4EEDF"/>
  <path d="M166 320 L214 310" stroke="#C9BFA8" stroke-width="1.5"/><line x1="216" y1="310" x2="216" y2="322" stroke="#BDB29A" stroke-width="2"/>
  <rect x="96" y="290" width="26" height="32" rx="4" fill="#C9D6E8"/><path d="M122 298 q14 0 14 10 q0 10 -14 10" fill="none" stroke="#C9D6E8" stroke-width="4"/>
  <rect x="326" y="292" width="40" height="30" rx="4" fill="#9A5B43"/>
  <g fill="#5D8C68"><ellipse cx="336" cy="276" rx="9" ry="22" transform="rotate(-24 336 276)"/><ellipse cx="350" cy="268" rx="9" ry="26"/><ellipse cx="364" cy="278" rx="9" ry="22" transform="rotate(26 364 278)"/></g>`;
}

// 4 海边的灯塔（日出）
function scene4(p) {
  return `<defs><linearGradient id="${p}sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9FCFE0"/><stop offset="1" stop-color="#FBE6C4"/></linearGradient>
    <linearGradient id="${p}sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4B8BA6"/><stop offset="1" stop-color="#2A5E78"/></linearGradient>
    <linearGradient id="${p}beam" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#FFF3C4" stop-opacity=".85"/><stop offset="1" stop-color="#FFF3C4" stop-opacity="0"/></linearGradient></defs>
  <rect width="440" height="440" fill="url(#${p}sky)"/>
  <circle cx="132" cy="300" r="62" fill="#FFC96E"/>
  <rect y="300" width="440" height="140" fill="url(#${p}sea)"/>
  <g stroke="#FFE2A6" stroke-width="4" stroke-linecap="round" opacity=".85"><line x1="96" y1="316" x2="168" y2="316"/><line x1="108" y1="332" x2="156" y2="332"/><line x1="120" y1="348" x2="144" y2="348"/></g>
  <polygon points="318,150 40,96 40,206" fill="url(#${p}beam)"/>
  <path d="M232 440 L244 338 Q296 304 360 322 L440 334 L440 440Z" fill="#2E3940"/>
  <path d="M268 440 L282 372 Q330 352 392 366 L440 374 L440 440Z" fill="#232C32"/>
  <polygon points="298,330 340,330 333,178 305,178" fill="#F4F1EA"/>
  <polygon points="302,262 336,262 335,242 303,242" fill="#C8442E"/><polygon points="300,312 338,312 337,292 301,292" fill="#C8442E"/><polygon points="304,214 334,214 333,196 305,196" fill="#C8442E"/>
  <rect x="298" y="168" width="42" height="10" fill="#2E3940"/><rect x="306" y="140" width="26" height="28" fill="#FFE59A"/>
  <line x1="319" y1="140" x2="319" y2="168" stroke="#2E3940" stroke-width="3"/>
  <polygon points="302,141 336,141 319,120" fill="#C8442E"/>
  <g fill="none" stroke="#3E4A52" stroke-width="3" stroke-linecap="round"><path d="M200 120 q8 -8 16 0 q8 -8 16 0"/><path d="M236 86 q6 -6 12 0 q6 -6 12 0"/></g>`;
}
const SCENES = [scene1, scene2, scene3, scene4];

function tile(i, size, prefix) {
  const badge = Math.round(size * 0.16);
  return `<div style="position:relative;width:${size}px;height:${size}px;border-radius:${Math.round(size * 0.07)}px;overflow:hidden;box-shadow:0 10px 26px rgba(60,40,20,.14)">
    <svg width="${size}" height="${size}" viewBox="0 0 440 440">${SCENES[i](prefix + i)}</svg>
    <span style="position:absolute;left:${Math.round(size * 0.05)}px;top:${Math.round(size * 0.05)}px;width:${badge}px;height:${badge}px;border-radius:50%;background:#FFFFFF;color:${INK};text-align:center;line-height:${badge}px;font-family:${F.sans};font-weight:700;font-size:${Math.round(badge * 0.56)}px;box-shadow:0 3px 8px rgba(0,0,0,.18)">${i + 1}</span></div>`;
}

const CSS = `body{background:${BG};color:${INK}}
.mk{background:linear-gradient(transparent 55%,#FFD86B 55%,#FFD86B 92%,transparent 92%);padding:0 6px}`;

function cover(o) {
  const grid = [0, 1, 2, 3].map(i => `<div style="margin:0 ${i % 2 ? 0 : 28}px 28px 0">${tile(i, 420, 'c')}</div>`).join('');
  const body = `
  <p class="abs" style="left:105px;top:86px;font-size:30px;letter-spacing:6px;color:#9A7B5B">${o.kicker}</p>
  ${brand({ x: 800, y: 70, seal: '#C8442E', color: '#9A7B5B', size: 44, fs: 24 })}
  <div class="abs fit" style="left:105px;right:60px;top:146px">
    <h1 style="font-weight:700;font-size:124px;line-height:1.14;letter-spacing:4px">${o.title1}</h1>
    <h1 style="font-weight:700;font-size:124px;line-height:1.14;letter-spacing:4px">${o.title2}<span style="margin-left:26px;font-size:46px;letter-spacing:2px" class="mk">${o.sub}</span></h1>
  </div>
  <div class="abs" style="left:105px;top:452px;width:870px;display:flex;flex-wrap:wrap">${grid}</div>
  <p class="abs" style="left:105px;top:1350px;font-size:34px;font-weight:700;color:#C8442E;letter-spacing:2px">${o.hint}</p>
  <p class="abs" style="right:105px;top:1360px;font-size:22px;letter-spacing:3px;color:#A89480">仅作传统文化与性格倾向参考</p>`;
  return doc(CSS, body);
}

function reveal(o) {
  const rows = o.rows.map((r, i) => `<div style="display:flex;align-items:center;margin-top:${i ? 24 : 0}px">
    <div style="flex:none;margin-right:36px">${tile(i, o.tile || 170, 'r')}</div>
    <div><p style="font-weight:700;font-size:44px;letter-spacing:2px">选 ${i + 1} · <span style="color:#C8442E">${r.group}</span></p>
      <p style="margin-top:6px;font-size:27px;color:#8A7A6A;letter-spacing:1px">${r.stars}</p>
      <p style="margin-top:10px;font-size:30px;line-height:1.45">${r.text}</p></div></div>`).join('');
  const body = `
  <div class="abs fit" style="left:90px;right:90px;top:84px;bottom:110px">
    <h2 style="font-weight:700;font-size:72px;letter-spacing:3px">${o.title}</h2>
    <p style="margin-top:12px;font-size:30px;color:#8A7A6A">${o.desc}</p>
    <div style="margin-top:36px">${rows}</div>
    <div style="margin-top:36px;padding:26px 34px;border-radius:24px;background:#FFFFFF;font-size:31px;line-height:1.6;box-shadow:0 8px 20px rgba(60,40,20,.08)">${o.note}</div>
  </div>
  ${brand({ x: 90, y: 1360, seal: '#C8442E', color: '#9A7B5B', size: 40, fs: 24 })}
  <p class="abs" style="right:90px;top:1370px;font-size:22px;letter-spacing:3px;color:#A89480">@知予说 · 笔记里挂了排盘小工具</p>`;
  return doc(CSS, body);
}

module.exports = { cover, reveal, tile, SCENES };
