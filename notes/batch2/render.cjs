// 第二批笔记配图：node notes/batch2/render.cjs
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const D = require('../design.cjs');
const { C } = D;
const OUT = path.join(__dirname, 'img');
fs.mkdirSync(OUT, { recursive: true });

const COVERS = [
  { id: '08-1', col: 'money', tag: '紫微斗数｜财帛宫', title: '财帛宫看你\n靠<em>什么</em>赚钱', sub: '十四主星落财帛，赚钱的方式各不同', pill: '你的财帛宫是哪颗星', seed: 1 },
  { id: '09-1', col: 'love', tag: '紫微斗数｜夫妻宫', title: '夫妻宫空宫\n感情就<em>淡</em>吗', sub: '空宫不是没有，三步看懂', pill: '借对宫 · 看辅星 · 看四化', seed: 2 },
  { id: '10-1', col: 'dry', tag: '紫微斗数｜十四主星', title: '十四主星\n性格<em>速查</em>', sub: '命宫主星，看你的性格底色', pill: '先收藏 · 你是哪一颗', seed: 3 },
  { id: '11-1', col: 'money', tag: '紫微斗数｜官禄宫', title: '上班还是自己干\n看<em>官禄宫</em>', sub: '十四主星落官禄，做事方式各不同', pill: '你的官禄宫是哪颗星', size: 88, seed: 4 },
  { id: '12-1', col: 'year', tag: '紫微斗数｜流年', title: '2027 丁未年\n四化落<em>在哪</em>', sub: '太阴禄 · 天同权 · 天机科 · 巨门忌', pill: '春节（2月6日）起算', dots: true, titleTop: 90, size: 96, seed: 5 },
  { id: '13-1', col: 'classic', tag: '紫微斗数｜原典', title: '无辅弼同行\n则为<em>孤君</em>', sub: '《紫微斗数全书》里的紫微星', pill: '紫微坐命的人为什么累', seed: 6 },
  { id: '14-1', col: 'self', tag: '紫微斗数｜福德宫', title: '福德宫看你\n怎么<em>充电</em>', sub: '十四主星落福德，回血方式各不同', pill: '你靠什么给自己充电', seed: 7 },
];

const G = {
  '08-2': { col: 'money', tag: '紫微斗数｜财帛宫', title: '十四主星 × 财帛宫', desc: '看「怎么赚」；守不守得住看田宅宫', items: [
    ['紫微', '主导带来收入'], ['天机', '靠脑子和信息差'], ['太阳', '越被看见越好赚'], ['武曲', '对钱敏感，重经营'], ['天同', '兴趣人缘，先苦后甜'], ['廉贞', '靠专业和标准'], ['天府', '会守会攒，稳着来'],
    ['太阴', '细水长流'], ['贪狼', '社交才艺，机会多'], ['巨门', '靠嘴和专业吃饭'], ['天相', '信用与协调'], ['天梁', '经验资历，当顾问'], ['七杀', '敢冲敢闯，起伏大'], ['破军', '先投入再回收']],
    tip: '两颗主星合看；空宫借对面福德宫的主星' },
  '10-2': { col: 'dry', tag: '紫微斗数｜十四主星', title: '十四主星 · 性格底色', desc: '看命宫主星；空宫借对面迁移宫', items: [
    ['紫微', '有主见，习惯扛事'], ['天机', '点子多，也想太多'], ['太阳', '热心，喜欢被需要'], ['武曲', '务实果断，话直'], ['天同', '温和随性，会享受'], ['廉贞', '标准高，外冷内热'], ['天府', '稳重，重安全感'],
    ['太阴', '细腻内敛，审美好'], ['贪狼', '好奇心强，有魅力'], ['巨门', '会说，看事情深'], ['天相', '正直，在意评价'], ['天梁', '老成，爱照顾人'], ['七杀', '独立果敢，行动派'], ['破军', '求新求变，敢破敢立']],
    tip: '庙旺落陷、有无四化，表现差别很大，这里只是底色' },
  '11-2': { col: 'money', tag: '紫微斗数｜官禄宫', title: '十四主星 × 官禄宫', desc: '不是能当多大官，是怎么做事最顺手', items: [
    ['紫微', '主导，带团队'], ['天机', '军师，策划研究'], ['太阳', '面向公众'], ['武曲', '执行经营，能自立'], ['天同', '环境舒服才出活'], ['廉贞', '专业标准岗'], ['天府', '平台里的中坚'],
    ['太阴', '细致，偏幕后'], ['贪狼', '斜杠，多线并行'], ['巨门', '教学咨询传媒'], ['天相', '协调与服务'], ['天梁', '专业顾问型'], ['七杀', '开拓，从零到一'], ['破军', '变革，做新项目']],
    tip: '官禄宫与夫妻宫是对宫；空宫借夫妻宫的主星' },
  '14-2': { col: 'self', tag: '紫微斗数｜福德宫', title: '十四主星 × 福德宫', desc: '怎么开心、怎么放松，什么在悄悄消耗你', items: [
    ['紫微', '被尊重就回血'], ['天机', '想通了就轻松'], ['太阳', '被需要，累也不说'], ['武曲', '做成事最解压'], ['天同', '吃喝玩乐最懂享受'], ['廉贞', '独处与审美空间'], ['天府', '秩序给你安全感'],
    ['太阴', '安静小事最治愈'], ['贪狼', '新鲜感与朋友'], ['巨门', '说出来就好了'], ['天相', '身边人和气就舒服'], ['天梁', '照顾别人也操心'], ['七杀', '运动出发接挑战'], ['破军', '换个环境就回血']],
    tip: '福德宫与财帛宫是对宫：花钱的方式，往往也是充电的方式' },
};

const PAGES = [];
for (const [id, p] of Object.entries(G)) PAGES.push([id, D.grid14({ ...p, top: 390, pad: '26px 28px', seed: 9 }, p.items)]);

// 09-2 空宫三步
PAGES.push(['09-2', D.page({ col: 'love', tag: '紫微斗数｜夫妻宫', title: '空宫怎么看', desc: '主星常两两同宫，多数命盘都有空宫', top: 390, seed: 9 }, `
  ${[['一', '借对宫', '夫妻宫对面是官禄宫，借官禄宫的主星来看，力度打个折'],
     ['二', '看辅星', '左辅右弼、文昌文曲、天魁天钺、红鸾天喜，在空宫里更显眼'],
     ['三', '看四化', '有没有生年化禄、化权、化科、化忌落进来']].map(([n, h, t]) => `
  <div class="st"><span class="no">${n}</span><div><b>${h}</b><p>${t}</p></div></div>`).join('')}
  <div class="sep"></div>
  <p class="h3">夫妻宫空宫，感情常有两个特点</p>
  <div class="two"><div><b class="acc">弹性大</b><p>遇到什么样的人，关系就长成什么样，挑人比经营更关键</p></div>
  <div><b class="acc">和事业互相牵动</b><p>借的是官禄宫：工作顺，感情也从容</p></div></div>`,
  `.st{display:flex;align-items:flex-start;padding:18px 0}
   .no{flex:none;width:72px;height:72px;line-height:70px;margin-right:28px;border-radius:50%;text-align:center;background:#A0434F;color:#FBF2E4;font-family:"Noto Serif CJK SC",serif;font-weight:900;font-size:36px}
   .st b{font-family:"Noto Serif CJK SC",serif;font-size:38px;color:#4A3A28}.st p{margin-top:6px;font-size:28px;line-height:1.55;color:#5E4C3A}
   .sep{margin:16px 0 20px;border-top:2px dashed rgba(201,161,91,.45)}
   .h3{font-family:"Noto Serif CJK SC",serif;font-weight:900;font-size:34px;margin-bottom:16px}
   .two{display:grid;grid-template-columns:1fr 1fr;gap:20px}.two>div{padding:20px 22px;border-radius:18px;background:rgba(160,67,79,.08)}
   .two b{font-family:"Noto Serif CJK SC",serif;font-size:32px}.two p{margin-top:8px;font-size:26px;line-height:1.5;color:#5E4C3A}`)]);

// 12-2 流年四化
PAGES.push(['12-2', D.page({ col: 'year', tag: '紫微斗数｜流年', title: '2027 丁未年 · 流年四化', desc: '找到这四颗星在你命盘的哪个宫', top: 390, seed: 9 }, `
  ${[['禄', C.lu, '太阴化禄', '细水长流的收获；和家、女性长辈或伴侣有关的事更顺'],
     ['权', C.quan, '天同化权', '为自己的舒服和情绪争取主动，别一味将就'],
     ['科', C.ke, '天机化科', '想法和规划容易被认可，适合学习、考证、做方案'],
     ['忌', C.ji, '巨门化忌', '沟通多留心，有话说清楚，别让小误会憋成心结']].map(([m, c, h, t]) => `
  <div class="r"><span class="mk" style="background:${c}">${m}</span><div><b>${h}</b><p>${t}</p></div></div>`).join('')}
  <div class="yr"><b>流年命宫在「未」</b><p>命盘里「未」那一格对应的宫，是 2027 年格外在意的方向</p></div>`,
  `.r{display:flex;align-items:center;padding:22px 4px;border-bottom:2px dashed rgba(201,161,91,.35)}
   .r .mk{flex:none;margin-right:30px}.r b{font-family:"Noto Serif CJK SC",serif;font-size:38px}.r p{margin-top:6px;font-size:27px;line-height:1.5;color:#5E4C3A}
   .yr{margin-top:24px;padding:22px 26px;border-radius:18px;background:rgba(168,56,43,.08)}
   .yr b{font-family:"Noto Serif CJK SC",serif;font-size:34px;color:#A8382B}.yr p{margin-top:6px;font-size:27px;color:#5E4C3A}`)]);

// 13-2 原典
PAGES.push(['13-2', D.page({ col: 'classic', tag: '紫微斗数｜原典', title: '紫微的「班底」', desc: '《紫微斗数全书》卷一 · 诸星问答论', top: 380, seed: 9 }, `
  <div class="q"><p>「無輔弼同行則為孤君，雖美玉不足。」</p><p>「以左輔右弼為相，以天相昌曲為從，以魁鉞為傳令。」</p></div>
  <div class="org">
    <div class="king">紫微<small>帝座</small></div>
    <div class="lv"><span>左辅 · 右弼</span><em>相：一起扛事的人</em></div>
    <div class="lv"><span>天相 · 文昌 · 文曲</span><em>从：帮你打理、表达的人</em></div>
    <div class="lv"><span>天魁 · 天钺</span><em>传令：替你牵线的贵人</em></div>
  </div>`,
  `.q{padding:6px 4px 20px;border-bottom:2px dashed rgba(201,161,91,.45)}
   .q p{font-family:"Noto Serif CJK SC",serif;font-weight:900;font-size:34px;line-height:1.7;color:#4A3A28;margin:8px 0}
   .org{margin-top:26px;text-align:center}
   .king{display:inline-block;width:200px;height:200px;padding-top:44px;border-radius:50%;background:#A8382B;color:#FBF2E4;font-family:"Noto Serif CJK SC",serif;font-weight:900;font-size:54px;line-height:1.2;box-shadow:0 0 0 8px #FBF5EA,0 0 0 10px rgba(168,128,63,.4)}
   .king small{display:block;font-size:26px;letter-spacing:6px;font-weight:700}
   .lv{display:flex;justify-content:space-between;align-items:center;margin-top:20px;padding:18px 26px;border-radius:18px;background:rgba(74,58,40,.06)}
   .lv span{font-family:"Noto Serif CJK SC",serif;font-weight:900;font-size:32px;color:#4A3A28}.lv em{font-style:normal;font-size:27px;color:#6B5540}`)]);

(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage({ deviceScaleFactor: 1 });
  await pg.setViewportSize({ width: 1080, height: 1440 });
  const tmp = path.join(OUT, '_tmp.html');
  const jobs = COVERS.map(n => [n.id, D.cover(n)]).concat(PAGES);
  for (const [id, html] of jobs) {
    fs.writeFileSync(tmp, html);
    await pg.goto('file://' + tmp);
    await pg.waitForTimeout(250);
    const over = await pg.evaluate(() => { const b = document.querySelector('.box'); return b ? Math.round(b.getBoundingClientRect().bottom) : 0; });
    await pg.screenshot({ path: path.join(OUT, id + '.jpg'), type: 'jpeg', quality: 92 });
    console.log('rendered', id, over ? `box bottom ${over}` : '');
  }
  fs.unlinkSync(tmp);
  await b.close();
})();
