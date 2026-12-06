// 第三批笔记配图：node notes/batch3/render.cjs [id ...]
// 七篇七种画风（冷知识卡片 / 心理测试四宫格 / 手帐 / 深色数据 / 大字报 / 线装书 / 卡片拼贴），见 docs/视觉规范.md
const path = require('path');
const { renderAll } = require('../render-lib.cjs');
const quote = require('../styles/quote.cjs');
const pick4 = require('../styles/pick4.cjs');
const journal = require('../styles/journal.cjs');
const data = require('../styles/data.cjs');
const bigtext = require('../styles/bigtext.cjs');
const xz = require('../styles/xianzhuang.cjs');
const collage = require('../styles/collage.cjs');
const { F, doc, svg, roughLine, roughEllipse } = require('../kit.cjs');

const JOBS = [];

// 15 身宫 · 冷知识卡片
JOBS.push(['15-1', quote.cover({
  series: '紫微冷知识', no: '#01', size: 112,
  quote: '身宫只会落在<br>这 <span class="mk">6 个宫</span>里',
  chips: [['命宫', '子 · 午时'], ['福德', '丑 · 未时'], ['官禄', '寅 · 申时'], ['迁移', '卯 · 酉时'], ['财帛', '辰 · 戌时'], ['夫妻', '巳 · 亥时']],
  sub: '落在哪一个，只看你出生的时辰',
})]);
{
  const rows = [['子 · 午', '23–1 点　11–13 点', '命宫', '先天后天是一回事'], ['丑 · 未', '1–3 点　13–15 点', '福德', '越往后越重视内心满足'], ['寅 · 申', '3–5 点　15–17 点', '官禄', '工作是后天最用力的地方'],
    ['卯 · 酉', '5–7 点　17–19 点', '迁移', '舞台在外，换环境塑造你'], ['辰 · 戌', '7–9 点　19–21 点', '财帛', '赚钱方式就是证明自己'], ['巳 · 亥', '9–11 点　21–23 点', '夫妻', '伴侣对你的影响越来越深']];
  const table = rows.map(([h, t, p, d]) => `<div style="display:flex;align-items:center;height:118px;border-top:2px solid #E6EAF0">
    <div style="flex:none;width:250px"><p style="font-family:${F.serif};font-weight:700;font-size:44px">${h} 时</p><p style="margin-top:4px;font-size:23px;color:#8C95A3">${t}</p></div>
    <span style="flex:none;width:56px;font-size:34px;color:#B5BDC9">→</span>
    <span style="flex:none;width:120px;height:66px;line-height:66px;border-radius:16px;background:#E4ECF5;color:#2D5B83;text-align:center;font-family:${F.serif};font-weight:700;font-size:40px">${p}</span>
    <p style="margin-left:26px;font-size:28px;line-height:1.4;color:#3A4150">${d}</p></div>`).join('');
  JOBS.push(['15-2', quote.page({ series: '紫微冷知识', no: '#01', title: '看时辰，找身宫', desc: '身宫落在哪个宫，只由出生时辰决定' }, `
    <div style="margin-top:34px;border-bottom:2px solid #E6EAF0">${table}</div>
    <p style="margin-top:26px;font-size:26px;line-height:1.6;color:#5A6372">※ 兄弟、子女、疾厄、交友、田宅、父母，身宫永远不会落进去<br>※ 出生时间卡在时辰交界，或 1986–1991 年夏天出生（夏令时），身宫可能差一格</p>`)]);
}

// 16 凭第一感觉选一张 · 心理测试四宫格
JOBS.push(['16-1', pick4.cover({ kicker: '紫微斗数 · 小测试', title1: '凭第一感觉', title2: '选一张', sub: '看你是哪一类主星', hint: '答案在下一张 →' })]);
JOBS.push(['16-2', pick4.reveal({
  title: '你选的是……', desc: '十四主星常被分成四组，每组的性格底色很不一样', tile: 170,
  rows: [
    { group: '紫府廉武相', stars: '紫微 · 天府 · 廉贞 · 武曲 · 天相', text: '想把局面稳稳握在手里，重秩序、讲规矩' },
    { group: '杀破狼', stars: '七杀 · 破军 · 贪狼', text: '不喜欢一成不变，越有挑战越来劲' },
    { group: '机月同梁', stars: '天机 · 太阴 · 天同 · 天梁', text: '心思细、重感受，擅长出主意和照顾人' },
    { group: '巨日', stars: '太阳 · 巨门', text: '想表达、想被看见，愿意把知道的说出来' },
  ],
  note: '凭感觉选的，往往是你<b>想成为</b>的样子；命宫主星，才是你<b>本来</b>的底色。<br>用笔记里的小工具排一下，看看两个是不是同一组。<br><span style="color:#C8442E;font-weight:700">评论区报：选了几号 + 命宫主星</span>',
})]);

// 17 财帛宫空宫 · 手帐（空宫系列 2/12）
{
  const J = { tape: '#F2C46D', tape2: '#F8DDA1', hl: 'rgba(242,196,109,.55)' };
  const box = (x, y, label, inner, dashed) => `<div class="abs" style="left:${x}px;top:${y}px;width:300px;height:230px;border:4px ${dashed ? 'dashed' : 'solid'} #3A2E2A;border-radius:10px;background:${dashed ? 'rgba(255,255,255,.4)' : 'rgba(255,255,255,.75)'};font-family:${F.wk};text-align:center">
    <p style="margin-top:20px;font-size:40px;font-weight:700">${label}</p>${inner}</div>`;
  const diagram = box(110, 730, '财帛宫', `<p style="font-size:96px;color:rgba(176,106,18,.38);line-height:1.2">空</p>`, true)
    + box(670, 730, '福德宫', `<p style="margin-top:22px;font-size:40px;color:#B06A12">★ 主星</p>`, false)
    + svg(roughLine([[700, 720], [640, 672], [540, 652], [440, 672], [395, 720]], { color: '#B06A12', w: 6, seed: 31 })
      + roughLine([[372, 692], [395, 725], [428, 708]], { color: '#B06A12', w: 6, seed: 32 }))
    + `<p class="abs" style="left:452px;top:596px;font-family:${F.wk};font-size:36px;color:#B06A12;transform:rotate(-3deg)">借过来看</p>`
    + `<div class="abs" style="left:110px;top:1020px;font-family:${F.wk};font-size:38px;line-height:1.75;color:#3A2E2A">
        <p>① 借对宫</p><p>② 看辅星</p><p>③ 看四化</p></div>`;
  JOBS.push(['17-1', journal.cover(Object.assign({}, J, {
    kicker: '紫微斗数 · 空宫 2/12', size: 140,
    title: '财帛宫<span class="hl">空宫</span>，<br>没财运吗？',
    diagram, stickyTop: 1000,
    sticky: `<p style="font-size:34px">先说结论：</p><p style="font-size:78px;font-weight:700;color:#B06A12;line-height:1.3">不是。</p>
      <p style="font-size:28px;line-height:1.5;margin-top:8px;color:#6B5540">财帛宫空宫的人<br>每 6 个里就有 1 个</p>`,
  }))]);
  const step = (n, h, t, seed) => `<div style="display:flex;align-items:flex-start;margin-top:30px">
    <div style="position:relative;flex:none;width:92px;height:92px;margin-right:26px">${svg(roughEllipse(46, 46, 38, 36, { color: '#B06A12', w: 5, seed }), { w: 92, h: 92 })}
      <span class="abs" style="left:0;right:0;top:12px;text-align:center;font-size:52px;font-weight:700;color:#B06A12">${n}</span></div>
    <div><p style="font-size:46px;font-weight:700">${h}</p><p style="margin-top:8px;font-size:31px;line-height:1.55;color:#5E4C3A">${t}</p></div></div>`;
  JOBS.push(['17-2', journal.page(Object.assign({}, J, { ink: '#B06A12', title: '财帛宫空宫怎么看', desc: '没有主星，就借对面福德宫的主星来看' }), `
    ${step(1, '借对宫', '把福德宫的主星借过来看，力度打个折', 41)}
    ${step(2, '看辅星', '禄存、天马、左辅右弼、文昌文曲、天魁天钺，<br>在空宫里作用更明显', 42)}
    ${step(3, '看四化', '有没有生年化禄、化权、化科、化忌落进来', 43)}
    <p style="margin-top:50px;font-size:42px;font-weight:700"><span class="hl">财帛宫空宫，赚钱常有两个特点</span></p>
    <div style="display:flex;margin-top:40px">
      <div class="sticky" style="position:relative;flex:1;margin-right:40px;transform:rotate(-2deg);background:#FBE3B5"><p style="font-size:40px;font-weight:700">钱和心情绑在一起</p><p style="margin-top:12px;font-size:29px;line-height:1.55">借的是福德宫。做顺心的事，钱来得顺；心一乱，花钱也跟着乱。</p></div>
      <div class="sticky" style="position:relative;flex:1;transform:rotate(2.5deg);background:#D3E6D2"><p style="font-size:40px;font-weight:700">赚钱路子更灵活</p><p style="margin-top:12px;font-size:29px;line-height:1.55">方向没被一颗星定死，合作的人和环境影响更大，适合多试几条路。</p></div>
    </div>
    <p style="margin-top:40px;font-size:26px;color:#8C7458">※ 财帛宫和命宫、官禄宫是三合，空宫时这两宫的主星也一起看</p>`)]);
}

// 18 17 万张命盘 · 深色数据
JOBS.push(['18-1', data.cover({
  kicker: '175,320 张命盘 · 统计', big: '16.5%', title: '命宫空宫的人<br>最多', sub: '差不多每 6 个人就有 1 个',
  mini: [['命宫空宫', '16.5%', 560, true], ['单星坐命', '各约 4.2%', 143], ['两星同坐', '各约 1.4%', 48]],
  foot: '口径：1970–2009 年每天 × 12 个时辰，按每个时辰出生人数相同估算 · 仅作参考',
})]);
JOBS.push(['18-2', data.chart({
  title: '你的命宫是哪一种？', desc: '175,320 张命盘，「单独坐命」和「两星同坐」分开统计', max: 16.5, barW: 600,
  groups: [
    { first: true, caption: '没有主星', rows: [['空宫', 16.5, null, true]] },
    { caption: '单星坐命 · 这 11 颗几乎一样多', rows: [['天同', 4.3], ['天梁', 4.3], ['太阳', 4.3], ['巨门', 4.3], ['破军', 4.2], ['七杀', 4.2], ['贪狼', 4.2], ['天府', 4.2], ['天相', 4.2], ['天机', 4.1], ['太阴', 4.1]] },
    { caption: '只在两个位置独坐', rows: [['武曲', 1.5], ['廉贞', 1.4], ['紫微', 1.3]] },
    { caption: '两星同坐 · 共 24 种（紫府、紫贪、武贪、机阴、同梁……）', rows: [['每一种', 1.4, '1.3–1.5%']] },
  ],
  stackTitle: '一张盘有几个空宫', stack: [['0 个', 17.6], ['2 个', 66.1], ['4 个', 16.3]], stackNote: '空宫的个数永远是双数',
  foot: '按每个时辰出生人数相同估算 · 仅作参考',
})]);

// 19 天机坐命 · 大字报
JOBS.push(['19-1', bigtext.cover({
  lines: ['为什么', `${bigtext.circled('天机', 284, 150)}坐命的人`, '主意最多，', '却最难<span class="mk">做决定</span>'], size: 140, top: 250,
  sub: '古书说它「作事有操略，稟性最高明」', subSize: 44,
  note: '3 个原因<br>3 个办法', noteX: 730, noteY: 1150,
})]);
{
  const RED = bigtext.RED;
  const sec = (t) => `<p style="margin-top:40px;padding-bottom:10px;border-bottom:4px solid #1D1B19;font-weight:900;font-size:44px;letter-spacing:2px">${t}</p>`;
  const num = (items) => items.map(([k, v], i) => `<div style="display:flex;align-items:baseline;margin-top:16px">
    <span style="flex:none;width:64px;font-family:${F.mono};font-weight:700;font-size:32px;color:${RED}">${String(i + 1).padStart(2, '0')}</span>
    <p style="font-size:31px;line-height:1.5"><b style="font-weight:900">${k}</b>${v}</p></div>`).join('');
  const combos = [['天机太阴', '寅申', '心更细，想得更多，情绪往里收'], ['天机巨门', '卯酉', '爱追问，凡事要问个为什么'], ['天机天梁', '辰戌', '爱给建议，也爱替别人操心'], ['天机独坐', '子午 丑未 巳亥', '点子最多，节奏变得也快']]
    .map(([k, w, v]) => `<div style="display:flex;align-items:baseline;margin-top:14px"><b style="flex:none;width:170px;font-weight:900;font-size:33px">${k}</b>
      <span style="flex:none;width:210px;font-family:${F.mono};font-size:24px;color:#6E6760">${w}</span><p style="font-size:30px">${v}</p></div>`).join('');
  const css = `body{background:#FAF8F3;color:#1D1B19}.mk{background:linear-gradient(transparent 50%,#FFE14D 50%,#FFE14D 90%,transparent 90%);padding:0 6px}`;
  JOBS.push(['19-2', doc(css, `
    <div class="abs fit" style="left:76px;right:76px;top:70px;bottom:96px">
      <div style="display:flex;justify-content:space-between;align-items:flex-end;padding-bottom:16px;border-bottom:8px solid #1D1B19">
        <h2 style="font-weight:900;font-size:64px;letter-spacing:2px">天机坐命：<span class="mk">主意多，难拍板</span></h2></div>
      ${sec('为什么难做决定')}
      ${num([['想得快，选项就多。', '每条路的好处和风险都看得见，哪条都舍不得放'], ['对变化敏感。', '刚定下来，一有新消息又想再改改'], ['替别人想不用担后果。', '轮到自己，顾虑一下就多了']])}
      ${sec('跟谁同宫，不太一样')}
      ${combos}
      <p style="margin-top:16px;font-size:26px;color:#6E6760">※ 戊年出生（如 1978、1988、1998、2008，以春节为界）天机化忌，想太多会更明显</p>
      ${sec('可以试试')}
      ${num([['定个截止时间，', '到点就选'], ['先做最小的一步，', '边做边调，比一直想快得多'], ['找个敢拍板的朋友，', '你出方案，他帮你选']])}
    </div>
    <p class="abs" style="left:76px;bottom:44px;font-size:22px;letter-spacing:3px;color:#9A938B">@知予说 · 笔记里挂了排盘小工具 · 仅作性格倾向参考</p>`)]);
}

// 20 红楼梦 · 线装书
JOBS.push(['20-1', xz.cover({
  title: '十四主星', sub: '各像《红楼梦》里的谁',
  names: ['贾母　黛玉　宝钗', '熙凤　探春　湘云', '妙玉　晴雯　平儿'],
  hint: '十四个人<br>你是哪一个 →',
})]);
JOBS.push(['20-2', xz.page({
  title: '十四主星 · 红楼人物谱', desc: '按性格对的，纯属好玩',
  rows: [['紫微', '贾母', '一家之主，大事最后都要她点头'], ['天机', '香菱', '学诗学到茶饭不思，梦里都在琢磨'], ['太阳', '贾宝玉', '对每个人都热心，喜欢被需要'], ['武曲', '鸳鸯', '管着贾母的箱笼，说不嫁就不嫁'],
    ['天同', '史湘云', '心大随性，醉卧芍药花下'], ['廉贞', '妙玉', '标准极高，外冷内热'], ['天府', '薛宝钗', '稳重周全，事事打点妥当'], ['太阴', '林黛玉', '心思细，敏感，审美一流'],
    ['贪狼', '薛宝琴', '走过很多地方，见识广、才艺好'], ['巨门', '王熙凤', '全府最会说话，看人一眼到底'], ['天相', '平儿', '夹在中间协调各方，正直体面'], ['天梁', '李纨', '诗社社长，老成持重，照看姐妹'],
    ['七杀', '探春', '敢改旧规矩：「我但凡是个男人」'], ['破军', '晴雯', '撕扇子图个痛快，敢破规矩']],
  note: '一个人不会只有一颗星，命宫、身宫、三方四正放在一起看才完整。<br>你的命宫主星对上的是谁？',
})]);

// 21 2027 年度关键词 · 卡片拼贴
JOBS.push(['21-1', collage.cover({
  year: '2027', title: '年度关键词', sub: '按命宫主星，领一个',
  cards: [[84, 730, -6, '紫微', '放手'], [392, 712, 4, '天机', '落地'], [700, 748, -3, '武曲', '柔软'], [110, 990, 5, '廉贞', '松弛'], [420, 1010, -4, '贪狼', '专注']],
  ask: [724, 980, 4],
})]);
JOBS.push(['21-2', collage.grid({
  title: '十四主星 · 年度关键词', year: '2027', desc: '不是运势，是照着每颗星的性格，给的一个小提醒',
  items: [['紫微', '放手', '有些事交给别人也能做好'], ['天机', '落地', '想好的，先做一件'], ['太阳', '留白', '给自己留点时间'], ['武曲', '柔软', '话也可以说得软一点'], ['天同', '开始', '先开个头，不用等准备好'],
    ['廉贞', '松弛', '标准降一格，会轻松很多'], ['天府', '尝鲜', '试一件没做过的事'], ['太阴', '说出来', '心里的话别只放在心里'], ['贪狼', '专注', '兴趣再多，挑一件做深'], ['巨门', '相信', '先选择相信一次'],
    ['天相', '做主', '别总等别人的意见'], ['天梁', '轻装', '少替别人操点心'], ['七杀', '慢一点', '停下来也是在攒力气'], ['破军', '留住', '留住一样重要的东西']],
  note: '命宫两颗主星：两个词都是你的；命宫空宫：看对面迁移宫的主星。',
})]);

const only = process.argv.slice(2);
renderAll(JOBS, path.join(__dirname, 'img'), only.length ? only : null).catch(e => { console.error(e); process.exit(1); });
