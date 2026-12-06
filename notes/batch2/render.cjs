// 第二批笔记配图：node notes/batch2/render.cjs [id ...]
// 七篇七种画风（小票 / 手帐 / 星图 / 大字 / 新年海报 / 古籍 / 弥散光），见 docs/视觉规范.md
const path = require('path');
const { renderAll } = require('../render-lib.cjs');
const receipt = require('../styles/receipt.cjs');
const journal = require('../styles/journal.cjs');
const night = require('../styles/night.cjs');
const bigtext = require('../styles/bigtext.cjs');
const redposter = require('../styles/redposter.cjs');
const guji = require('../styles/guji.cjs');
const glow = require('../styles/glow.cjs');
const { F, C, svg, roughLine, roughEllipse } = require('../kit.cjs');

const JOBS = [];

// 08 财帛宫 · 小票
JOBS.push(['08-1', receipt.cover({
  head: '财帛宫 · 进账单', metaL: '收银：十四主星', metaR: 'NO.0008',
  title: '财帛宫', sub: '看你靠什么赚钱',
  rows: [['靠闯', '七杀 · 破军'], ['靠人缘', '贪狼 · 天同'], ['靠脑子', '天机 · 巨门'], ['靠攒', '天府 · 太阴'], ['靠专业', '廉贞 · 天梁']],
  totalK: '你是哪一种', totalV: '翻下一页 →', sticker: ['14', '种进账方式'], seed: 8,
})]);
JOBS.push(['08-2', receipt.list({
  title: '财帛宫 · 进账明细', desc: '看「怎么赚」· 守不守得住看田宅宫',
  items: [['紫微', '主导，管人管事'], ['天机', '靠脑子和信息差'], ['太阳', '越被看见越好赚'], ['武曲', '对钱敏感，重经营'], ['天同', '兴趣人缘，先苦后甜'], ['廉贞', '靠专业和标准'], ['天府', '会守会攒，稳着来'],
    ['太阴', '细水长流'], ['贪狼', '社交才艺，机会多'], ['巨门', '靠嘴和专业吃饭'], ['天相', '信用与协调'], ['天梁', '经验资历，当顾问'], ['七杀', '敢冲敢闯，起伏大'], ['破军', '先投入，再回收']],
  notes: ['※ 两颗主星：放在一起看', '※ 空宫：借对面福德宫的主星，力度打个折'], seed: 9,
})]);

// 09 夫妻宫空宫 · 手帐
{
  const box = (x, y, label, inner, dashed) => `<div class="abs" style="left:${x}px;top:${y}px;width:300px;height:230px;border:4px ${dashed ? 'dashed' : 'solid'} #3A2E2A;border-radius:10px;background:${dashed ? 'rgba(255,255,255,.4)' : 'rgba(255,255,255,.75)'};font-family:${F.wk};text-align:center">
    <p style="margin-top:20px;font-size:40px;font-weight:700">${label}</p>${inner}</div>`;
  const diagram = box(110, 730, '夫妻宫', `<p style="font-size:96px;color:rgba(160,67,79,.35);line-height:1.2">空</p>`, true)
    + box(670, 730, '官禄宫', `<p style="margin-top:22px;font-size:40px;color:#A0434F">★ 主星</p>`, false)
    + svg(roughLine([[700, 720], [640, 672], [540, 652], [440, 672], [395, 720]], { color: '#A0434F', w: 6, seed: 3 })
      + roughLine([[372, 692], [395, 725], [428, 708]], { color: '#A0434F', w: 6, seed: 4 }))
    + `<p class="abs" style="left:452px;top:596px;font-family:${F.wk};font-size:36px;color:#A0434F;transform:rotate(-3deg)">借过来看</p>`
    + `<div class="abs" style="left:110px;top:1020px;font-family:${F.wk};font-size:38px;line-height:1.75;color:#3A2E2A">
        <p>① 借对宫</p><p>② 看辅星</p><p>③ 看四化</p></div>`;
  JOBS.push(['09-1', journal.cover({
    kicker: '紫微斗数 · 夫妻宫', size: 140,
    title: '夫妻宫<span class="hl">空宫</span>，<br>感情就淡吗？',
    diagram, stickyTop: 1000,
    sticky: `<p style="font-size:34px">先说结论：</p><p style="font-size:78px;font-weight:700;color:#A0434F;line-height:1.3">不是。</p>
      <p style="font-size:26px;line-height:1.5;margin-top:8px;color:#6B5540">紫微的 12 种落法里<br>有 10 种都会有空宫</p>`,
  })]);
  const step = (n, h, t, seed) => `<div style="display:flex;align-items:flex-start;margin-top:34px">
    <div style="position:relative;flex:none;width:92px;height:92px;margin-right:26px">${svg(roughEllipse(46, 46, 38, 36, { color: '#A0434F', w: 5, seed }), { w: 92, h: 92 })}
      <span class="abs" style="left:0;right:0;top:12px;text-align:center;font-size:52px;font-weight:700;color:#A0434F">${n}</span></div>
    <div><p style="font-size:46px;font-weight:700">${h}</p><p style="margin-top:8px;font-size:31px;line-height:1.55;color:#5E4C3A">${t}</p></div></div>`;
  JOBS.push(['09-2', journal.page({ title: '空宫怎么看', desc: '十四颗主星分在十二宫，常常两颗挤一宫，就会空出宫来' }, `
    ${step(1, '借对宫', '夫妻宫对面是官禄宫，把官禄宫的主星<br>借过来看，力度打个折', 11)}
    ${step(2, '看辅星', '左辅右弼、文昌文曲、天魁天钺、红鸾天喜，<br>在空宫里更显眼', 12)}
    ${step(3, '看四化', '有没有生年化禄、化权、化科、化忌落进来', 13)}
    <p style="margin-top:56px;font-size:42px;font-weight:700"><span class="hl">夫妻宫空宫，感情常有两个特点</span></p>
    <div style="display:flex;gap:40px;margin-top:40px">
      <div class="sticky" style="position:relative;flex:1;transform:rotate(-2deg);background:#FAD4DA"><p style="font-size:40px;font-weight:700">弹性大</p><p style="margin-top:12px;font-size:29px;line-height:1.55">遇到什么样的人，关系就长成什么样。挑人比经营更关键。</p></div>
      <div class="sticky" style="position:relative;flex:1;transform:rotate(2.5deg);background:#D3E6D2"><p style="font-size:40px;font-weight:700">和事业互相牵动</p><p style="margin-top:12px;font-size:29px;line-height:1.55">借的是官禄宫。工作顺，感情也从容；工作一乱，情绪也跟着起。</p></div>
    </div>
    <p style="margin-top:44px;font-size:26px;color:#8C7458">※ 紫微在寅、在申的盘，十二宫都有主星，就没有空宫</p>`)]);
}

// 10 十四主星 · 星图
JOBS.push(['10-1', night.cover({
  kicker: '干货速查', title: '十四主星', sub: '性格速查', hint: '先收藏 · 对照你的命宫主星',
  stars: ['紫微', '天机', '太阳', '武曲', '天同', '廉贞', '天府', '太阴', '贪狼', '巨门', '天相', '天梁', '七杀', '破军'], seed: 10,
})]);
JOBS.push(['10-2', night.list({
  title: '十四主星 · 性格底色', desc: '看命宫主星；命宫空宫，借对面迁移宫的主星',
  items: [['紫微', '有主见，习惯扛事'], ['天机', '点子多，也想太多'], ['太阳', '热心，喜欢被需要'], ['武曲', '务实果断，话直'], ['天同', '温和随性，会享受'], ['廉贞', '标准高，外冷内热'], ['天府', '稳重，重安全感'],
    ['太阴', '细腻内敛，审美好'], ['贪狼', '好奇心强，有魅力'], ['巨门', '会说，看事情深'], ['天相', '正直，在意评价'], ['天梁', '老成，爱照顾人'], ['七杀', '独立果敢，行动派'], ['破军', '求新求变，敢破敢立']],
  note: '两颗主星同宫：性格是两颗的混合。<br>庙旺还是落陷、有没有四化，表现差别很大，这里只是底色。', seed: 10,
})]);

// 11 官禄宫 · 大字报
JOBS.push(['11-1', bigtext.cover({
  lines: ['上班', '还是', '<span class="mk">自己干</span>？'], size: 200, top: 210,
  sub: `看你的${bigtext.circled('官禄宫', 216, 96)}就知道`, subSize: 70,
  note: '14 颗主星<br>对号入座', noteX: 640, noteY: 1170,
  arrow: [[630, 1200], [560, 1180], [500, 1110]], arrowHead: [[480, 1136], [498, 1108], [528, 1122]],
})]);
JOBS.push(['11-2', bigtext.list({
  title: '官禄宫 × 十四主星', no: 'No.11', desc: '看的是你怎么做事最顺手，不是能当多大官',
  items: [['紫微', '主导，带团队'], ['天机', '军师型，策划研究'], ['太阳', '面向公众的工作'], ['武曲', '执行经营，能自立'], ['天同', '环境舒服才出活'], ['廉贞', '专业、讲标准的岗位'], ['天府', '平台里的中坚'],
    ['太阴', '细致，偏幕后'], ['贪狼', '斜杠，多线并行'], ['巨门', '教学、咨询、传媒'], ['天相', '协调与服务'], ['天梁', '专业顾问型'], ['七杀', '开拓，从零到一'], ['破军', '变革，做新项目']],
  note: '官禄宫和夫妻宫是对宫，事业和感情常常互相牵动。官禄宫空宫的，借夫妻宫的主星来看。',
})]);

// 12 2027 丁未年 · 新年红海报
JOBS.push(['12-1', redposter.cover({
  kicker: '紫微斗数 · 流年', year: '2027', big: '丁未', title: '四化落在你哪个宫',
  mutagens: [['禄', '太阴', C.lu], ['权', '天同', C.quan], ['科', '天机', C.ke], ['忌', '巨门', C.ji]],
  foot: '从春节（2 月 6 日）开始算',
})]);
{
  const row = (m, c, h, t) => `<div style="display:flex;align-items:center;padding:24px 0;border-bottom:2px dashed rgba(179,38,30,.25)">
    <span style="flex:none;width:112px;height:112px;border-radius:50%;background:${c};color:#FBEBD0;font-family:${F.serif};font-weight:900;font-size:58px;line-height:112px;text-align:center;margin-right:34px;box-shadow:0 0 0 5px #F7ECDA,0 0 0 7px ${c}55">${m}</span>
    <div><b style="font-family:${F.serif};font-weight:900;font-size:46px">${h}</b><p style="margin-top:8px;font-size:30px;line-height:1.5;color:#5E4636">${t}</p></div></div>`;
  JOBS.push(['12-2', redposter.page({ title: '丁年四化', desc: '2027 丁未年<br>找到这四颗星在你哪个宫' }, `
    ${row('禄', C.lu, '太阴化禄', '细水长流的收获；和家、女性长辈或伴侣有关的事更顺')}
    ${row('权', C.quan, '天同化权', '为自己的舒服和情绪争取主动，别再一味将就')}
    ${row('科', C.ke, '天机化科', '想法和规划容易被认可，适合学习、考证、做方案')}
    ${row('忌', C.ji, '巨门化忌', '沟通多留心，有话说清楚，别让小误会憋成心结')}
    <div style="margin-top:34px;padding:28px 34px;border:3px solid #B3261E;border-radius:6px;background:rgba(255,255,255,.35)">
      <b style="font-family:${F.serif};font-weight:900;font-size:40px;color:#B3261E">流年命宫在「未」</b>
      <p style="margin-top:10px;font-size:29px;line-height:1.55;color:#5E4636">命盘里「未」那一格对应的宫，是你 2027 年格外在意的方向。流年四化只说重心和节奏，没有好坏之分。</p></div>`)]);
}

// 13 孤君 · 古籍竖排
JOBS.push(['13-1', guji.doc2(`
  ${guji.columns([{ t: '無輔弼同行', size: 150 }, { t: '則為<span class="qd">孤</span><span class="qd">君</span>', size: 150 }, { t: '雖美玉不足', size: 80, weight: 700, color: '#5A4532', pt: 40 }], { right: 92, top: 92, h: 940 })}
  ${guji.titleSlip(150, 150, '紫微斗數全書　卷一', 520)}
  ${guji.zhuSeal(258, 760, '知予', 116)}
  <div class="abs" style="left:92px;right:92px;top:1060px;border-top:2px solid ${guji.INK}"></div>
  <div class="abs fit" style="left:110px;right:110px;top:1096px;font-family:${F.wk};color:${guji.INK}">
    <p style="font-weight:700;font-size:54px;letter-spacing:1px">古书说，紫微没帮手是「孤君」</p>
    <p style="margin-top:20px;font-size:38px;color:#5A4532">紫微坐命的人，为什么总是一个人扛？</p>
    <p style="margin-top:26px;font-size:21px;letter-spacing:4px;color:#7D6650">仅作传统文化与性格倾向参考 · @知予说</p>
  </div>`)]);
JOBS.push(['13-2', guji.doc2(`
  ${guji.columns([{ t: '以左輔右弼為相', size: 92 }, { t: '以天相昌曲為從', size: 92 }, { t: '以魁鉞為傳令', size: 92 }, { t: '紫微斗數全書·諸星問答論', size: 30, weight: 500, color: '#5A4532', ls: 4, pt: 40 }], { right: 92, top: 92, h: 790, colW: 150 })}
  ${guji.zhuSeal(130, 110, '班底', 104)}
  <p class="abs v" style="left:150px;top:260px;font-family:${F.wk};font-size:34px;letter-spacing:10px;color:${guji.ZHU}">紫微身边要有这三种人</p>
  <div class="abs" style="left:92px;right:92px;top:900px;border-top:2px solid ${guji.INK}"></div>
  <div class="abs fit" style="left:110px;right:110px;top:930px;font-family:${F.wk};color:${guji.INK}">
    <p style="font-weight:700;font-size:44px">今译</p>
    ${[['相', '左辅 · 右弼', '一起扛事的人'], ['从', '天相 · 文昌 · 文曲', '帮你打理、替你表达的人'], ['传令', '天魁 · 天钺', '替你牵线的贵人']].map(([a, b, c]) => `
    <div style="display:flex;align-items:baseline;margin-top:22px;font-size:34px">
      <b style="flex:none;width:110px;color:${guji.ZHU};font-size:40px">${a}</b><span style="flex:none;width:340px;font-weight:700">${b}</span><span style="color:#5A4532">${c}</span></div>`).join('')}
    <p style="margin-top:30px;font-size:22px;letter-spacing:4px;color:#7D6650">@知予说 · 笔记里挂了排盘小工具，命盘每一格的辅星都列出来了</p>
  </div>`)]);

// 14 福德宫 · 弥散光
JOBS.push(['14-1', glow.cover({
  kicker: '紫微斗数 · 福德宫', title: '福德宫', sub: '看你怎么<br>给自己充电',
  cardHead: '14 颗主星，14 种回血方式', cardTop: 900,
  chips: [['吃顿好的', 'rgba(245,190,154,.6)'], ['一个人待着', 'rgba(199,182,232,.6)'], ['出门动一动', 'rgba(169,201,162,.6)'], ['说出来就好了', 'rgba(249,223,140,.65)'], ['把事情做成', 'rgba(156,195,213,.55)'], ['换个环境', 'rgba(233,169,181,.55)']],
})]);
JOBS.push(['14-2', glow.list({
  title: '十四主星 × 福德宫', desc: '怎么开心、怎么放松，又是什么在悄悄消耗你',
  items: [['紫微', '被尊重就回血'], ['天机', '想通了就轻松'], ['太阳', '被需要，累也不说'], ['武曲', '做成事最解压'], ['天同', '吃喝玩乐最懂享受'], ['廉贞', '独处与审美空间'], ['天府', '秩序给你安全感'],
    ['太阴', '安静小事最治愈'], ['贪狼', '新鲜感与朋友'], ['巨门', '说出来就好了'], ['天相', '身边人和气就舒服'], ['天梁', '照顾别人，也操心'], ['七杀', '运动、出发、接挑战'], ['破军', '换个环境就回血']],
  note: '福德宫和财帛宫是对宫：花钱的方式，往往也是你充电的方式。福德宫空宫的，借财帛宫的主星来看。',
})]);

const only = process.argv.slice(2);
renderAll(JOBS, path.join(__dirname, 'img'), only.length ? only : null);
