// 画风：弥散光 + 毛玻璃卡片。柔和、治愈，适合情绪、自我类内容。
const { F, doc, brand } = require('../kit.cjs');

const DARK = '#2E3A33';
const blobs = (list) => list.map(([x, y, r, c, o = .75]) => `<div class="abs" style="left:${x - r}px;top:${y - r}px;width:${r * 2}px;height:${r * 2}px;border-radius:50%;background:${c};opacity:${o};filter:blur(90px)"></div>`).join('');
const CSS = `body{background:#F6F1EA;color:${DARK}}
.glass{background:rgba(255,255,255,.48);border:1.5px solid rgba(255,255,255,.85);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);box-shadow:0 18px 40px rgba(90,80,60,.08)}
.chip{display:inline-block;padding:16px 30px;border-radius:60px;font-size:32px;font-weight:500}`;
const DEF = [[180, 260, 300, '#A9C9A2'], [900, 520, 280, '#F5BE9A'], [480, 1180, 340, '#C7B6E8'], [980, 1260, 200, '#F9DF8C', .6]];

function cover(o) {
  const body = `${blobs(o.blobs || DEF)}
  ${brand({ x: 72, y: 66, seal: '#5E7F62', ink: '#F6F1EA', color: '#5E6B60', size: 46, fs: 24 })}
  <div class="abs fit" style="left:80px;right:80px;top:230px">
    <p style="font-size:34px;letter-spacing:6px;color:#5E7F62">${o.kicker}</p>
    <h1 style="margin-top:18px;font-weight:900;font-size:${o.size || 200}px;line-height:1.05;letter-spacing:8px">${o.title}</h1>
    <p style="margin-top:28px;font-weight:700;font-size:${o.subSize || 74}px;line-height:1.3;letter-spacing:2px">${o.sub}</p>
  </div>
  <div class="abs glass" style="left:80px;right:80px;top:${o.cardTop || 860}px;padding:44px 40px;border-radius:44px">
    <p style="font-size:30px;color:#5E6B60;letter-spacing:2px">${o.cardHead}</p>
    <div style="display:flex;flex-wrap:wrap;gap:18px;margin-top:26px">${o.chips.map(([t, c]) => `<span class="chip" style="background:${c}">${t}</span>`).join('')}</div>
  </div>
  <p class="abs" style="left:0;right:0;bottom:58px;text-align:center;font-size:22px;letter-spacing:4px;color:#8A8F86">仅作传统文化与性格倾向参考</p>`;
  return doc(CSS, body);
}

function list(o) {
  const cols = ['#A9C9A2', '#F5BE9A', '#C7B6E8', '#F3D27A', '#9CC3D5', '#E9A9B5', '#B9CC8E'];
  const items = o.items.map(([k, v], i) => `<div class="glass" style="display:flex;align-items:center;padding:20px 22px;border-radius:26px">
    <i style="flex:none;width:18px;height:18px;border-radius:50%;background:${cols[i % cols.length]};margin-right:16px"></i>
    <b style="flex:none;width:86px;font-size:34px;font-weight:900">${k}</b><span style="font-size:27px;line-height:1.35;color:#4A564E">${v}</span></div>`).join('');
  const body = `${blobs(o.blobs || [[900, 220, 260, '#A9C9A2'], [120, 760, 260, '#F5BE9A'], [900, 1250, 300, '#C7B6E8']])}
  ${brand({ x: 72, y: 66, seal: '#5E7F62', ink: '#F6F1EA', color: '#5E6B60', size: 44, fs: 24 })}
  <div class="abs fit" style="left:72px;right:72px;top:150px;bottom:110px">
    <h2 style="font-weight:900;font-size:66px;letter-spacing:4px">${o.title}</h2>
    <p style="margin-top:14px;font-size:29px;color:#5E6B60">${o.desc}</p>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:18px 20px;margin-top:34px">${items}</div>
    <p style="margin-top:30px;font-size:27px;line-height:1.6;color:#5E6B60">${o.note}</p>
  </div>
  <p class="abs" style="left:0;right:0;bottom:48px;text-align:center;font-size:22px;letter-spacing:4px;color:#8A8F86">@知予说 · 笔记里挂了排盘小工具</p>`;
  return doc(CSS, body);
}

module.exports = { cover, list };
