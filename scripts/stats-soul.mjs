// 命宫主星组合 / 空宫 / 身宫分布统计：node scripts/stats-soul.mjs
// 口径：1970-01-01 至 2009-12-31 每天 × 12 个时辰（早子至亥），按出生时间均匀分布估算，不代表真实人口比例。
// 用 kb/data/安星表.json（已在 3.6 万张 iztro 盘上逐条校验）推算，速度比逐张调用 iztro 快百倍；
// 末尾随机抽 2000 张用 iztro 复核，不一致即报错。输出 kb/data/命宫统计.json 与 src/stats.js。
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { solar2lunar } = require('lunar-lite');
const { astro } = require('iztro');
const T = JSON.parse(fs.readFileSync(new URL('../kb/data/安星表.json', import.meta.url)));
const BR = '子丑寅卯辰巳午未申酉戌亥', ST = '甲乙丙丁戊己庚辛壬癸';
const ORDER = ['紫微', '天机', '太阳', '武曲', '天同', '廉贞', '天府', '太阴', '贪狼', '巨门', '天相', '天梁', '七杀', '破军'];
const PALACES = ['命宫', '兄弟', '夫妻', '子女', '财帛', '疾厄', '迁移', '仆役', '官禄', '田宅', '福德', '父母'];
const pad = n => String(n).padStart(2, '0');

function chart(y, m, d, ti) {
  const l = solar2lunar(`${y}-${pad(m)}-${pad(d)}`);
  let month = l.lunarMonth;
  if (l.isLeap && l.lunarDay > 15) month = month % 12 + 1; // 闰月后半月按下月
  const soulBr = T['命宫_by_月_时'][month + '|' + BR[ti]];
  const bodyBr = T['身宫_by_月_时'][month + '|' + BR[ti]];
  const yStem = ST[((l.lunarYear - 4) % 10 + 10) % 10];
  const yinStem = ST.indexOf(T['寅宫干_by_年干'][yStem]);
  const off = (BR.indexOf(soulBr) - 2 + 12) % 12;
  const soulGz = ST[(yinStem + off) % 10] + soulBr;
  const ju = T['五行局_by_命宫干支'][soulGz];
  const ziwei = T['紫微_by_局_农历日'][ju + '|' + l.lunarDay];
  const pos = T['主星_by_紫微宫'][ziwei];
  const at = br => ORDER.filter(s => pos[s] === br);
  // 宫名：命宫起逆排
  const nameAt = br => PALACES[(BR.indexOf(soulBr) - BR.indexOf(br) + 12) % 12];
  return { soul: at(soulBr), bodyPalace: nameAt(bodyBr), empties: BR.split('').filter(b => !at(b).length).map(nameAt) };
}

const soul = {}, body = {}, emptyBy = {}, emptyCount = {};
let n = 0;
for (let ms = Date.UTC(1970, 0, 1); ms <= Date.UTC(2009, 11, 31); ms += 86400000) {
  const dt = new Date(ms);
  for (let ti = 0; ti < 12; ti++) {
    const c = chart(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate(), ti);
    n++;
    const key = c.soul.length ? c.soul.join('') : '空宫';
    soul[key] = (soul[key] || 0) + 1;
    body[c.bodyPalace] = (body[c.bodyPalace] || 0) + 1;
    c.empties.forEach(p => { emptyBy[p] = (emptyBy[p] || 0) + 1; });
    emptyCount[c.empties.length] = (emptyCount[c.empties.length] || 0) + 1;
  }
}

// iztro 抽样复核
let checked = 0;
for (let i = 0; i < 2000; i++) {
  const ms = Date.UTC(1970, 0, 1) + Math.floor(((i * 7919) % 14610)) * 86400000;
  const dt = new Date(ms), ti = (i * 5) % 12;
  const c = chart(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate(), ti);
  const a = astro.bySolar(`${dt.getUTCFullYear()}-${dt.getUTCMonth() + 1}-${dt.getUTCDate()}`, ti, '女', true, 'zh-CN');
  const s = a.palaces.find(p => p.name === '命宫').majorStars.map(x => x.name).sort((x, y) => ORDER.indexOf(x) - ORDER.indexOf(y));
  const b = a.palaces.find(p => p.isBodyPalace).name;
  if (s.join('') !== c.soul.join('') || b !== c.bodyPalace) { console.error('MISMATCH', dt.toISOString().slice(0, 10), ti, s, c.soul, b, c.bodyPalace); process.exit(1); }
  checked++;
}

const pct = v => Math.round(v / n * 1000) / 10; // 保留 1 位小数
const out = {
  口径: '1970-01-01 至 2009-12-31 每天 × 12 时辰，共 ' + n + ' 张（iztro 默认设置，均匀分布估算）',
  总数: n,
  命宫组合: Object.fromEntries(Object.entries(soul).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, pct(v)])),
  身宫: Object.fromEntries(Object.entries(body).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, pct(v)])),
  各宫空宫率: Object.fromEntries(Object.entries(emptyBy).map(([k, v]) => [k, pct(v)])),
  空宫个数: Object.fromEntries(Object.entries(emptyCount).map(([k, v]) => [k, pct(v)])),
};
fs.writeFileSync(new URL('../kb/data/命宫统计.json', import.meta.url), JSON.stringify(out, null, 1) + '\n');
const totalLabel = (Math.round(n / 1000) / 10) + ' 万';
fs.writeFileSync(new URL('../src/stats.js', import.meta.url),
  '// 命宫主星组合统计（由 scripts/stats-soul.mjs 生成，勿手改）\n' +
  '(function () {\n  window.ZYStats = ' + JSON.stringify({ total: totalLabel, soul: out.命宫组合 }) + ';\n})();\n');
console.log('N', n, '复核', checked, '张一致');
console.log(JSON.stringify(out, null, 1));
