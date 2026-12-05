// 第一批笔记配图：暖色水墨远山 × 宣纸 × 矿物色印章。node notes/batch1/render.cjs
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const OUT = path.join(__dirname, 'img');
fs.mkdirSync(OUT, { recursive: true });
const PAPER = 'file://' + path.join(__dirname, '..', '..', 'public', 'static', 'paper.png');
const C = { lu: '#3B7558', quan: '#A8382B', ke: '#2D5B83', ji: '#3F3550' };

// ---------- 远山 ----------
function rng(seed) { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
function ridge(W, H, base, amp, waves, seed) {
  const r = rng(seed); const ph = waves.map(() => r() * 6.28);
  let d = `M-10 ${H} L`;
  const pts = [];
  for (let x = -10; x <= W + 10; x += 6) {
    let y = base; waves.forEach((w, i) => { y -= w[1] * amp * Math.sin(x / w[0] + ph[i]); });
    pts.push(`${x} ${y.toFixed(1)}`);
  }
  return d + pts.join(' L') + ` L${W + 10} ${H} Z`;
}
function mountains(top) {
  const W = 1080, H = 1440;
  return `<svg class="mt" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
  <defs>
    <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E2B57A" stop-opacity=".75"/><stop offset="1" stop-color="#F3E4CB" stop-opacity="0"/></linearGradient>
    <linearGradient id="g2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#CF9152" stop-opacity=".7"/><stop offset="1" stop-color="#F1E2C6" stop-opacity="0"/></linearGradient>
    <linearGradient id="g3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#857055" stop-opacity=".6"/><stop offset="1" stop-color="#F1E2C6" stop-opacity="0"/></linearGradient>
    <radialGradient id="sun" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#E7A869" stop-opacity=".55"/><stop offset="1" stop-color="#E7A869" stop-opacity="0"/></radialGradient>
  </defs>
  <circle cx="880" cy="200" r="190" fill="url(#sun)"/>
  <circle cx="880" cy="200" r="70" fill="#D9824E" fill-opacity=".3"/>
  <path d="${ridge(W, H, top, 90, [[120, .55], [47, .3], [17, .15]], 11)}" fill="url(#g1)"/>
  <path d="${ridge(W, H, top + 120, 110, [[160, .6], [61, .28], [23, .12]], 5)}" fill="url(#g2)"/>
  <path d="${ridge(W, H, top + 300, 120, [[210, .6], [80, .3], [29, .1]], 23)}" fill="url(#g3)"/>
  </svg>`;
}

const BASE_CSS = `
*{margin:0;padding:0;box-sizing:border-box}
body{width:1080px;height:1440px;overflow:hidden;font-family:"Noto Sans CJK SC",sans-serif;color:#4A3A28;
 background:linear-gradient(180deg,#F8F0E1 0%,#F2E4CA 100%)}
.paper{position:absolute;left:0;top:0;width:1080px;height:1440px;background:url(${PAPER});background-size:420px 420px;opacity:.9}
.mt{position:absolute;left:0;top:0}
.serif{font-family:"Noto Serif CJK SC",serif}
.brand{position:absolute;left:72px;top:64px;display:flex;align-items:center;font-size:28px;letter-spacing:6px;color:#8C7458}
.seal{display:inline-block;position:relative;width:58px;height:58px;margin-right:18px;padding-top:5px;background:#A8382B;color:#FBEFE0;border-radius:5px;
 text-align:center;font-family:"Noto Serif CJK SC",serif;font-weight:900;font-size:21px;line-height:23px;transform:rotate(-4deg)}
.seal:after{content:"";position:absolute;left:5px;top:5px;right:5px;bottom:5px;border:2px solid rgba(251,239,224,.55);border-radius:3px}
.pill{display:inline-block;padding:10px 30px;border:2px solid #C9A15B;border-radius:40px;font-size:30px;letter-spacing:3px;color:#6B4E2E;background:rgba(253,248,238,.7)}
.mk{display:inline-block;width:64px;height:64px;line-height:64px;border-radius:50%;text-align:center;color:#FBF2E4;
 font-family:"Noto Serif CJK SC",serif;font-weight:900;font-size:36px;box-shadow:0 0 0 4px #FBF5EA,0 0 0 6px rgba(168,128,63,.4)}
.foot{position:absolute;left:0;right:0;bottom:56px;text-align:center;font-size:26px;letter-spacing:4px;color:#9C8468}
`;

function cover(n) {
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>${BASE_CSS}
.card{position:absolute;left:150px;right:150px;top:250px;bottom:250px;padding:76px 50px 0;text-align:center;
 background:rgba(253,248,238,.82);border:2px solid rgba(201,161,91,.75);box-shadow:0 30px 80px rgba(120,80,30,.12)}
.card:before{content:"";position:absolute;left:12px;top:12px;right:12px;bottom:12px;border:1px solid rgba(201,161,91,.55)}
h1{margin-top:${n.titleTop || 140}px;font-family:"Noto Serif CJK SC",serif;font-weight:900;font-size:${n.size || 100}px;line-height:1.32;letter-spacing:6px;color:#4A3A28;white-space:nowrap}
.sub{margin-top:56px;font-size:34px;letter-spacing:2px;color:#6B5540}
.dots{margin-top:56px}.dots .mk{margin:0 14px}
.bottom{position:absolute;left:0;right:0;bottom:70px}
</style></head><body><div class="paper"></div>${mountains(760)}
<div class="brand"><span class="seal">知<br>予</span>知予说 · 紫微斗数</div>
<div class="card">
 <span class="pill serif">${n.tag}</span>
 <h1>${n.title.replace(/\n/g, '<br>')}</h1>
 <p class="sub">${n.sub}</p>
 ${n.dots ? `<div class="dots"><span class="mk" style="background:${C.lu}">禄</span><span class="mk" style="background:${C.quan}">权</span><span class="mk" style="background:${C.ke}">科</span><span class="mk" style="background:${C.ji}">忌</span></div>` : ''}
 <div class="bottom"><span class="pill">${n.pill}</span></div>
</div>
<p class="foot">仅作传统文化与性格倾向参考</p>
</body></html>`;
}

function listPage(p) {
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>${BASE_CSS}
.head{position:absolute;left:72px;right:72px;top:150px}
.head .pill{font-size:26px;padding:8px 24px}
.head h2{margin-top:22px;font-family:"Noto Serif CJK SC",serif;font-weight:900;font-size:64px;letter-spacing:4px}
.head p{margin-top:12px;font-size:28px;color:#7A6550;letter-spacing:1px}
.list{position:absolute;left:72px;right:72px;top:${p.listTop || 400}px;padding:18px 40px;background:rgba(253,248,238,.86);
 border:2px solid rgba(201,161,91,.6);border-radius:28px;box-shadow:0 24px 60px rgba(120,80,30,.1)}
.row{display:flex;align-items:center;padding:${p.rowPad || 20}px 0;border-bottom:2px dashed rgba(201,161,91,.35)}
.row:last-child{border-bottom:0}
.k{flex:none;width:${p.kw || 170}px;font-family:"Noto Serif CJK SC",serif;font-weight:900;font-size:${p.kf || 36}px;color:#4A3A28;letter-spacing:2px}
.v{flex:1;font-size:${p.vf || 30}px;line-height:1.5;color:#5E4C3A}
.v b{font-family:"Noto Serif CJK SC",serif;color:#4A3A28;font-size:${(p.vf || 30) + 4}px}
.row .mk{margin-right:28px;flex:none}
.sec{margin:22px 0 10px;font-family:"Noto Serif CJK SC",serif;font-weight:900;font-size:36px;color:#4A3A28}
.grid{display:flex;flex-wrap:wrap}
.cell{width:50%;display:flex;align-items:baseline;padding:12px 0;border-bottom:2px dashed rgba(201,161,91,.3)}
.k2{width:150px;font-family:"Noto Serif CJK SC",serif;font-weight:900;font-size:32px;color:#A8382B}
.v2{font-size:30px;color:#4A3A28}
.note2{margin:14px 0 6px;font-size:27px;line-height:1.6;color:#6B5540}
.tip{position:absolute;left:72px;right:72px;bottom:120px;font-size:27px;line-height:1.7;color:#7A6550;text-align:center}
</style></head><body><div class="paper"></div>${mountains(1250)}
<div class="brand"><span class="seal">知<br>予</span>知予说 · 紫微斗数</div>
<div class="head"><span class="pill serif">${p.tag}</span><h2>${p.title}</h2>${p.desc ? `<p>${p.desc}</p>` : ''}</div>
<div class="list">${p.rows}</div>
${p.tip ? `<p class="tip">${p.tip}</p>` : ''}
<p class="foot">@知予说 · 点笔记里的小工具一键排盘</p>
</body></html>`;
}

const rowsKV = (arr) => arr.map(([k, v]) => `<div class="row"><span class="k">${k}</span><span class="v">${v}</span></div>`).join('');

const COVERS = [
  { id: '01-1', tag: '紫微斗数｜小工具上新', title: '一键看你的\n生年四化', sub: '禄权科忌落在哪个宫，一分钟排出来', pill: '点笔记里的小工具 · 一键排盘', dots: true, titleTop: 90 },
  { id: '02-1', tag: '紫微斗数｜排盘校正', title: '86–91年出生的\n时辰可能排错了', sub: '夏令时 · 真太阳时，一篇说清', pill: '校正后，你的时辰变了吗', size: 86 },
  { id: '03-1', tag: '紫微斗数｜夫妻宫', title: '四化落夫妻宫\n你是哪种人', sub: '禄 · 权 · 科 · 忌，感情里完全不一样', pill: '你的夫妻宫有四化吗', dots: true, titleTop: 90, size: 96 },
  { id: '04-1', tag: '紫微斗数｜生年四化', title: '看出生年尾数\n查你的四化', sub: '0–9 一张表，先收藏', pill: '春节前出生按上一年', size: 96 },
  { id: '05-1', tag: '紫微斗数｜化禄', title: '化禄落哪里\n福气就在哪', sub: '十二宫化禄，看你的钱和福气从哪来', pill: '你的化禄在哪个宫' },
  { id: '06-1', tag: '紫微斗数｜来因宫', title: '来因宫\n你为什么而来', sub: '十二宫来因，看此生的核心课题', pill: '命盘上标「因」的那一格' },
  { id: '07-1', tag: '紫微斗数｜化忌', title: '化忌不是凶\n是你的功课', sub: '十二宫化忌，看你最放不下的地方', pill: '你认不认？' },
];

const TABLE = [
  ['0', '庚', '太阳', '武曲', '太阴', '天同'], ['1', '辛', '巨门', '太阳', '文曲', '文昌'], ['2', '壬', '天梁', '紫微', '左辅', '武曲'],
  ['3', '癸', '破军', '巨门', '太阴', '贪狼'], ['4', '甲', '廉贞', '破军', '武曲', '太阳'], ['5', '乙', '天机', '天梁', '紫微', '太阴'],
  ['6', '丙', '天同', '天机', '文昌', '廉贞'], ['7', '丁', '太阴', '天同', '天机', '巨门'], ['8', '戊', '贪狼', '太阴', '右弼', '天机'],
  ['9', '己', '武曲', '贪狼', '天梁', '文曲'],
];

const PAGES = [
  {
    id: '02-2', tag: '紫微斗数｜排盘校正', title: '夏令时 · 真太阳时', desc: '两种情况，出生时辰最容易排错',
    rows: `<p class="sec">① 夏令时（中国大陆，钟表拨快 1 小时）</p>
      <div class="grid">${[['1986', '5/4 – 9/14'], ['1987', '4/12 – 9/13'], ['1988', '4/10 – 9/11'], ['1989', '4/16 – 9/17'], ['1990', '4/15 – 9/16'], ['1991', '4/14 – 9/15']]
        .map(([k, v]) => `<div class="cell"><span class="k2">${k}</span><span class="v2">${v}</span></div>`).join('')}</div>
      <p class="note2">生日在区间内、记录的是当时钟表时间 → 减 1 小时</p>
      <p class="sec">② 真太阳时（按出生地经度修正）</p>
      <p class="note2">北京时间 +（经度 − 120°）× 4 分钟，再加均时差（全年约 −14 ～ +16 分）</p>
      <div class="grid">${[['乌鲁木齐', '−2时10分'], ['成都', '−1时4分'], ['西安', '−44分'], ['广州', '−27分'], ['北京', '−14分'], ['哈尔滨', '+26分']]
        .map(([k, v]) => `<div class="cell"><span class="k2">${k}</span><span class="v2">${v}</span></div>`).join('')}</div>`,
    tip: '要不要用真太阳时各派做法不同；夏令时还原没什么争议<br>小工具选「精确到分钟」+ 出生地，自动算好',
  },
  {
    id: '03-2', tag: '紫微斗数｜夫妻宫', title: '四化落夫妻宫', desc: '落的是哪一化，感情的样子完全不一样', rowPad: 40,
    rows: [
      ['禄', C.lu, '感情是你的福气', '容易遇到愿意对你好的人，伴侣常带来资源'],
      ['权', C.quan, '谁说了算很重要', '关系里常有主导权的拉扯，分工清楚最好'],
      ['科', C.ke, '会遇到给你镀金的人', '伴侣让你更好、被高看，别为体面藏真话'],
      ['忌', C.ji, '感情是你一生的功课', '投入很深、容易患得患失，答案在你想要怎样被爱'],
    ].map(([m, c, h, t]) => `<div class="row"><span class="mk" style="background:${c}">${m}</span><span class="v"><b>${h}</b><br>${t}</span></div>`).join(''),
    tip: '四化落在哪个宫，要看出生年份和时辰排盘',
  },
  {
    id: '04-2', tag: '紫微斗数｜生年四化', title: '出生年尾数 · 四化速查', desc: '春节（正月初一）前出生的，按上一年查',
    rows: `<table style="width:100%;border-collapse:collapse;text-align:center;font-family:'Noto Serif CJK SC',serif;font-weight:900">
      <tr style="font-family:'Noto Sans CJK SC',sans-serif;font-weight:700;font-size:28px;color:#FBF2E4">
        <th style="background:#7A6550;padding:14px 0;border-radius:12px 0 0 0">尾数</th><th style="background:#7A6550">年干</th>
        <th style="background:${C.lu}">化禄</th><th style="background:${C.quan}">化权</th><th style="background:${C.ke}">化科</th><th style="background:${C.ji};border-radius:0 12px 0 0">化忌</th></tr>
      ${TABLE.map((r, i) => `<tr style="font-size:34px;${i % 2 ? 'background:rgba(201,161,91,.1)' : ''}">${r.map((c, j) => `<td style="padding:11px 0;${j < 2 ? 'color:#A8382B' : 'color:#4A3A28'}">${c}</td>`).join('')}</tr>`).join('')}
    </table>`,
    tip: '戊、庚、壬三干各派说法不一，本表为通行版<br>落在哪个宫要看时辰排盘 · 点笔记里的小工具',
  },
  {
    id: '05-2', tag: '紫微斗数｜化禄', title: '化禄十二宫', desc: '哪里容易得到，你就在哪里心甘情愿',
    rows: rowsKV([
      ['命宫', '自带好人缘的松弛感'], ['兄弟宫', '身边人就是你的资源'], ['夫妻宫', '伴侣常带来实际资源'], ['子女宫', '合伙得利，创造回馈你'],
      ['财帛宫', '赚钱的机会主动找你'], ['疾厄宫', '身体心态都有弹性'], ['迁移宫', '出门在外运气更好'], ['交友宫', '人脉是隐形资产'],
      ['官禄宫', '做喜欢的事也有回报'], ['田宅宫', '家是你的聚宝盆'], ['福德宫', '很会让自己开心'], ['父母宫', '长辈贵人愿意提携'],
    ]), rowPad: 12,
  },
  {
    id: '06-2', tag: '紫微斗数｜来因宫', title: '来因宫十二宫', desc: '宫干与生年天干相同之宫（子、丑不取）',
    rows: rowsKV([
      ['命宫', '此生最重要的是成为自己'], ['兄弟宫', '手足与合伙是缘也是功课'], ['夫妻宫', '感情是人生主线'], ['子女宫', '创造与传承最能定义你'],
      ['财帛宫', '为钱而忙，也因钱成长'], ['疾厄宫', '照顾好身心，人生才稳'], ['迁移宫', '舞台在外面'], ['交友宫', '在人群中成就'],
      ['官禄宫', '事业是此生主线'], ['田宅宫', '家与家底是你的根'], ['福德宫', '追求内心的满足与自在'], ['父母宫', '长辈上司是课题也是庇荫'],
    ]), rowPad: 12,
  },
  {
    id: '07-2', tag: '紫微斗数｜化忌', title: '化忌十二宫', desc: '不是坏运气，是你最放不下的地方',
    rows: rowsKV([
      ['命宫', '对自己要求太高'], ['兄弟宫', '在亲近的人身上付出最多'], ['夫妻宫', '投入很深，容易患得患失'], ['子女宫', '对孩子和作品放不下心'],
      ['财帛宫', '钱是最在意的安全感'], ['疾厄宫', '情绪会先落在身体上'], ['迁移宫', '在外面总不够自在'], ['交友宫', '人际里给得太多'],
      ['官禄宫', '工作是最较真的地方'], ['田宅宫', '对家有放不下的牵挂'], ['福德宫', '想得多，容易内耗'], ['父母宫', '和长辈有说不出的话'],
    ]), rowPad: 12,
  },
];

(async () => {
  const b = await chromium.launch();
  const page = await b.newPage({ deviceScaleFactor: 1 });
  await page.setViewportSize({ width: 1080, height: 1440 });
  const tmp = path.join(OUT, '_tmp.html');
  const jobs = COVERS.map(n => [n.id, cover(n)]).concat(PAGES.map(p => [p.id, listPage(p)]));
  for (const [id, html] of jobs) {
    fs.writeFileSync(tmp, html);
    await page.goto('file://' + tmp);
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(OUT, id + '.jpg'), type: 'jpeg', quality: 92 });
    console.log('rendered', id);
  }
  fs.unlinkSync(tmp);
  await b.close();
})();
