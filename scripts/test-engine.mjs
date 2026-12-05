// 用 node 直接校验引擎输出（构建前的快速检查）
import { build } from 'esbuild';
import fs from 'node:fs';
import vm from 'node:vm';

const out = await build({ entryPoints: ['src/engine.js'], bundle: true, write: false, format: 'iife', target: ['es2017', 'chrome61'], minify: true });
const code = out.outputFiles[0].text;
const ctx = { window: {}, console };
vm.createContext(ctx);
vm.runInContext(code, ctx);
const cases = [
  { calendar: 'solar', year: 1990, month: 5, day: 17, timeIndex: 6, gender: '女' },
  { calendar: 'solar', year: 1995, month: 11, day: 3, timeIndex: 0, gender: '男' },
  { calendar: 'lunar', year: 1988, month: 8, day: 15, isLeap: false, timeIndex: 9, gender: '女' },
  { calendar: 'solar', year: 2000, month: 1, day: 1, timeIndex: 12, gender: '女' },
];
for (const c of cases) {
  const r = ctx.window.ZYEngine.compute(c);
  const m = r.mutagens;
  console.log(r.solarDate, r.lunarDate, r.chineseDate, r.time, r.fiveElementsClass,
    '禄', m['禄'] && m['禄'].star + '@' + m['禄'].palace,
    '权', m['权'] && m['权'].star + '@' + m['权'].palace,
    '科', m['科'] && m['科'].star + '@' + m['科'].palace,
    '忌', m['忌'] && m['忌'].star + '@' + m['忌'].palace,
    '命宫主星', r.soulStars.join('') + (r.soulBorrowed ? '(借)' : ''));
  if (Object.keys(m).length !== 4) { console.error('FAIL: missing mutagen'); process.exitCode = 1; }
}
console.log('bundle bytes', code.length, 'eval?', /\beval\(/.test(code), 'newFunction?', /new Function\(|Function\(\s*["']/.test(code));
