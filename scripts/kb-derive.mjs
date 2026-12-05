// 从 iztro 实际排盘结果反推安星规则，生成可核验的数据表：node scripts/kb-derive.mjs
// 输出 kb/data/安星表.json 与 kb/安星法.md。每条规则都在全部样本上做一致性校验，冲突即报错。
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { astro } = require('iztro');
const BR = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
const ST = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
const TIME = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
const MAJ = ['紫微', '天机', '太阳', '武曲', '天同', '廉贞', '天府', '太阴', '贪狼', '巨门', '天相', '天梁', '七杀', '破军'];

const rules = {};
let conflicts = 0;
function put(table, key, val) {
  rules[table] = rules[table] || {};
  const t = rules[table];
  const v = JSON.stringify(val);
  if (t[key] === undefined) t[key] = v;
  else if (t[key] !== v) { conflicts++; if (conflicts < 20) console.error('CONFLICT', table, key, t[key], v); }
}

let n = 0;
const start = Date.UTC(1940, 0, 1), end = Date.UTC(2030, 11, 31);
for (let ms = start; ms <= end; ms += 86400000 * 11) {
  const d = new Date(ms);
  const ds = `${d.getUTCFullYear()}-${d.getUTCMonth() + 1}-${d.getUTCDate()}`;
  for (let ti = 0; ti < 12; ti++) {
    const gender = (n % 2) ? '男' : '女';
    const a = astro.bySolar(ds, ti, gender, true, 'zh-CN');
    n++;
    const { lunarMonth, lunarDay, isLeap } = a.rawDates.lunarDate;
    const [ys, yb] = a.rawDates.chineseDate.yearly;
    const pos = {};
    for (const p of a.palaces) for (const s of [...p.majorStars, ...p.minorStars, ...p.adjectiveStars]) pos[s.name] = p.earthlyBranch;
    const soul = a.palaces.find(p => p.name === '命宫');
    const body = a.palaces.find(p => p.isBodyPalace);
    put('五行局_by_命宫干支', soul.heavenlyStem + soul.earthlyBranch, a.fiveElementsClass);
    put('紫微_by_局_农历日', a.fiveElementsClass + '|' + lunarDay, pos['紫微']);
    put('主星_by_紫微宫', pos['紫微'], Object.fromEntries(MAJ.map(s => [s, pos[s]])));
    for (const s of ['禄存', '擎羊', '陀罗', '天魁', '天钺']) put(s + '_by_年干', ys, pos[s]);
    for (const s of ['天马', '红鸾', '天喜']) put(s + '_by_年支', yb, pos[s]);
    for (const s of ['文昌', '文曲', '地空', '地劫']) put(s + '_by_时', TIME[ti], pos[s]);
    for (const s of ['火星', '铃星']) put(s + '_by_年支_时', yb + '|' + TIME[ti], pos[s]);
    if (!isLeap) {
      for (const s of ['左辅', '右弼']) put(s + '_by_月', lunarMonth, pos[s]);
      put('命宫_by_月_时', lunarMonth + '|' + TIME[ti], soul.earthlyBranch);
      put('身宫_by_月_时', lunarMonth + '|' + TIME[ti], body.earthlyBranch);
    }
    put('寅宫干_by_年干', ys, a.palaces.find(p => p.earthlyBranch === '寅').heavenlyStem);
    // 大限方向
    const yang = '甲丙戊庚壬'.includes(ys);
    const next = a.palaces.find(p => p.decadal.range[0] === soul.decadal.range[1] + 1);
    const dir = (BR.indexOf(next.earthlyBranch) - BR.indexOf(soul.earthlyBranch) + 12) % 12 === 1 ? '顺' : '逆';
    put('大限方向', (yang ? '阳' : '阴') + gender, dir);
    put('大限起岁_by_局', a.fiveElementsClass, soul.decadal.range[0]);
  }
}
if (conflicts) { console.error(`${conflicts} conflicts`); process.exit(1); }
const out = Object.fromEntries(Object.entries(rules).map(([k, t]) => [k, Object.fromEntries(Object.entries(t).map(([kk, v]) => [kk, JSON.parse(v)]))]));
// 星曜庙旺（iztro 数据，索引 0 = 寅）
const { STARS_INFO } = require('iztro/lib/data/stars.js');
const zh = require('iztro/lib/i18n/locales/zh-CN/index.js').default;
const BRI = { miao: '庙', wang: '旺', de: '得', li: '利', ping: '平', bu: '不', xian: '陷', '': '' };
out['庙旺利陷'] = Object.fromEntries(Object.entries(STARS_INFO).map(([k, v]) => [zh[k], { 五行: v.fiveElements, 阴阳: v.yinYang, 亮度: Object.fromEntries(BR.map((b, i) => [b, BRI[v.brightness[(i - 2 + 12) % 12]] || ''])) }]));
const { heavenlyStems } = require('iztro/lib/data/heavenlyStems.js');
out['天干'] = Object.fromEntries(Object.values(heavenlyStems).map((v, i) => [ST[i], { 阴阳: v.yinYang, 五行: v.fiveElements, 四化: v.mutagen.map(m => zh[m]) }]));
out._meta = { 样本数: n, 生成: 'scripts/kb-derive.mjs', 依据: 'iztro ' + require('iztro/package.json').version + '（MIT）实际排盘结果，逐条一致性校验无冲突' };
fs.mkdirSync('kb/data', { recursive: true });
fs.writeFileSync('kb/data/安星表.json', JSON.stringify(out, null, 1));
console.log('samples', n, 'tables', Object.keys(out).length);
for (const [k, t] of Object.entries(out)) if (k !== '_meta') console.log(k, Object.keys(t).length);

// ---------- 可读版 ----------
const L = [];
const md = s => L.push(s);
md('# 安星法（数据表）\n');
md(`> 由 \`scripts/kb-derive.mjs\` 从 ${n} 个实际排盘样本反推并逐条校验生成（iztro MIT），与本账号小工具同一口径。\n`);
md('## 1. 起命宫、身宫（农历月 × 时辰）\n');
md('| 月＼时 | ' + TIME.join(' | ') + ' |'); md('|' + '---|'.repeat(13));
for (let m = 1; m <= 12; m++) md(`| ${m}月 | ` + TIME.map(t => out['命宫_by_月_时'][m + '|' + t] + '/' + out['身宫_by_月_时'][m + '|' + t]).join(' | ') + ' |');
md('\n格中为「命宫/身宫」所在地支。口诀：寅起正月顺数至生月，再从生月宫起子时，逆数到生时为命宫、顺数到生时为身宫。\n');
md('## 2. 定十二宫天干（五虎遁，寅宫起）\n');
md('| 年干 | ' + ST.join(' | ') + ' |'); md('|' + '---|'.repeat(11));
md('| 寅宫干 | ' + ST.map(s => out['寅宫干_by_年干'][s]).join(' | ') + ' |');
md('\n寅宫起该干，顺排至丑；子、丑两宫与寅、卯同干，故来因宫不取子丑。\n');
md('## 3. 五行局（命宫干支纳音）\n');
const ju = out['五行局_by_命宫干支'];
md('| 命宫 | 五行局 |'); md('|---|---|');
for (const s of ST) for (const b of BR) if (ju[s + b]) md(`| ${s}${b} | ${ju[s + b]} |`);
md('\n## 4. 起紫微（五行局 × 农历日）\n');
const JUS = ['水二局', '木三局', '金四局', '土五局', '火六局'];
md('| 日 | ' + JUS.join(' | ') + ' |'); md('|' + '---|'.repeat(6));
for (let d = 1; d <= 30; d++) md(`| ${d} | ` + JUS.map(j => out['紫微_by_局_农历日'][j + '|' + d] || '').join(' | ') + ' |');
md('\n## 5. 十四主星排布（由紫微所在宫决定）\n');
md('| 紫微在 | ' + MAJ.slice(1).join(' | ') + ' |'); md('|' + '---|'.repeat(14));
for (const b of BR) { const r = out['主星_by_紫微宫'][b]; if (r) md(`| ${b} | ` + MAJ.slice(1).map(s => r[s]).join(' | ') + ' |'); }
md('\n紫微星系（紫微、天机、太阳、武曲、天同、廉贞）逆布；天府与紫微以寅申为轴对称，天府星系（天府、太阴、贪狼、巨门、天相、天梁、七杀、破军）顺布。\n');
md('## 6. 年干系诸星\n');
md('| 年干 | 禄存 | 擎羊 | 陀罗 | 天魁 | 天钺 | 化禄 | 化权 | 化科 | 化忌 |'); md('|' + '---|'.repeat(10));
for (const s of ST) md(`| ${s} | ${out['禄存_by_年干'][s]} | ${out['擎羊_by_年干'][s]} | ${out['陀罗_by_年干'][s]} | ${out['天魁_by_年干'][s]} | ${out['天钺_by_年干'][s]} | ${out['天干'][s].四化.join(' | ')} |`);
md('\n## 7. 年支系诸星\n');
md('| 年支 | 天马 | 红鸾 | 天喜 |'); md('|---|---|---|---|');
for (const b of BR) md(`| ${b} | ${out['天马_by_年支'][b]} | ${out['红鸾_by_年支'][b]} | ${out['天喜_by_年支'][b]} |`);
md('\n## 8. 时系诸星\n');
md('| 时 | 文昌 | 文曲 | 地空 | 地劫 |'); md('|---|---|---|---|---|');
for (const t of TIME) md(`| ${t} | ${out['文昌_by_时'][t]} | ${out['文曲_by_时'][t]} | ${out['地空_by_时'][t]} | ${out['地劫_by_时'][t]} |`);
md('\n## 9. 月系诸星\n');
md('| 月 | 左辅 | 右弼 |'); md('|---|---|---|');
for (let m = 1; m <= 12; m++) md(`| ${m} | ${out['左辅_by_月'][m]} | ${out['右弼_by_月'][m]} |`);
md('\n## 10. 火星、铃星（年支 × 时）\n');
md('| 年支＼时 | ' + TIME.join(' | ') + ' |'); md('|' + '---|'.repeat(13));
for (const b of BR) md(`| ${b} | ` + TIME.map(t => out['火星_by_年支_时'][b + '|' + t] + '/' + out['铃星_by_年支_时'][b + '|' + t]).join(' | ') + ' |');
md('\n格中为「火星/铃星」。\n');
md('## 11. 大限\n');
md('- 起运岁数 = 五行局数：' + JUS.map(j => `${j} ${out['大限起岁_by_局'][j]} 岁`).join('，'));
md('- 方向：' + Object.entries(out['大限方向']).map(([k, v]) => `${k}${v}行`).join('，') + '。每限十年，命宫为第一限。\n');
md('## 12. 星曜庙旺利陷\n');
// 五行取通行说法（iztro 对部分辅煞星不带五行）
const WX = { 紫微: '阴土', 天机: '阴木', 太阳: '阳火', 武曲: '阴金', 天同: '阳水', 廉贞: '阴火', 天府: '阳土', 太阴: '阴水', 贪狼: '阳木（体属水）', 巨门: '阴水（一说阴土）', 天相: '阳水', 天梁: '阳土', 七杀: '阴金（一说阴火）', 破军: '阴水', 文昌: '阳金', 文曲: '阴水', 火星: '阳火', 铃星: '阴火', 擎羊: '阳金', 陀罗: '阴金' };
md('| 星 | 五行（通行） | ' + BR.join(' | ') + ' |'); md('|' + '---|'.repeat(14));
for (const [s, v] of Object.entries(out['庙旺利陷'])) md(`| ${s} | ${WX[s] || ''} | ` + BR.map(b => v.亮度[b] || '—').join(' | ') + ' |');
md('\n「—」表示该星不会落入此宫（擎羊、陀罗夹禄存：擎羊不入寅申巳亥，陀罗不入子午卯酉）。五行为通行说法，各书偶有出入。');
md('\n庙旺利陷各派表格略有出入，此表采 iztro 默认（与全书系表格大体一致）；解读时作为「发挥是否顺手」的参考，不作吉凶断语。\n');
fs.writeFileSync('kb/安星法.md', L.join('\n') + '\n');
console.log('wrote kb/安星法.md');
