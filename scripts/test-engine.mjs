// 引擎与时间校正的单元校验：node scripts/test-engine.mjs
import { build } from 'esbuild';
import fs from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { astro } = require('iztro');

const out = await build({ entryPoints: ['src/engine.js'], bundle: true, write: false, format: 'iife', target: ['es2017', 'chrome61'], minify: true });
const ctx = { window: {}, console };
vm.createContext(ctx);
vm.runInContext(out.outputFiles[0].text, ctx);
for (const f of ['src/knowledge.js', 'src/timefix.js', 'src/cities.js']) vm.runInContext(fs.readFileSync(f, 'utf8'), ctx);
const { ZYEngine: E, ZYKnowledge: K, ZYTime: T, ZYCities: C } = ctx.window;

let fails = 0, passes = 0;
function ok(cond, msg) { if (cond) passes++; else { fails++; console.error('FAIL:', msg); } }
function near(a, b, tol, msg) { ok(Math.abs(a - b) <= tol, `${msg}: got ${a.toFixed(2)}, want ${b}±${tol}`); }

// ---------- 排盘 ----------
const TABLE = Object.fromEntries(K.SCHOOL.table.map(r => [r[0], r.slice(1)]));
const JU = { '水二局': 2, '木三局': 3, '金四局': 4, '土五局': 5, '火六局': 6 };
const cases = [
  { year: 1990, month: 5, day: 17, timeIndex: 6, gender: '女' },
  { year: 1995, month: 11, day: 3, timeIndex: 0, gender: '男' },
  { year: 1988, month: 9, day: 25, timeIndex: 9, gender: '女' },
  { year: 2000, month: 1, day: 1, timeIndex: 12, gender: '女' },
  { year: 1983, month: 2, day: 12, timeIndex: 3, gender: '男' },
  { year: 1976, month: 8, day: 30, timeIndex: 11, gender: '男' },
];
for (const c of cases) {
  const r = E.compute(c);
  const m = r.mutagens;
  const row = TABLE[r.yearStem];
  ok(row && K.ORDER.every((k, i) => m[k] && m[k].star === row[i]), `${c.year}-${c.month}-${c.day} 四化与 ${r.yearStem} 干四化表一致`);
  const origins = r.palaces.filter(p => p.isOrigin);
  ok(origins.length === 1 && origins[0].stem === r.yearStem && !'子丑'.includes(origins[0].branch), `${c.year} 来因宫唯一且宫干=${r.yearStem}`);
  const soul = r.palaces.find(p => p.isSoul);
  ok(soul.decadal && soul.decadal[0] === JU[r.fiveElementsClass], `${c.year} 命宫大限起于 ${JU[r.fiveElementsClass]}`);
  ok(r.palaces.filter(p => p.isBody).length === 1, `${c.year} 身宫唯一`);
  ok(r.yinYang === ('甲丙戊庚壬'.includes(r.yearStem) ? '阳' : '阴') + c.gender, `${c.year} 阴阳`);
  ok(K.reading('禄', m['禄'].palace) && K.starTrait(m['忌'].star, '忌'), `${c.year} 解读文本齐全`);
  ok(K.ORIGIN[r.originPalace.name], `${c.year} 来因宫解读存在`);
  console.log(`  ${r.solarDate} ${r.time} ${r.chineseDate} ${r.fiveElementsClass} ${r.yinYang} | ` +
    K.ORDER.map(k => `${m[k].star}${k}@${m[k].palace}`).join(' ') + ` | 来因 ${r.originPalace.name} | 命 ${r.soulStars.join('')}`);
}

// 晚子时按次日
{
  const a = E.compute({ year: 1990, month: 5, day: 17, timeIndex: 12, gender: '女' });
  const b = E.compute({ year: 1990, month: 5, day: 18, timeIndex: 0, gender: '女' });
  ok(a.pillars[2] === b.pillars[2] && a.palaces.map(p => p.major.map(s => s.name).join()).join('|') === b.palaces.map(p => p.major.map(s => s.name).join()).join('|'), '晚子时与次日早子时同盘');
}

// 农历输入：与 iztro.byLunar 结果一致
for (const [y, mo, d, leap, ti] of [[1988, 8, 15, false, 9], [1990, 5, 10, true, 3], [2001, 4, 20, true, 6], [1975, 12, 29, false, 1]]) {
  const s = E.lunarToSolar(y, mo, d, leap);
  const r = E.compute({ year: s.year, month: s.month, day: s.day, timeIndex: ti, gender: '女' });
  const ref = astro.byLunar(`${y}-${mo}-${d}`, ti, '女', leap, true, 'zh-CN');
  const norm = d => d.split('-').map(Number).join('-');
  ok(norm(r.solarDate) === norm(ref.solarDate) && r.chineseDate === ref.chineseDate && r.lunarDate === ref.lunarDate, `农历 ${y}-${leap ? '闰' : ''}${mo}-${d} 与 byLunar 一致 (${r.solarDate} vs ${ref.solarDate})`);
  ok(!s.leapIgnored, `农历 ${y} 闰${mo} 存在`);
}
ok(E.lunarToSolar(1991, 5, 10, true).leapIgnored === true, '1991 无闰五月 → 提示');
{
  // 找一个小月（29 天）检查农历三十会被拒绝
  let threw = 0, okc = 0;
  for (let mo = 1; mo <= 12; mo++) {
    try { E.lunarToSolar(1990, mo, 30, false); okc++; } catch (e) { threw++; }
  }
  ok(threw > 0 && okc > 0, `1990 年大小月：${okc} 个大月、${threw} 个小月`);
}

// ---------- 时间校正 ----------
for (let h = 0; h < 24; h++) {
  const want = h === 0 ? 0 : h === 23 ? 12 : Math.floor((h + 1) / 2);
  ok(T.timeIndexOf(h) === want, `时辰映射 ${h} 时`);
}
ok(T.isDst(1988, 7, 1, 14), '1988-07-01 夏令时');
ok(!T.isDst(1986, 5, 4, 1), '1986-05-04 01 时尚未开始');
ok(T.isDst(1986, 5, 4, 3), '1986-05-04 03 时已开始');
ok(T.isDst(1991, 9, 15, 1), '1991-09-15 01 时仍按夏令时');
ok(!T.isDst(1991, 9, 15, 3), '1991-09-15 03 时已结束');
ok(!T.isDst(1985, 7, 1, 12) && !T.isDst(1992, 7, 1, 12), '1985 / 1992 无夏令时');
ok(!T.isDst(1989, 4, 15, 12) && T.isDst(1989, 4, 16, 12) && T.isDst(1989, 9, 16, 12) && !T.isDst(1989, 9, 18, 12), '1989 起止日');

// 均时差：与天文年历近似值比较（±1.5 分）
near(T.equationOfTime(2001, 2, 11), -14.2, 1.5, '均时差 2/11');
near(T.equationOfTime(2001, 5, 14), 3.7, 1.5, '均时差 5/14');
near(T.equationOfTime(2001, 7, 26), -6.5, 1.5, '均时差 7/26');
near(T.equationOfTime(2001, 11, 3), 16.4, 1.5, '均时差 11/3');

{
  const f = T.correct({ y: 1988, m: 7, d: 1, hh: 14, mm: 30, lon: null, mainland: true });
  ok(f.dst && f.hh === 13 && f.mm === 30 && f.timeIndex === 7, '1988 夏令时 14:30 → 13:30 未时');
}
{
  const f = T.correct({ y: 2000, m: 1, d: 1, hh: 0, mm: 30, lon: 87.62, place: '乌鲁木齐', mainland: true });
  ok(f.y === 1999 && f.m === 12 && f.d === 31 && f.timeIndex === 11, `乌鲁木齐 2000-01-01 00:30 → 前一日亥时 (${f.y}-${f.m}-${f.d} ${f.hh}:${f.mm})`);
}
{
  const f = T.correct({ y: 1995, m: 6, d: 1, hh: 12, mm: 0, lon: 121.47, place: '上海', mainland: true });
  ok(f.timeIndex === 6 && f.hh === 12 && f.mm >= 6 && f.mm <= 10, `上海 6/1 12:00 → 约 12:08 午时 (${f.hh}:${f.mm})`);
}
{
  const f = T.correct({ y: 1995, m: 6, d: 1, hh: 10, mm: 0, lon: 87.62, place: '乌鲁木齐', xinjiangTime: true, mainland: true });
  ok(f.timeIndex === 5, `新疆时间 10:00 → 北京时间 12:00 → 真太阳时约 09:53 巳时 (${f.hh}:${f.mm})`);
}
{
  const f = T.correct({ y: 1988, m: 7, d: 1, hh: 14, mm: 30, lon: 114.17, place: '香港', mainland: false });
  ok(!f.dst, '港澳台不套用大陆夏令时');
}
ok(C.every(p => p.cities.every(c => c.lon > 73 && c.lon < 135.1)), '城市经度在中国范围内');

console.log(`\n${passes} passed, ${fails} failed`);
process.exitCode = fails ? 1 : 0;
