// 《时间》 — 确定性的粒子片。window.renderAt(t) 画出第 t 秒那一帧。引擎沿用《生命》（两万个金色粒子连续变形 + 文字层）。
import * as THREE from 'three';
import { TEXT, bar, beat, PER, B0, DUR, DROPS, FILLS, energy } from './script.js';

// ---------------------------------------------------------------- utils
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const frac = (x) => x - Math.floor(x);
const TAU = Math.PI * 2;
const E = {
  lin: (t) => t,
  inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  sine: (t) => -(Math.cos(Math.PI * t) - 1) / 2,
  out: (t) => 1 - Math.pow(1 - t, 3),
  in: (t) => t * t * t,
  in2: (t) => t * t,
  expo: (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  back: (t) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
};
function mulberry32(a) { return function () { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const rnd = mulberry32(20261215);
const gauss = () => { let u = 0; while (u === 0) u = rnd(); const v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v); };

// ---------------------------------------------------------------- palette (sRGB 0..1)
const GOLD = [0.902, 0.784, 0.549], BGOLD = [0.953, 0.882, 0.714], DGOLD = [0.541, 0.416, 0.235];
const IVORY = [0.933, 0.906, 0.855], WHITE = [1.0, 0.965, 0.9], AMBER = [0.86, 0.62, 0.34], WARN = [0.878, 0.392, 0.298];
const GREY = [0.62, 0.58, 0.52];

// ---------------------------------------------------------------- per-particle seeds
const N = 20000;
const S1 = new Float32Array(N), S2 = new Float32Array(N), S3 = new Float32Array(N), S4 = new Float32Array(N);
const G1 = new Float32Array(N), G2 = new Float32Array(N), G3 = new Float32Array(N);
const DIR = new Float32Array(N * 3), BASE = new Float32Array(N * 3), SIZE = new Float32Array(N);
for (let i = 0; i < N; i++) {
  S1[i] = rnd(); S2[i] = rnd(); S3[i] = rnd(); S4[i] = rnd();
  G1[i] = gauss(); G2[i] = gauss(); G3[i] = gauss();
  const l = Math.hypot(G1[i], G2[i], G3[i]) || 1;
  DIR[i * 3] = G1[i] / l; DIR[i * 3 + 1] = G2[i] / l; DIR[i * 3 + 2] = G3[i] / l;
  const q = rnd(); const c = q < 0.55 ? GOLD : q < 0.8 ? BGOLD : q < 0.93 ? DGOLD : IVORY;
  const v = 0.9 + 0.2 * rnd();
  BASE[i * 3] = c[0] * v; BASE[i * 3 + 1] = c[1] * v; BASE[i * 3 + 2] = c[2] * v;
  SIZE[i] = 0.65 + 1.25 * Math.pow(rnd(), 4);
}

// ---------------------------------------------------------------- human figure (SDF capsules, smooth union)
const CAPS = [
  [0, 1.80, 0, 0, 1.93, 0, 0.27], [0, 1.44, 0, 0, 1.62, 0, 0.11],
  [-0.25, 1.12, 0, 0.25, 1.12, 0, 0.25], [0, 1.05, 0, 0, 0.25, 0, 0.33], [-0.16, 0.05, 0, 0.16, 0.05, 0, 0.27],
  [0.5, 1.13, 0, 0.6, 0.38, 0.02, 0.105], [-0.5, 1.13, 0, -0.6, 0.38, 0.02, 0.105],
  [0.6, 0.38, 0.02, 0.66, -0.35, 0.08, 0.085], [-0.6, 0.38, 0.02, -0.66, -0.35, 0.08, 0.085],
  [0.66, -0.38, 0.08, 0.68, -0.58, 0.08, 0.075], [-0.66, -0.38, 0.08, -0.68, -0.58, 0.08, 0.075],
  [0.19, -0.05, 0, 0.22, -1.05, 0, 0.155], [-0.19, -0.05, 0, -0.22, -1.05, 0, 0.155],
  [0.22, -1.05, 0, 0.24, -1.98, 0, 0.11], [-0.22, -1.05, 0, -0.24, -1.98, 0, 0.11],
  [0.24, -2.06, 0.02, 0.27, -2.08, 0.2, 0.06], [-0.24, -2.06, 0.02, -0.27, -2.08, 0.2, 0.06],
];
function capD(px, py, pz, c) {
  const pax = px - c[0], pay = py - c[1], paz = pz - c[2], bax = c[3] - c[0], bay = c[4] - c[1], baz = c[5] - c[2];
  const h = clamp((pax * bax + pay * bay + paz * baz) / (bax * bax + bay * bay + baz * baz));
  return Math.hypot(pax - bax * h, pay - bay * h, paz - baz * h) - c[6];
}
function smin(a, b, k) { const h = clamp(0.5 + (0.5 * (b - a)) / k); return lerp(b, a, h) - k * h * (1 - h); }
function humanSDF(x, y, z) { let d = 1e9; const zz = z * 1.45; for (const c of CAPS) d = smin(d, capD(x, y, zz, c), 0.06); return d; }
const HUM = new Float32Array(N * 3);
{
  let n = 0;
  while (n < N) {
    const x = (rnd() * 2 - 1) * 0.86, y = -2.2 + rnd() * 4.45, z = (rnd() * 2 - 1) * 0.32;
    const d = humanSDF(x, y, z);
    if (d < 0 && (d > -0.032 || rnd() < 0.1)) { HUM[n * 3] = x; HUM[n * 3 + 1] = y; HUM[n * 3 + 2] = z; n++; }
  }
}

// ---------------------------------------------------------------- beat helpers
const HEART = [];
for (let n = 0; beat(n) < bar(4); n++) HEART.push([beat(n), (n % 4 === 1) ? 1 : 0.45]);
for (let n = 0; bar(72, n) < DUR; n++) HEART.push([bar(72, n), n % 2 === 0 ? 1 : 0.6]);
function heart(t) {
  let v = 0;
  for (const [tb, s] of HEART) { const d = t - tb; if (d >= 0 && d < 0.7) v = Math.max(v, s * Math.exp(-d * 8)); const d2 = d - 0.19; if (d2 >= 0 && d2 < 0.6) v = Math.max(v, 0.55 * s * Math.exp(-d2 * 10)); }
  return v;
}
function beatEnv(t) {
  const n = Math.floor((t - B0) / PER); if (n < 0) return 0; const d = t - (B0 + n * PER);
  const down = (((n - 3) % 4) + 4) % 4 === 0;
  return Math.exp(-d * 7) * (down ? 1 : 0.55);
}
function hitEnv(t) {
  let v = 0;
  for (const h of DROPS) { const d = t - h; if (d >= 0 && d < 2) v = Math.max(v, Math.exp(-d * 3.2)); }
  for (const h of FILLS) { const d = t - h; if (d >= 0 && d < 0.6) v = Math.max(v, 0.55 * Math.exp(-d * 8)); }
  return v;
}
// 某一个 4 拍 fill 里的逐拍脉冲（k = 小节号）
function fillPulse(t, k) { let v = 0; for (let j = 0; j < 4; j++) { const d = t - bar(k, j); if (d >= 0 && d < 0.7) v = Math.max(v, Math.exp(-d * 6)); } return v; }
const SOFTFLASH = [bar(0), bar(1), bar(3), bar(9), bar(15), bar(17), bar(22), bar(23), bar(25, 1), bar(29), bar(31), bar(33), bar(35), bar(39), bar(51), bar(56), bar(59), bar(63), bar(65), bar(66), bar(70), bar(73)];
function flashAmt(t) {
  let v = 0;
  for (const h of DROPS) { const d = t - h; if (d >= 0 && d < 1.0) v = Math.max(v, 0.5 * Math.exp(-d * 7.5)); }
  for (const h of FILLS) { const d = t - h; if (d >= 0 && d < 0.4) v = Math.max(v, 0.12 * Math.exp(-d * 12)); }
  for (const h of SOFTFLASH) { const d = t - h; if (d >= 0 && d < 0.5) v = Math.max(v, 0.08 * Math.exp(-d * 10)); }
  return v;
}

// ---------------------------------------------------------------- formation helpers
function setC(o, c, a, s = 1) { o[3] = c[0]; o[4] = c[1]; o[5] = c[2]; o[6] = a; o[7] = s; }
function setBase(o, i, a, s = 1) { o[3] = BASE[i * 3]; o[4] = BASE[i * 3 + 1]; o[5] = BASE[i * 3 + 2]; o[6] = a; o[7] = s; }
function mixC(o, c, m) { o[3] = lerp(o[3], c[0], m); o[4] = lerp(o[4], c[1], m); o[5] = lerp(o[5], c[2], m); }
function rotY(o, a) { const c = Math.cos(a), s = Math.sin(a), x = o[0], z = o[2]; o[0] = x * c + z * s; o[2] = -x * s + z * c; }
function rotX(o, a) { const c = Math.cos(a), s = Math.sin(a), y = o[1], z = o[2]; o[1] = y * c - z * s; o[2] = y * s + z * c; }
function rotZ(o, a) { const c = Math.cos(a), s = Math.sin(a), x = o[0], y = o[1]; o[0] = x * c - y * s; o[1] = x * s + y * c; }
function humanAt(i, t, o, k = i) {
  const sw = 0.13 * Math.sin(t * 0.33), br = 1 + 0.012 * Math.sin(t * 2.1);
  o[0] = HUM[k * 3] * br; o[1] = HUM[k * 3 + 1]; o[2] = HUM[k * 3 + 2] * br; rotY(o, sw);
  o[0] += 0.006 * Math.sin(t * 3 + S1[i] * 40); o[1] += 0.006 * Math.cos(t * 2.7 + S2[i] * 40);
}
// 一颗亮点（「看的那一个」）：核心 + 一圈淡光
function seerAt(i, t, o, cx, cy, cz, a = 1, pulse = 0) {
  if (i % 3 === 0) { const th = S1[i] * TAU + 0.3 * t, r = 0.34 + 0.04 * G1[i]; o[0] = cx + Math.cos(th) * r; o[1] = cy + Math.sin(th) * r; o[2] = cz + G2[i] * 0.02; setC(o, BGOLD, 0.14 * a, 0.8); return; }
  const r = 0.05 * (1 + 0.8 * beatEnv(t) + pulse); o[0] = cx + G1[i] * r; o[1] = cy + G2[i] * r; o[2] = cz + G3[i] * r;
  setC(o, WHITE, (0.5 + 0.25 * beatEnv(t) + 0.4 * pulse) * a, 1);
}
// 以 DIR 为法向的一个倾斜圆上的点
const _u = new Float32Array(3), _w = new Float32Array(3);
function tiltCircle(i, r, ang, o, cx, cy, cz) {
  const nx = DIR[i * 3], ny = DIR[i * 3 + 1], nz = DIR[i * 3 + 2];
  // u = normalize(n × a)，a 取 y 轴（n 太接近 y 轴时取 x 轴）
  let ax = 0, ay = 1, az = 0; if (Math.abs(ny) > 0.9) { ax = 1; ay = 0; }
  _u[0] = ny * az - nz * ay; _u[1] = nz * ax - nx * az; _u[2] = nx * ay - ny * ax;
  const l = Math.hypot(_u[0], _u[1], _u[2]) || 1; _u[0] /= l; _u[1] /= l; _u[2] /= l;
  _w[0] = ny * _u[2] - nz * _u[1]; _w[1] = nz * _u[0] - nx * _u[2]; _w[2] = nx * _u[1] - ny * _u[0];
  const c = Math.cos(ang) * r, s = Math.sin(ang) * r;
  o[0] = cx + _u[0] * c + _w[0] * s; o[1] = cy + _u[1] * c + _w[1] * s; o[2] = cz + _u[2] * c + _w[2] * s;
}


// ---------------------------------------------------------------- 场景常量
const NF = 9, PITCH = 1.55, FW = 1.3, FH = 0.95, SW = NF * PITCH;   // 胶片：9 格，一生
const fx = (f) => (f - 4) * PITCH;                                   // 第 f 格的中心 x
const AGE = [0.5, 0.42, 0.56, 0.72, 0.88, 1.0, 1.0, 0.97, 0.92];     // 每一格里那个人的个子（0 = 躺着的婴儿）
const NOWF = 5;                                                      // 「此刻」那一格
const SRC = [0, 4.3, -1.3];                                          // 更高的那一层
const SUNP = [-3.4, 1.3, -1.5], SUN_R2 = 0.62;                       // 开场的太阳
const MANP = [2.7, -1.75, 0], MANS = 0.5;                            // 开场看太阳的人（脚的位置）
const EYE = [MANP[0] - 0.06, MANP[1] + (1.92 + 2.2) * MANS, 0.1];
const FLOOR = -1.45;
// 人：缩放 s，脚踩在 fy
function figAt(i, t, o, s, ox, fy, oz = 0, k = i) { humanAt(i, t, o, k); o[0] = o[0] * s + ox; o[1] = (o[1] + 2.2) * s + fy; o[2] = o[2] * s + oz; }
// 一格里的人（第 f 格的年纪），格子中心 (cx, cy)
function figInFrame(i, t, o, f, k, cx, cy) {
  humanAt(i, t, o, k);
  const base = cy - FH / 2 + 0.06;
  if (f === 0) { rotZ(o, Math.PI / 2); const s = 0.075; o[0] *= s; o[1] = o[1] * s + base + 0.08; o[2] *= s; }
  else {
    const s = 0.165 * AGE[f];
    if (f >= 7 && o[1] > 0.3) o[0] += (f - 6) * 0.16 * (o[1] - 0.3);
    o[0] *= s; o[1] = (o[1] + 2.2) * s + base; o[2] *= s;
  }
  o[0] += cx;
}
// 矩形框上的点（u ∈ [0,1)）
function rectPt(u, cx, cy, w, h, o) {
  const P = 2 * (w + h), d = u * P;
  if (d < w) { o[0] = cx - w / 2 + d; o[1] = cy - h / 2; }
  else if (d < w + h) { o[0] = cx + w / 2; o[1] = cy - h / 2 + (d - w); }
  else if (d < 2 * w + h) { o[0] = cx + w / 2 - (d - w - h); o[1] = cy + h / 2; }
  else { o[0] = cx - w / 2; o[1] = cy + h / 2 - (d - 2 * w - h); }
}
// 关键帧数值：[t, v, 过渡秒数]
function kv(t, list, d = 0.3) { let v = list[0][1]; for (let k = 1; k < list.length; k++) { const q = clamp((t - list[k][0]) / (list[k][2] ?? d)); if (q <= 0) break; v = lerp(v, list[k][1], E.out(q)); } return v; }

// ---------------------------------------------------------------- 胶片的状态（光在哪一格、过去/未来多亮、网、门缝）
const LITX = [[0, fx(2)], [bar(10), fx(3), 0.4], [bar(11), fx(4), 0.4], [bar(12), fx(5), 0.4], [bar(13), fx(6), 0.4],
  [bar(23), fx(5), 0.01], [bar(24), fx(6), 0.4], [bar(30), fx(7), 0.4], [bar(56), fx(NOWF), 0.01]];
function litX(t) {
  if (t >= bar(17) && t < bar(22)) return lerp(fx(0) - 0.9, fx(8) + 0.9, (t - bar(17)) / (bar(22) - bar(17)));
  if (t >= bar(51) && t < bar(56)) return lerp(fx(0) - 0.9, fx(NOWF), clamp((t - bar(51, 2)) / (bar(55, 2) - bar(51, 2))));
  return kv(t, LITX);
}
const PAST = [[0, 0.34], [bar(14, 0), 0.85, 0.15], [bar(17), 0.32, 0.5], [bar(51), 0.62, 0.5]];
const FUT = [[0, 0.15], [bar(14, 1), 0.85, 0.15], [bar(17), 0.05, 0.5], [bar(23), 0.1, 0.5], [bar(51), 0.06, 0.5]];
const WHOLE = [[0, 0], [bar(14, 2), 0.9, 0.15], [bar(15), 0.55, 0.6], [bar(17), 0, 0.6], [bar(22), 0.55, 0.5], [bar(23), 0, 0.5],
  [bar(56), 0.62, 0.3], [bar(60), 0.5, 0.8], [bar(65), 0.4, 0.8]];
const LITON = [[0, 1], [bar(14, 2), 0, 0.15], [bar(17), 1, 0.4], [bar(22), 0, 0.4], [bar(23), 1, 0.4], [bar(56), 0, 0.3], [bar(60), 1, 0.6]];
const AGEF = [1, 3, 4, 5];   // 第 64 小节一拍亮一格：三岁、十七岁、昨天、此刻
function ageFlash(f, t) { let v = 0; for (let j = 0; j < 4; j++) if (AGEF[j] === f && t >= bar(64, j) && t < bar(65) + 0.3) v = 0.35 + 0.65 * Math.exp(-(t - bar(64, j)) * 4); return v; }
function nowFlash(t) { return t >= bar(70) ? 0.25 + 0.75 * Math.exp(-(t - bar(70)) * 2) : 0; }
const warnAmt = (t) => sstep(bar(31), bar(31) + 0.25, t) * (1 - sstep(bar(34), bar(35), t));
const net1 = (t) => sstep(bar(32), bar(32) + 0.8, t) * (1 - sstep(bar(35) - 0.5, bar(35), t));
const netAll = (t) => sstep(bar(33), bar(33) + 1.0, t) * (1 - sstep(bar(35) - 0.5, bar(35), t)) + 0.45 * sstep(bar(68), bar(69), t) * (1 - sstep(bar(72), bar(72) + 0.8, t));
const slitLv = (t) => sstep(bar(56) - 0.2, bar(56) + 0.3, t) * (1 - sstep(bar(59), bar(59) + 0.8, t));
const scrollX = (t) => 2 * SW * sstep(bar(56), bar(59) + 0.6, t);
const srcVis = (t) => sstep(bar(17) - 0.3, bar(17) + 0.6, t) * (1 - sstep(bar(22) + 0.2, bar(23), t));
const PAIRS = []; for (let a = 0; a < NF; a++) for (let b = a + 1; b < NF; b++) PAIRS.push([a, b]);
function arcPt(a, b, u, o) { const xa = fx(a), xb = fx(b), y0 = FH / 2 + 0.3, h = 0.3 + 0.34 * (b - a); o[0] = lerp(xa, xb, u); o[1] = y0 + 4 * h * u * (1 - u); o[2] = -0.12 * ((a + b) % 3); }
let _stT = -1;
const ST = { lx: 0, lon: 0, past: 0, fut: 0, whole: 0, sl: 0, sc: 0, warn: 0, n1: 0, nA: 0, A: new Float32Array(NF), Wm: new Float32Array(NF) };
function stripState(t) {
  if (t === _stT) return ST; _stT = t;
  ST.lx = litX(t); ST.lon = kv(t, LITON); ST.past = kv(t, PAST); ST.fut = kv(t, FUT); ST.whole = kv(t, WHOLE);
  ST.sl = slitLv(t); ST.sc = scrollX(t); ST.warn = warnAmt(t); ST.n1 = net1(t); ST.nA = netAll(t);
  for (let f = 0; f < NF; f++) {
    const pz = sstep(fx(f) + 0.2, fx(f) + 0.9, ST.lx), base = lerp(ST.fut, ST.past, pz);
    const w = Math.exp(-(((fx(f) - ST.lx) / 0.7) ** 2)) * ST.lon;
    ST.A[f] = Math.max(base, ST.whole, w) + ageFlash(f, t) + (f === NOWF ? nowFlash(t) : 0); ST.Wm[f] = w;
  }
  return ST;
}

// ---------------------------------------------------------------- formations: f(i, t, o) -> o = [x,y,z, r,g,b, a, size]
function F_seed(i, t, o) {
  const h = heart(t);
  if (i < 700) { const r = 0.05 * (1 + 1.3 * h); o[0] = G1[i] * r; o[1] = G2[i] * r; o[2] = G3[i] * r; setC(o, i % 3 === 0 ? WHITE : BGOLD, 0.5 + 0.5 * h, 1); return; }
  if (i < 1100) { const r = 0.32 + 0.35 * S2[i] + 0.12 * h, a = S1[i] * TAU + t * (0.6 + S3[i]); o[0] = Math.cos(a) * r; o[1] = Math.sin(a) * r * 0.9; o[2] = G3[i] * 0.1; setC(o, GOLD, 0.16 + 0.25 * h, 0.8); return; }
  o[0] = G1[i] * 0.03; o[1] = G2[i] * 0.03; o[2] = G3[i] * 0.03; setC(o, GOLD, 0, 1);
}
// 太阳的光走了 8 分钟才到眼睛（光一包一包地往人眼里走）
const _sd = [EYE[0] - SUNP[0], EYE[1] - SUNP[1], EYE[2] - SUNP[2]], _sl = Math.hypot(..._sd);
const SUN_OUT = [SUNP[0] + (_sd[0] / _sl) * SUN_R2, SUNP[1] + (_sd[1] / _sl) * SUN_R2, SUNP[2] + (_sd[2] / _sl) * SUN_R2];
function F_sunlight(i, t, o) {
  if (i < 1800) {
    if (i % 3 === 0) { o[0] = SUNP[0] + G1[i] * 0.22; o[1] = SUNP[1] + G2[i] * 0.22; o[2] = SUNP[2] + G3[i] * 0.22; setC(o, WHITE, 0.55, 1.3); return; }
    const r = SUN_R2 * (1 + 0.025 * Math.sin(t * 23 + S3[i] * 9)); o[0] = SUNP[0] + DIR[i * 3] * r; o[1] = SUNP[1] + DIR[i * 3 + 1] * r; o[2] = SUNP[2] + DIR[i * 3 + 2] * r;
    setC(o, S1[i] < 0.3 ? WHITE : BGOLD, 0.45, 1.05); return;
  }
  if (i < 5200) {
    const p = frac(S1[i] + t * 0.13), sp = 0.05 * (1 - p) + 0.012;
    o[0] = lerp(SUN_OUT[0], EYE[0], p) + G1[i] * sp; o[1] = lerp(SUN_OUT[1], EYE[1], p) + G2[i] * sp; o[2] = lerp(SUN_OUT[2], EYE[2], p) + G3[i] * sp;
    const pk = Math.pow(Math.max(0, Math.sin((p * 5 - t * 0.65) * TAU)), 10);
    setC(o, pk > 0.3 ? WHITE : BGOLD, 0.07 + 0.42 * pk, 0.8); return;
  }
  if (i < 14000) { figAt(i, t, o, MANS, MANP[0], MANP[1], MANP[2]); setBase(o, i, 0.27, 1); return; }
  o[0] = G1[i] * 0.03; o[1] = G2[i] * 0.03; o[2] = G3[i] * 0.03; setC(o, GOLD, 0, 1);
}
// 过去的自己：一拍落下一个，往后退进黑暗里
const TRX = 1.5, TRFY = -1.9, TRS = 0.6;
function F_trail(i, t, o) {
  if (i < 6000) { figAt(i, t, o, TRS, TRX, TRFY, 0); setBase(o, i, 0.28, 1); return; }
  const c = (((i - 6000) / 2000) | 0) + 1, tc = bar(1) + (c - 1) * PER, p = E.out(clamp((t - tc) / 0.7)), k = (i * 7 + c * 131) % N;
  figAt(i, t - c * 0.6, o, TRS, TRX, TRFY, 0, k);
  o[0] -= 1.0 * c * p; o[2] -= 1.15 * c * p;
  setBase(o, k, 0.27 * (1 - c / 9) * p, 1); mixC(o, GREY, 0.11 * c);
}
function F_titleRing(i, t, o) {
  const th = S1[i] * TAU + 0.22 * (t - bar(3)), r = 3.9 + G1[i] * 0.16 + (S2[i] < 0.18 ? G2[i] * 0.55 : 0);
  o[0] = Math.cos(th) * r; o[1] = G3[i] * 0.05; o[2] = Math.sin(th) * r; rotX(o, -1.32); o[1] -= 0.15;
  setBase(o, i, 0.2 + 0.12 * Math.sin(th * 3 + t), 1);
}
// 河：孔子站在岸上；「可是，有人不这么看」时河慢慢停住
function flowPos(t) { const t6 = bar(6); return t < t6 ? t : t6 + (1 - Math.exp(-(t - t6) * 1.3)) / 1.3; }
function F_flow(i, t, o) {
  if (i < 6000) { figAt(i, t, o, 0.6, -3.3, -1.7, -0.9); setBase(o, i, 0.27, 1); return; }
  const fp = flowPos(t), x = -7.5 + frac(S1[i] + fp * 0.05) * 15, frz = sstep(bar(6), bar(7) - 0.3, t);
  o[0] = x; o[1] = -1.75 + 0.05 * Math.sin(x * 2 + fp * 2 + S2[i] * 6); o[2] = 0.9 + (S2[i] * 2 - 1) * 1.1 + 0.4 * Math.sin(x * 0.45);
  setC(o, S3[i] < 0.3 ? IVORY : BGOLD, 0.22 + 0.1 * Math.max(0, Math.sin(x * 3 - fp * 4 + S2[i] * 5)) + 0.12 * frz, 0.85);
}
const burstAt = (t0) => (i, t, o) => {
  const r = (1.6 + 11.5 * Math.pow(S4[i], 0.75)) * (1 + 0.035 * (t - t0));
  o[0] = DIR[i * 3] * r; o[1] = DIR[i * 3 + 1] * r * 0.8; o[2] = DIR[i * 3 + 2] * r; rotY(o, 0.05 * (t - t0));
  const hot = Math.exp(-(t - t0) * 0.9);
  setC(o, S4[i] < 0.3 ? WHITE : BGOLD, 0.3 + 0.12 * hot, 1);
  mixC(o, WHITE, 0.5 * hot);
};
// 胶片：一生九格；光照到哪一格，哪一格就是「现在」
function F_strip(i, t, o) {
  const S = stripState(t);
  if (i < 500) {
    o[0] = S.lx + (S1[i] - 0.5) * FW * 1.02; o[1] = (S2[i] - 0.5) * FH * 1.02; o[2] = 0.03 + G1[i] * 0.02;
    setC(o, WHITE, 0.085 * S.lon, 1.2);
  } else if (i < 1200) {
    const sv = srcVis(t);
    if (sv > 0.001) {
      // 更高的那一层：一团光，外面一道环一直在转
      if (i < 850) {
        if (i % 3 === 0) { o[0] = SRC[0] + G1[i] * 0.18; o[1] = SRC[1] + G2[i] * 0.18; o[2] = SRC[2] + G3[i] * 0.18; setC(o, WHITE, 0.6 * sv, 1.3); return; }
        const r = 0.5 * (1 + 0.04 * Math.sin(t * 29 + S3[i] * 9)); o[0] = SRC[0] + DIR[i * 3] * r; o[1] = SRC[1] + DIR[i * 3 + 1] * r; o[2] = SRC[2] + DIR[i * 3 + 2] * r;
        setC(o, S1[i] < 0.3 ? WHITE : BGOLD, 0.45 * sv, 1.05); return;
      }
      const ang = S1[i] * TAU + (t - bar(17)) * 2.6; o[0] = Math.cos(ang) * 1.05; o[1] = Math.sin(ang) * 1.05; o[2] = G1[i] * 0.02;
      rotX(o, 1.05); rotZ(o, 0.35); o[0] += SRC[0]; o[1] += SRC[1]; o[2] += SRC[2];
      setC(o, BGOLD, 0.34 * sv * (0.6 + 0.4 * Math.sin(ang * 3)), 0.9); return;
    }
    // 网上来回跑的光点（因 → 果，果 → 因）
    let a, b, al;
    if (i < 650) { a = 2; b = 7; al = Math.max(S.n1, S.nA); } else { [a, b] = PAIRS[(i - 650) % PAIRS.length]; al = S.nA; }
    const u = frac(S1[i] + (i % 2 ? 1 : -1) * t * 0.32);
    arcPt(a, b, u, o); setC(o, WHITE, 0.55 * al, 0.85);
  } else if (i < 4200) {
    // 胶片的边和齿孔
    const j = i - 1200;
    if (j < 2000) { o[0] = -7.2 + S1[i] * 14.4; o[1] = (j < 1000 ? 1 : -1) * (FH / 2 + 0.22); }
    else { const h = j - 2000, row = h % 2, n = (h >> 1) % 46; rectPt(S1[i], -7.13 + n * 0.31, (row ? 1 : -1) * (FH / 2 + 0.11), 0.12, 0.08, o); }
    o[2] = 0; setC(o, GOLD, 0.15 + 0.08 * S.whole, 0.75);
  } else if (i < 17700) {
    const f = ((i - 4200) / 1500) | 0, a = S.A[f];
    figInFrame(i, t, o, f, (i * 7) % N, fx(f), 0);
    const dens = f === 0 ? 0.3 : AGE[f] * AGE[f];
    setBase(o, i, (0.02 + 0.3 * a) * dens, 0.72 + 0.28 * AGE[f]); mixC(o, WHITE, 0.75 * S.Wm[f]);
    if (f >= 7) mixC(o, GREY, 0.35 * (f - 6));
    if (f === 2 && S.warn > 0) { mixC(o, WARN, 0.9 * S.warn); o[6] = Math.max(o[6], 0.11 * (1 + 0.7 * beatEnv(t)) * S.warn); }
  } else {
    const f = (i - 17700) % NF, a = S.A[f];
    rectPt(S1[i], fx(f), 0, FW, FH, o); o[2] = 0;
    setC(o, BGOLD, 0.06 + 0.22 * Math.min(1, a), 0.8); mixC(o, WHITE, 0.6 * S.Wm[f]);
    if (f === 2 && S.warn > 0) mixC(o, WARN, 0.7 * S.warn);
  }
  // 门缝：胶片从门缝后面飞快地跑过去，缝外的看不见
  if (S.sc !== 0 && (i >= 1200 || i < 500)) o[0] = ((((o[0] + S.sc + SW / 2) % SW) + SW) % SW) - SW / 2;
  if (S.sl > 0) o[6] *= lerp(1, 1 - sstep(0.42, 0.6, Math.abs(o[0])), S.sl);
}
// 杯子：落地，碎开，再也拼不回去
const TBRK = bar(25, 1), CUP_H0 = 4.9 * (TBRK - bar(25)) ** 2;
function F_cup(i, t, o) {
  if (i >= 9000) { o[0] = 0; o[1] = FLOOR; o[2] = 0; setC(o, GOLD, 0, 1); return; }
  const q = S1[i]; let rim = 0, fid, fa;
  if (q < 0.8) { const h = S2[i], th = S3[i] * TAU, r = 0.46 + 0.1 * h; o[0] = Math.cos(th) * r; o[1] = 1.05 * h; o[2] = Math.sin(th) * r; rim = h > 0.97 ? 1 : 0;
    const sec = Math.floor(S3[i] * 6 + 0.35 * Math.sin(h * 7)) % 6; fid = sec + 6 * Math.min(2, Math.floor(h * 3)); fa = ((sec + 0.5) / 6) * TAU; }
  else if (q < 0.9) { const th = S3[i] * TAU, r = 0.46 * Math.sqrt(S2[i]); o[0] = Math.cos(th) * r; o[1] = 0; o[2] = Math.sin(th) * r; fid = 18 + Math.floor(S3[i] * 3); fa = ((fid - 18 + 0.5) / 3) * TAU; }
  else { const th = -1.35 + 2.7 * S2[i]; o[0] = 0.56 + 0.3 * Math.cos(th); o[1] = 0.55 + 0.3 * Math.sin(th); o[2] = G1[i] * 0.02; fid = 21; fa = 0.1; }
  const fall = t > bar(25) ? Math.min(CUP_H0, 4.9 * (t - bar(25)) ** 2) : 0;
  o[1] += FLOOR + CUP_H0 - fall;
  const dt = t - TBRK;
  if (dt > 0) {
    const sp = (fid >= 18 && fid < 21 ? 0.6 : 1.5) + 1.7 * frac(fid * 0.377), up = 0.8 + 1.8 * frac(fid * 0.613);
    const vx = Math.cos(fa) * sp + G2[i] * 0.04, vz = Math.sin(fa) * sp + G3[i] * 0.04, vy = up + G1[i] * 0.05;
    const hd = (1 - Math.exp(-1.25 * dt)) / 1.25, dr = 0.05 * Math.max(0, t - bar(26));
    o[0] += vx * hd + G2[i] * dr; o[2] += vz * hd + G3[i] * dr;
    o[1] = Math.max(FLOOR + 0.02 + 0.04 * S2[i], o[1] + vy * dt - 4.9 * dt * dt);
  }
  setBase(o, i, 0.3 + 0.25 * rim, 0.9);
  const hot = dt > 0 ? Math.exp(-dt * 3) : 0; mixC(o, WHITE, 0.6 * hot); o[6] += 0.25 * hot;
}
// 日志：只能往后写；后面的空格还是空的
const LOGY = -1.45, LOGX0 = -4.9, LOGDX = 0.66, LOGN = 16;
const entryT = (n) => (n < 3 ? -1 : n < 7 ? bar(27, n - 3) : n < 11 ? bar(28, n - 7) : 1e9);
function lastEntry(t) { let n = 2; for (let k = 3; k < 11; k++) if (t >= entryT(k)) n = k; return n; }
function F_log(i, t, o) {
  if (i < 16000) {
    const n = (i / 1000) | 0, te = entryT(n), cx = LOGX0 + n * LOGDX;
    if (t < te) { if (S2[i] > 0.12) { setC(o, GOLD, 0, 1); o[0] = cx; o[1] = LOGY; o[2] = 0; return; } rectPt(S1[i], cx, LOGY + 0.08, 0.52, 0.4, o); o[2] = 0; setC(o, GOLD, 0.08, 0.7); return; }
    const p = te < 0 ? 1 : E.out(clamp((t - te) / 0.28));
    if (S2[i] < 0.75) { const ln = Math.floor(S3[i] * 3); o[0] = cx - 0.25 + (ln === 2 ? 0.32 : 0.5) * S1[i]; o[1] = LOGY + G1[i] * 0.012 + ln * 0.12; o[2] = G2[i] * 0.01; }
    else { o[0] = cx + G1[i] * 0.05; o[1] = LOGY + 0.42 + G2[i] * 0.04; o[2] = G3[i] * 0.05; }
    if (p < 1) { const lx = LOGX0 + lastEntry(t) * LOGDX + 0.3; o[0] = lerp(lx, o[0], p); o[1] = lerp(LOGY, o[1], p); }
    const age = lastEntry(t) - n, fl = te > 0 ? Math.exp(-Math.max(0, t - te) * 3) : 0;
    setBase(o, i, 0.32 * (1 - 0.05 * Math.min(age, 8)) + 0.3 * fl, 0.85); mixC(o, WHITE, 0.7 * fl); return;
  }
  if (i < 16600) {
    const x = LOGX0 + lastEntry(t) * LOGDX + 0.36; o[0] = x + G1[i] * 0.008; o[1] = LOGY + 0.12 + (S1[i] - 0.5) * 0.46; o[2] = 0;
    setC(o, WHITE, 0.5 * (0.55 + 0.45 * Math.cos((t - B0) / PER * Math.PI)), 0.8); return;
  }
  o[0] = 0; o[1] = LOGY; o[2] = 0; setC(o, GOLD, 0, 1);
}
// 烂柯：山里看一局棋；外面的日夜越转越快
function lkCycles(t) { const d = Math.max(0, t - bar(35)); return 0.15 * d + 0.02 * (Math.exp(0.95 * d) - 1); }
const LKFY = -1.3, LKCX = 0.4, VILX = [-4.2, -3.0, 3.2, 4.4, -2.0, 2.4], VILZ = [-2.2, -3.0, -2.6, -2.0, -3.4, -3.3];
function F_lanke(i, t, o) {
  const cyc = lkCycles(t), sa = frac(cyc) * TAU;
  if (i < 3000) {
    const th = S1[i] * TAU; o[0] = Math.cos(th) * 4.8; o[1] = Math.sin(th) * 4.8; o[2] = G1[i] * 0.04; rotX(o, -1.15); o[1] += -0.2; o[2] -= 1.0;
    const spd = (lkCycles(t + 0.02) - cyc) / 0.02, tail = Math.min(1.2, 0.06 + spd * 0.12);
    let d = (sa - th) / TAU; d -= Math.floor(d);
    setC(o, d < 0.015 ? WHITE : BGOLD, 0.05 + 0.5 * Math.exp(-d / tail) + 0.1 * Math.min(1, spd / 20), 0.85 + 0.25 * Math.min(1, spd / 20)); return;
  }
  if (i < 3400) {
    o[0] = Math.cos(sa) * 4.8 + G1[i] * 0.1; o[1] = Math.sin(sa) * 4.8 + G2[i] * 0.1; o[2] = G3[i] * 0.1; rotX(o, -1.15); o[1] += -0.2; o[2] -= 1.0;
    setC(o, WHITE, 0.65, 1.1); return;
  }
  if (i < 4100) {
    const l = i % 14, u = S1[i] - 0.5; if (l < 7) { o[0] = LKCX + (l / 6 - 0.5) * 0.9; o[2] = 0.4 + u * 0.9; } else { o[0] = LKCX + u * 0.9; o[2] = 0.4 + ((l - 7) / 6 - 0.5) * 0.9; }
    o[1] = LKFY + 0.02; setC(o, BGOLD, 0.3, 0.7); return;
  }
  if (i < 6100) { const c = i < 5100 ? -1 : 1; figAt(i, t, o, 0.27, LKCX + c * 0.78, LKFY, 0.4); setBase(o, i, 0.3, 0.9); return; }
  if (i < 8600) { figAt(i, t, o, 0.48, -1.8, LKFY, 0.7); setBase(o, i, 0.28, 1); return; }
  if (i < 8900) {
    const u = S1[i]; o[0] = lerp(-1.42, -1.27, u) + G1[i] * 0.01; o[1] = lerp(LKFY, LKFY + 0.62, u); o[2] = 0.75 + G2[i] * 0.01;
    if (u > 0.88) { o[0] += 0.07 * S2[i]; }
    const dt = t - bar(36, 1); let a = 0.36;
    if (dt > 0 && u <= 0.88) { o[1] -= 0.9 * dt * dt * (0.5 + S3[i]); o[0] += G2[i] * 0.15 * dt; o[1] = Math.max(LKFY, o[1]); a *= 1 - clamp(dt / 1.4); }
    setC(o, AMBER, a, 0.8); return;
  }
  if (i < 16100) {
    const v = ((i - 8900) / 1200) | 0, tv = bar(37) + v * PER * 0.7, g = sstep(tv, tv + 0.6, t);
    figAt(i, t, o, 0.38, VILX[v], LKFY, VILZ[v], (i * 5) % N); setBase(o, i, 0.2 * (1 - g), 0.9); mixC(o, GREY, 0.5 * g); return;
  }
  o[0] = 0; o[1] = LKFY; o[2] = 0; setC(o, GOLD, 0, 1);
}
// 过去推着你：身后一串过去的自己，用线推着此刻的这个人往前倾
const PUSHX = 1.6, PUSHZ = 0.5, PUSHS = 0.62, PFY = -1.9;
const ghostX = (c) => PUSHX - 1.05 * c, ghostZ = (c) => PUSHZ - 0.8 * c, CHEST = (1.1 + 2.2) * PUSHS;
function F_push(i, t, o) {
  const g = sstep(bar(40), bar(43), t);
  if (i < 6000) { figAt(i, t, o, PUSHS, 0, 0, 0); rotZ(o, -0.15 * g); o[0] += PUSHX; o[1] += PFY; o[2] += PUSHZ; setBase(o, i, 0.28, 1); return; }
  if (i < 18000) {
    const c = (((i - 6000) / 2000) | 0) + 1, k = (i * 7 + c * 131) % N;
    figAt(i, t - c * 0.5, o, PUSHS, ghostX(c), PFY, ghostZ(c), k); setBase(o, k, 0.2 * (1 - c / 7.5), 1); mixC(o, GREY, 0.4); return;
  }
  const c = 1 + (i % 6), p = frac(S1[i] + t * 0.45);
  o[0] = lerp(ghostX(c) + 0.2, PUSHX - 0.2, p) + G1[i] * 0.03; o[1] = PFY + CHEST + G2[i] * 0.03; o[2] = lerp(ghostZ(c), PUSHZ, p) + G3[i] * 0.03;
  setC(o, BGOLD, (0.08 + 0.3 * g) * Math.sin(p * Math.PI), 0.8);
}
// 此刻连着四格过去：光从此刻跑向过去，过去一格一格从红变金
const PF = [[-3.3, 0.8], [-1.85, 2.2], [1.85, 2.2], [3.3, 0.8]], PFZ = -0.3, PFAGE = [2, 3, 4, 4];
const PCFY = -2.05, PCS = 0.62, PCHEST = PCFY + (1.1 + 2.2) * PCS;
const turned = (t, j) => sstep(bar(50, j), bar(50, j) + 0.25, t);
function F_pull(i, t, o) {
  if (i < 6000) { figAt(i, t, o, PCS, 0, PCFY, 0); setBase(o, i, 0.3, 1); return; }
  if (i < 13200) {
    const j = ((i - 6000) / 1800) | 0, m = (i - 6000) % 1800, [cx, cy] = PF[j], tu = turned(t, j), fl = t >= bar(50, j) ? Math.exp(-(t - bar(50, j)) * 3) : 0;
    if (m < 1500) { const dn = AGE[PFAGE[j]] ** 2; figInFrame(i, t, o, PFAGE[j], (i * 7) % N, cx, cy); o[2] += PFZ; setBase(o, i, (0.22 + 0.12 * tu) * dn, 0.72 + 0.28 * AGE[PFAGE[j]]); }
    else { rectPt(S1[i], cx, cy, FW, FH, o); o[2] = PFZ; setC(o, BGOLD, 0.16 + 0.12 * tu, 0.8); }
    mixC(o, WARN, 0.8 * (1 - tu)); mixC(o, WHITE, 0.8 * fl); o[6] += 0.12 * fl; return;
  }
  if (i < 15200) {
    const j = i % 4, [cx, cy] = PF[j], out = sstep(bar(45), bar(46), t), u = frac(S1[i] + (i % 3 === 0 && out < 1 ? -1 : 1) * t * 0.5);
    o[0] = lerp(0, cx, u) + G1[i] * 0.02; o[1] = lerp(PCHEST, cy - FH / 2, u) + G2[i] * 0.02; o[2] = lerp(0, PFZ, u);
    setC(o, WHITE, 0.4 * sstep(bar(44) + 0.4, bar(45), t), 0.8); return;
  }
  o[0] = 0; o[1] = PCHEST; o[2] = 0; setC(o, GOLD, 0, 1);
}

const FORMS = [
  { t: 0, f: F_seed, md: 0 },
  { t: 0.75, f: F_sunlight, md: 1.0, st: 0.3, ease: E.out },
  { t: bar(1), f: F_trail, md: 0.9, st: 0.3, ease: E.inOut },
  { t: bar(3), f: F_titleRing, md: 1.1, st: 0.45, ease: E.inOut },
  { t: bar(4), f: F_flow, md: 1.3, st: 0.45, ease: E.inOut },
  { t: bar(7), f: burstAt(bar(7)), md: 1.1, st: 0.12, ease: E.expo },
  { t: bar(8), f: F_strip, md: 1.6, st: 0.6, ease: E.inOut },
  { t: bar(24, 2), f: F_cup, md: 0.8, st: 0.2, ease: E.inOut },
  { t: bar(27), f: F_log, md: 1.0, st: 0.3, ease: E.inOut },
  { t: bar(29), f: F_strip, md: 1.2, st: 0.4, ease: E.inOut },
  { t: bar(35), f: F_lanke, md: 1.4, st: 0.5, ease: E.inOut },
  { t: bar(40), f: F_push, md: 1.3, st: 0.5, ease: E.inOut },
  { t: bar(43), f: burstAt(bar(43)), md: 0.9, st: 0.15, ease: E.expo },
  { t: bar(44), f: F_pull, md: 1.4, st: 0.5, ease: E.inOut },
  { t: bar(51), f: F_strip, md: 1.4, st: 0.5, ease: E.inOut },
  { t: bar(72), f: F_seed, md: 1.5, st: 0.55, ease: E.inOut },
];

// ---------------------------------------------------------------- camera
// [t, pos, look, fov, ease-to-next]
const CAM = [
  [0.0, [0, 0, 7.2], [0, 0, 0], 38, 'sine'],
  [0.9, [-0.2, 0.3, 9.8], [-0.3, 0.0, 0], 40, 'sine'],
  [bar(0) - 0.08, [0.2, 0.2, 9.2], [-0.1, -0.1, 0], 40, 'expo'],
  [bar(0) + 1.0, [2.0, 0.25, 4.0], [2.3, 0.05, 0], 40, 'sine'],
  [bar(1) - 0.1, [1.7, 0.3, 4.6], [2.1, 0.05, 0], 40, 'inOut'],
  [bar(1) + 0.8, [1.6, 0.6, 9.2], [-0.8, -0.4, -2.2], 42, 'sine'],
  [bar(2) + 1.0, [2.6, 0.9, 8.4], [-1.2, -0.5, -2.8], 42, 'inOut'],
  [bar(3) - 0.35, [0, 0.4, 9.0], [0, 0, 0], 44, 'expo'],
  [bar(3) + 0.7, [0, 0.1, 10.8], [0, 0, 0], 38, 'sine'],
  [bar(4) - 0.05, [0, 0.3, 9.6], [0, -0.5, 0], 38, 'inOut'],
  [bar(4) + 1.2, [-1.0, 0.3, 8.0], [-1.8, -0.9, 0], 40, 'sine'],
  [bar(6) - 0.2, [0.6, 0.6, 8.6], [-0.5, -1.0, 0], 40, 'inOut'],
  [bar(7) - 0.1, [0, 0.2, 6.4], [0, -0.4, 0], 42, 'expo'],
  [bar(7) + 1.0, [0, 0.6, 13.5], [0, 0.6, 0], 48, 'sine'],
  [bar(8) + 0.6, [-2.0, 1.3, 7.2], [-2.4, 1.15, 0], 42, 'sine'],
  [bar(9) + 0.4, [-2.3, 0.45, 6.0], [-2.8, 0.0, 0], 42, 'inOut'],
  [bar(10) + 0.4, [-1.1, 0.4, 5.5], [-1.5, 0.0, 0], 42, 'inOut'],
  [bar(11) + 0.4, [0.4, 0.4, 5.5], [0.0, 0.0, 0], 42, 'inOut'],
  [bar(12) + 0.4, [1.9, 0.45, 5.7], [1.55, 0.0, 0], 42, 'inOut'],
  [bar(13) + 0.4, [3.3, 0.45, 5.9], [3.1, 0.0, 0], 42, 'inOut'],
  [bar(14) - 0.1, [2.2, 1.2, 7.4], [1.6, 0.9, 0], 42, 'inOut'],
  [bar(14) + PER * 3.6, [0.4, 2.0, 11.6], [0.2, 1.4, 0], 42, 'sine'],
  [bar(15) + 1.2, [0, 4.6, 11.2], [0, 1.6, 0], 42, 'sine'],
  [bar(17), [0, 5.2, 12.4], [0, 1.4, 0], 42, 'sine'],
  [bar(22) - 0.1, [0.8, 5.0, 12.6], [0, 1.2, 0], 42, 'inOut'],
  [bar(22) + 0.8, [0, 4.2, 11.0], [0, 1.5, 0], 44, 'inOut'],
  [bar(23) - 0.05, [1.6, 1.4, 8.6], [1.4, 1.2, 0], 42, 'sine'],
  [bar(24) + 1.0, [2.9, 0.7, 6.6], [2.6, 0.0, 0], 42, 'inOut'],
  [bar(25) - 0.05, [0, 0.5, 7.4], [0, -0.5, 0], 42, 'sine'],
  [bar(26) + 0.5, [1.2, 1.9, 7.6], [0, -1.0, 0], 42, 'inOut'],
  [bar(27) - 0.05, [-0.2, 0.1, 8.6], [-0.4, -0.5, 0], 42, 'sine'],
  [bar(28) + 1.5, [0.9, 0.1, 8.0], [0.3, -0.5, 0], 42, 'inOut'],
  [bar(29) + 0.3, [2.2, 0.5, 7.0], [2.0, 0.1, 0], 42, 'sine'],
  [bar(31) - 0.1, [0.8, 0.6, 7.6], [0.8, 0.2, 0], 42, 'inOut'],
  [bar(33) - 0.05, [0, 1.9, 12.0], [0, 1.0, 0], 44, 'sine'],
  [bar(35) - 0.05, [0, 2.6, 14.0], [0, 1.0, 0], 42, 'inOut'],
  [bar(35) + 1.0, [0.2, 0.9, 10.2], [0, -0.6, 0], 42, 'sine'],
  [bar(37), [-1.2, 1.1, 8.8], [-0.4, -0.7, 0], 42, 'sine'],
  [bar(39) - 0.1, [0, 3.2, 12.6], [0, -0.5, 0], 44, 'inOut'],
  [bar(40) + 0.4, [2.8, 0.6, 8.6], [-0.6, -0.4, -1.6], 42, 'sine'],
  [bar(43) - 0.1, [2.1, 0.3, 5.0], [1.7, -0.2, 0], 42, 'expo'],
  [bar(43) + 1.0, [0, 0.8, 12.0], [0, 0.6, 0], 46, 'sine'],
  [bar(44) + 0.8, [0, 0.5, 10.6], [0, 0.4, 0], 42, 'sine'],
  [bar(47), [-0.9, 0.7, 9.9], [0, 0.5, 0], 42, 'sine'],
  [bar(50) - 0.1, [0.5, 0.6, 10.4], [0, 0.6, 0], 42, 'inOut'],
  [bar(51) + 0.8, [0, 0.9, 11.2], [0, 0.2, 0], 42, 'sine'],
  [bar(53), [-2.0, 0.6, 7.6], [-2.4, 0.0, 0], 42, 'sine'],
  [bar(55), [0.9, 0.5, 6.8], [1.0, 0.0, 0], 42, 'inOut'],
  [bar(56) - 0.05, [0, 0.1, 5.6], [0, 0.0, 0], 42, 'sine'],
  [bar(59) - 0.1, [0, 0.1, 5.2], [0, 0.0, 0], 42, 'inOut'],
  [bar(60) + 0.4, [0, 3.8, 11.2], [0, 0.2, 0], 42, 'sine'],
  [bar(62), [-0.8, 4.2, 11.8], [0, 0.1, 0], 42, 'inOut'],
  [bar(63) - 0.05, [1.9, 1.1, 7.8], [1.55, 0.95, 0], 42, 'inOut'],
  [bar(64) + 0.1, [0.2, 1.5, 11.8], [0, 0.7, 0], 42, 'sine'],
  [bar(65) - 0.1, [0, 1.9, 11.4], [0, 1.3, 0], 42, 'inOut'],
  [bar(66), [0, 1.0, 11.6], [0, 2.5, 0], 42, 'sine'],
  [bar(70) - 0.1, [0.4, 1.1, 10.8], [0.3, 2.4, 0], 42, 'inOut'],
  [bar(70) + 1.0, [1.75, 1.2, 6.4], [1.55, 1.35, 0], 42, 'sine'],
  [bar(72) - 0.1, [1.2, 0.4, 8.4], [0.6, 0.0, 0], 40, 'inOut'],
  [bar(73) - 0.1, [0, 0, 7.0], [0, 0, 0], 40, 'sine'],
  [DUR, [0, 0, 5.8], [0, 0, 0], 38, 'sine'],
];

const camera = new THREE.PerspectiveCamera(40, 1920 / 1080, 0.05, 200);
const _p = new THREE.Vector3(), _l = new THREE.Vector3();
function camAt(t) {
  let k = 0; while (k < CAM.length - 2 && CAM[k + 1][0] <= t) k++;
  const A = CAM[k], B = CAM[k + 1], u = clamp((t - A[0]) / (B[0] - A[0])), e = E[A[4]](u);
  _p.set(lerp(A[1][0], B[1][0], e), lerp(A[1][1], B[1][1], e), lerp(A[1][2], B[1][2], e));
  _l.set(lerp(A[2][0], B[2][0], e), lerp(A[2][1], B[2][1], e), lerp(A[2][2], B[2][2], e));
  const fov = lerp(A[3], B[3], e);
  // slow drift + beat punch
  const dx = 0.14 * Math.sin(t * 0.21), dy = 0.08 * Math.sin(t * 0.17 + 1);
  _p.x += dx; _p.y += dy;
  const punch = 1 - 0.016 * beatEnv(t) * energy(t) - 0.045 * hitEnv(t);
  _p.sub(_l).multiplyScalar(punch).add(_l);
  camera.position.copy(_p); camera.fov = fov; camera.updateProjectionMatrix(); camera.lookAt(_l);
  const sh = 0.004 * hitEnv(t); camera.rotation.z += sh * Math.sin(t * 90);
  camera.updateMatrixWorld(true);   // 文字标签要用这一帧的镜头来投影
}

// ---------------------------------------------------------------- three setup
const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, alpha: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(1); renderer.setSize(1920, 1080, false); renderer.autoClear = false;
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
const scene = new THREE.Scene();

const VERT = `
attribute vec4 aCol; attribute float aSize; uniform float uPx; uniform float uSize; uniform float uGain; varying vec4 vCol;
void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); float dz = max(-mv.z, 0.05);
  float ps = aSize * uSize * uPx / dz; vCol = aCol; vCol.a *= uGain * smoothstep(0.25, 1.4, dz);
  if (ps > 70.0) { vCol.a *= (70.0/ps)*(70.0/ps); ps = 70.0; } if (ps < 1.3) { vCol.a *= ps/1.3; ps = 1.3; }
  gl_PointSize = ps; gl_Position = projectionMatrix * mv; if (vCol.a < 0.002) gl_Position = vec4(2.0,2.0,2.0,1.0); }`;
const FRAG = `
varying vec4 vCol; void main(){ vec2 d = gl_PointCoord*2.0-1.0; float r2 = dot(d,d); if (r2 > 1.0) discard;
  float k = (exp(-r2*13.0) + exp(-r2*3.2)*0.2) * vCol.a; gl_FragColor = vec4(vCol.rgb*k, 1.0); }`;
const ADD = { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true, depthTest: false, depthWrite: false };
const ptMat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { uPx: { value: 1 }, uSize: { value: 1 }, uGain: { value: 1 } }, ...ADD });

const pos = new Float32Array(N * 3), colA = new Float32Array(N * 4), sizeA = new Float32Array(N);
const geo = new THREE.BufferGeometry();
geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
geo.setAttribute('aCol', new THREE.BufferAttribute(colA, 4).setUsage(THREE.DynamicDrawUsage));
geo.setAttribute('aSize', new THREE.BufferAttribute(sizeA, 1).setUsage(THREE.DynamicDrawUsage));
const points = new THREE.Points(geo, ptMat); points.frustumCulled = false; scene.add(points);

// dust
const ND = 2600, dpos = new Float32Array(ND * 3), dcol = new Float32Array(ND * 4), dsz = new Float32Array(ND);
for (let k = 0; k < ND; k++) {
  const r = 9 + 34 * Math.pow(rnd(), 0.8), th = rnd() * TAU, u = rnd() * 2 - 1, s = Math.sqrt(1 - u * u);
  dpos[k * 3] = Math.cos(th) * s * r; dpos[k * 3 + 1] = u * r * 0.7; dpos[k * 3 + 2] = Math.sin(th) * s * r;
  const c = rnd() < 0.7 ? GOLD : DGOLD; const a = 0.1 + 0.22 * Math.pow(rnd(), 2);
  dcol.set([c[0], c[1], c[2], a], k * 4); dsz[k] = 0.8 + 1.6 * Math.pow(rnd(), 3);
}
const dgeo = new THREE.BufferGeometry();
dgeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3)); dgeo.setAttribute('aCol', new THREE.BufferAttribute(dcol, 4)); dgeo.setAttribute('aSize', new THREE.BufferAttribute(dsz, 1));
const dust = new THREE.Points(dgeo, ptMat); dust.frustumCulled = false; scene.add(dust);

// lines
const MAXSEG = 24000, lpos = new Float32Array(MAXSEG * 6), lcol = new Float32Array(MAXSEG * 6);
const lgeo = new THREE.BufferGeometry();
lgeo.setAttribute('position', new THREE.BufferAttribute(lpos, 3).setUsage(THREE.DynamicDrawUsage));
lgeo.setAttribute('color', new THREE.BufferAttribute(lcol, 3).setUsage(THREE.DynamicDrawUsage));
const lmat = new THREE.LineBasicMaterial({ vertexColors: true, ...ADD });
const lines = new THREE.LineSegments(lgeo, lmat); lines.frustumCulled = false; scene.add(lines);
let nseg = 0;
function seg(ax, ay, az, bx, by, bz, c, a, c2 = c, a2 = a) {
  if (nseg >= MAXSEG || (a <= 0.002 && a2 <= 0.002)) return;
  const k = nseg * 6; lpos[k] = ax; lpos[k + 1] = ay; lpos[k + 2] = az; lpos[k + 3] = bx; lpos[k + 4] = by; lpos[k + 5] = bz;
  lcol[k] = c[0] * a; lcol[k + 1] = c[1] * a; lcol[k + 2] = c[2] * a; lcol[k + 3] = c2[0] * a2; lcol[k + 4] = c2[1] * a2; lcol[k + 5] = c2[2] * a2; nseg++;
}
const _a = new Float32Array(8), _b = new Float32Array(8);
function circle(cx, cy, cz, r, n, c, a, plane = 'xy', prog = 1, startAng = Math.PI / 2, tilt = 0) {
  const m = Math.max(1, Math.round(n * prog));
  for (let k = 0; k < m; k++) {
    const t0 = startAng + (k / n) * TAU, t1 = startAng + ((k + 1) / n) * TAU;
    if (plane === 'xy') { _a[0] = Math.cos(t0) * r; _a[1] = Math.sin(t0) * r; _a[2] = 0; _b[0] = Math.cos(t1) * r; _b[1] = Math.sin(t1) * r; _b[2] = 0; }
    else { _a[0] = Math.cos(t0) * r; _a[1] = 0; _a[2] = Math.sin(t0) * r; _b[0] = Math.cos(t1) * r; _b[1] = 0; _b[2] = Math.sin(t1) * r; }
    if (tilt) { rotX(_a, tilt); rotX(_b, tilt); }
    seg(cx + _a[0], cy + _a[1], cz + _a[2], cx + _b[0], cy + _b[1], cz + _b[2], c, a);
  }
}

function buildLines(t) {
  nseg = 0;
  const win = (s, e, fi = 0.4, fo = 0.4) => clamp((t - s) / fi) * (1 - clamp((t - (e - fo)) / fo));
  // 开场：太阳到眼睛那一路
  let w = win(0.9, bar(1) + 0.2, 0.8, 0.4);
  if (w > 0) seg(SUN_OUT[0], SUN_OUT[1], SUN_OUT[2], EYE[0], EYE[1], EYE[2], BGOLD, 0.1 * w, WHITE, 0.22 * w);
  // 更高处照下来的光：从那一层落到正亮着的那一格
  w = srcVis(t);
  if (w > 0.001) {
    const lx = litX(t), y = SRC[1] - 0.5;
    seg(SRC[0], y, SRC[2], lx - FW / 2, FH / 2, 0, WHITE, 0.32 * w, BGOLD, 0.2 * w);
    seg(SRC[0], y, SRC[2], lx + FW / 2, FH / 2, 0, WHITE, 0.32 * w, BGOLD, 0.2 * w);
    seg(SRC[0], y, SRC[2], lx, FH / 2, 0, WHITE, 0.45 * w, WHITE, 0.3 * w);
  }
  // 因果的网：每两格之间一道弧
  const S = stripState(t);
  if (S.n1 > 0.001 || S.nA > 0.001) {
    for (const [a, b] of PAIRS) {
      const al = (a === 2 && b === 7) ? Math.max(S.n1, S.nA) : S.nA; if (al < 0.002) continue;
      let px = 0, py = 0, pz = 0;
      for (let k = 0; k <= 22; k++) { arcPt(a, b, k / 22, _a); if (k) seg(px, py, pz, _a[0], _a[1], _a[2], BGOLD, 0.2 * al, BGOLD, 0.2 * al); px = _a[0]; py = _a[1]; pz = _a[2]; }
    }
  }
  // 门缝
  if (S.sl > 0.001) { for (const x of [-0.5, 0.5]) seg(x, -1.15, 0.9, x, 1.15, 0.9, BGOLD, 0.5 * S.sl, BGOLD, 0.5 * S.sl); }
  // 地面（杯子落地）
  w = win(bar(24, 2), bar(27) + 0.3, 0.6, 0.5);
  if (w > 0) circle(0, FLOOR, 0, 2.8, 90, GOLD, 0.12 * w, 'xz');
  // 日志的底线
  w = win(bar(27), bar(29) + 0.2, 0.5, 0.5);
  if (w > 0) seg(LOGX0 - 0.45, LOGY - 0.22, 0, LOGX0 + (LOGN - 0.5) * LOGDX, LOGY - 0.22, 0, BGOLD, 0.2 * w, GOLD, 0.02 * w);
  // 过去推着你
  w = win(bar(40) + 0.3, bar(43) + 0.2, 0.8, 0.3);
  if (w > 0) { const g = sstep(bar(40), bar(43), t); for (let c = 1; c <= 6; c++) seg(ghostX(c) + 0.2, PFY + CHEST, ghostZ(c), PUSHX - 0.2, PFY + CHEST, PUSHZ, GREY, (0.05 + 0.1 * g) * w, BGOLD, (0.1 + 0.3 * g) * w); }
  // 此刻连着四格过去
  w = win(bar(44) + 0.3, bar(51) + 0.3, 0.6, 0.6);
  if (w > 0) {
    for (let j = 0; j < 4; j++) { const tu = turned(t, j), c = tu > 0.5 ? BGOLD : WARN; seg(0, PCHEST, 0, PF[j][0], PF[j][1] - FH / 2, PFZ, WHITE, 0.3 * w, c, (0.18 + 0.15 * tu) * w); }
    for (let j = 0; j < 3; j++) seg(PF[j][0], PF[j][1], PFZ, PF[j + 1][0], PF[j + 1][1], PFZ, GOLD, 0.08 * w, GOLD, 0.08 * w);
  }
  lgeo.setDrawRange(0, nseg * 2); lgeo.attributes.position.needsUpdate = true; lgeo.attributes.color.needsUpdate = true;
}

// ---------------------------------------------------------------- bloom (low-res blur, additive composite)
const BW = 480, BH = 270;
const rtA = new THREE.WebGLRenderTarget(BW, BH, { depthBuffer: false }), rtB = new THREE.WebGLRenderTarget(BW, BH, { depthBuffer: false });
const quadGeo = new THREE.BufferGeometry(); quadGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
const QV = `varying vec2 vUv; void main(){ vUv = position.xy*0.5+0.5; gl_Position = vec4(position.xy,0.0,1.0); }`;
const blurMat = new THREE.ShaderMaterial({ vertexShader: QV, depthTest: false, depthWrite: false, uniforms: { tex: { value: null }, dir: { value: new THREE.Vector2() } },
  fragmentShader: `uniform sampler2D tex; uniform vec2 dir; varying vec2 vUv; void main(){ vec3 c = texture2D(tex,vUv).rgb*0.2270;
    c += (texture2D(tex,vUv+dir*1.3846).rgb + texture2D(tex,vUv-dir*1.3846).rgb)*0.3162; c += (texture2D(tex,vUv+dir*3.2308).rgb + texture2D(tex,vUv-dir*3.2308).rgb)*0.0703; gl_FragColor = vec4(c,1.0); }` });
const compMat = new THREE.ShaderMaterial({ vertexShader: QV, depthTest: false, depthWrite: false, uniforms: { tex: { value: null }, k: { value: 0.7 } }, ...ADD,
  fragmentShader: `uniform sampler2D tex; uniform float k; varying vec2 vUv; void main(){ vec3 c = texture2D(tex,vUv).rgb; gl_FragColor = vec4(c*k,1.0); }` });
// post: multiplicative grade (vignette, subtitle shade, end fade) + additive grain/flash
const MUL = { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, transparent: true, depthTest: false, depthWrite: false };
const gradeMat = new THREE.ShaderMaterial({ vertexShader: QV, uniforms: { fade: { value: 0 } }, ...MUL,
  fragmentShader: `uniform float fade; varying vec2 vUv; void main(){ vec2 d = (vUv-vec2(0.5,0.52))*vec2(1.0/0.75,1.0/0.70); float r = length(d);
    float vig = 1.0 - 0.5*smoothstep(0.55,0.88,r) - 0.22*smoothstep(0.88,1.0,r);
    float sh = 1.0 - 0.42*smoothstep(0.30,0.0,vUv.y) ; gl_FragColor = vec4(vec3(vig*sh*(1.0-fade)),1.0); }` });
const fxMat = new THREE.ShaderMaterial({ vertexShader: QV, uniforms: { flash: { value: 0 }, seed: { value: 0 }, grain: { value: 0.03 } }, ...ADD,
  fragmentShader: `uniform float flash; uniform float seed; uniform float grain; varying vec2 vUv;
    float h(vec2 p){ p = fract(p*vec2(123.34, 456.21)+seed); p += dot(p, p+45.32); return fract(p.x*p.y); }
    void main(){ float r = length((vUv-0.5)*vec2(1.0,0.5625))*2.0; vec3 fl = mix(vec3(1.0,0.965,0.886), vec3(0.902,0.784,0.549), clamp(r,0.0,1.0)) * flash * (1.0-0.4*r);
      float g = h(floor(vUv*vec2(1920.0,1080.0))) * grain; gl_FragColor = vec4(fl + vec3(g*0.95,g*0.9,g*0.8), 1.0); }` });
const quad = new THREE.Mesh(quadGeo, blurMat); quad.frustumCulled = false; const qscene = new THREE.Scene(); qscene.add(quad); const qcam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
function blur(src, dst, dx, dy) { blurMat.uniforms.tex.value = src.texture; blurMat.uniforms.dir.value.set(dx / BW, dy / BH); quad.material = blurMat; renderer.setRenderTarget(dst); renderer.render(qscene, qcam); }

// ---------------------------------------------------------------- particles update
const O = new Float32Array(8), P = new Float32Array(8);
function updateParticles(t) {
  let k = 0; while (k < FORMS.length - 1 && FORMS[k + 1].t <= t) k++;
  const F = FORMS[k], Fp = k > 0 ? FORMS[k - 1] : null;
  for (let i = 0; i < N; i++) {
    F.f(i, t, O);
    if (Fp && F.md > 0) {
      const p = clamp((t - F.t - S4[i] * F.st) / F.md);
      if (p < 1) { Fp.f(i, t, P); const e = F.ease(p); for (let q = 0; q < 8; q++) O[q] = lerp(P[q], O[q], e); }
    }
    pos[i * 3] = O[0]; pos[i * 3 + 1] = O[1]; pos[i * 3 + 2] = O[2];
    colA[i * 4] = O[3]; colA[i * 4 + 1] = O[4]; colA[i * 4 + 2] = O[5]; colA[i * 4 + 3] = O[6];
    sizeA[i] = SIZE[i] * O[7];
  }
  geo.attributes.position.needsUpdate = true; geo.attributes.aCol.needsUpdate = true; geo.attributes.aSize.needsUpdate = true;
}

// ---------------------------------------------------------------- text
const layer = document.getElementById('texts'), subEl = document.getElementById('sub');
const subWrap = document.getElementById('subwrap');
const NUMRE = /([0-9][0-9,.]*)/g;
function spanify(el, text, cls = '') {
  el.innerHTML = '';
  const spans = [];
  for (const ch of [...text]) { const s = document.createElement('span'); s.textContent = ch; if (/[0-9]/.test(ch)) s.className = 'gold'; if (cls) s.classList.add(cls); el.appendChild(s); spans.push(s); }
  return spans;
}
const ITEMS = [];
for (const it of TEXT) {
  if (it.type === 'sub') { ITEMS.push(it); continue; }
  const el = document.createElement('div'); el.style.opacity = 0; layer.appendChild(el); it.el = el; ITEMS.push(it);
  if (it.type === 'big') {
    el.className = 'blk big' + (it.noback ? ' nob' : '');
    if (it.top) { const tp = document.createElement('div'); tp.className = 'top'; tp.textContent = it.top; el.appendChild(tp); it.topEl = tp; }
    const mn = document.createElement('div'); mn.className = 'main'; const nch = [...it.main].length; mn.style.fontSize = Math.min(it.size || 168, Math.floor(1240 / (nch * 1.07))) + 'px'; el.appendChild(mn); it.spans = spanify(mn, it.main);
  } else if (it.type === 'title') {
    el.className = 'blk title';
    const mn = document.createElement('div'); mn.className = 'main'; el.appendChild(mn); it.spans = spanify(mn, '时间');
    const en = document.createElement('div'); en.className = 'en'; en.textContent = 'What is Time'; el.appendChild(en); it.en = en;
    const ru = document.createElement('div'); ru.className = 'rule'; el.appendChild(ru); it.rule = ru;
  } else if (it.type === 'count') {
    el.className = 'blk count';
    el.innerHTML = `<div class="top">${it.top}</div><div><span class="num"></span>${it.unit ? `<span class="unit">${it.unit}</span>` : ''}${it.after ? `<span class="after">${it.after}</span>` : ''}</div>`;
    it.num = el.querySelector('.num');
  } else if (it.type === 'chap') {
    el.className = 'chap'; el.innerHTML = `<span class="n">${it.num}</span><span class="t">${it.text}</span>`;
  } else if (it.type === 'label') {
    el.className = 'label' + (it.dim ? ' dim' : ''); el.textContent = it.text; if (it.size) el.style.fontSize = it.size + 'px';
  } else if (it.type === 'tag') {
    el.className = 'tag'; el.textContent = it.text;
  } else if (it.type === 'stack') {
    el.className = 'ov'; it.lineEls = it.lines.map((ln, j) => { const d = document.createElement('div'); d.className = 'stack'; d.style.top = (300 + j * 96) + 'px'; d.textContent = ln.text; d.style.opacity = 0; el.appendChild(d); return d; });
  } else if (it.type === 'peel') {
    el.className = 'tag peel'; el.textContent = it.text;
  } else if (it.type === 'final') {
    el.className = 'final'; it.spans = spanify(el, it.text);
  }
}
const _v = new THREE.Vector3();
function project(x, y, z) { _v.set(x, y, z).project(camera); return [(_v.x + 1) * 960, (1 - _v.y) * 540, _v.z]; }
function anchor(name, t) {
  if (name === 'lit') { const S = stripState(t); return project(S.lx + S.sc, FH / 2 + 0.3, 0); }
  if (name.startsWith('age')) { const f = AGEF[+name.slice(3)]; return project(fx(f), FH / 2 + 0.5, 0); }
  if (name.startsWith('pf')) { const j = +name.slice(2), [cx, cy] = PF[j]; return project(cx + (j < 2 ? -1 : 1) * (FW / 2 + 0.06), cy, PFZ); }
  return [960, 540, 0];
}
const SIDE = { u: 'translate(-50%,-100%)', d: 'translate(-50%,0)', l: 'translate(-100%,-50%)', r: 'translate(0,-50%)', c: 'translate(-50%,-50%)' };
function envIO(t, s, e, fi = 0.35, fo = 0.35) { return clamp((t - s) / fi) * (1 - clamp((t - (e - fo)) / fo)); }
function revealSpans(spans, t, at, step = 0.05, dur = 0.42, drop = 26) {
  spans.forEach((sp, k) => {
    const u = clamp((t - (at + k * step)) / dur), e = E.out(u);
    sp.style.opacity = u; sp.style.transform = `translateY(${(-drop * (1 - e)).toFixed(1)}px) scale(${(1.22 - 0.22 * e).toFixed(3)})`; sp.style.filter = u < 1 ? `blur(${(10 * (1 - e)).toFixed(1)}px)` : 'none';
  });
}
let lastSub = null;
let FOCUS = 0;
function updateText(t) {
  let activeSub = null; FOCUS = 0;
  for (const it of ITEMS) {
    const on = t >= it.s - 0.05 && t <= it.e + 0.05;
    if (it.type === 'sub') { if (on) activeSub = it; continue; }
    const el = it.el;
    if (!on) { if (el.style.opacity !== '0') el.style.opacity = 0; continue; }
    const fo = 1 - clamp((t - (it.e - 0.32)) / 0.32);
    if (it.type === 'big' || it.type === 'count' || it.type === 'title') FOCUS = Math.max(FOCUS, clamp((t - it.s) / 0.4) * fo);
    switch (it.type) {
      case 'big': {
        const ti = it.topEl ? clamp((t - it.s) / 0.35) : 1;
        el.style.opacity = fo; el.style.filter = fo < 1 ? `blur(${(8 * (1 - fo)).toFixed(1)}px)` : 'none';
        if (it.topEl) { it.topEl.style.opacity = ti; it.topEl.style.transform = `translateY(${(14 * (1 - E.out(ti))).toFixed(1)}px)`; }
        revealSpans(it.spans, t, it.at);
        break;
      }
      case 'title': {
        el.style.opacity = fo; el.style.filter = fo < 1 ? `blur(${(8 * (1 - fo)).toFixed(1)}px)` : 'none';
        revealSpans(it.spans, t, it.s + 0.05, 0.16, 0.6, 30);
        const ue = E.out(clamp((t - it.s - 0.45) / 0.6)); it.en.style.opacity = ue; it.en.style.letterSpacing = (0.3 - 0.22 * ue).toFixed(3) + 'em';
        it.rule.style.width = (420 * E.inOut(clamp((t - it.s - 0.3) / 0.9))).toFixed(0) + 'px';
        break;
      }
      case 'count': {
        const fi = clamp((t - it.s) / 0.3); el.style.opacity = fi * fo; el.style.transform = `translate(-50%,-50%) scale(${(1 + 0.04 * beatEnv(t)).toFixed(3)})`;
        const v = it.from + (it.to - it.from) * E.out(clamp((t - it.s - 0.1) / it.dur));
        it.num.textContent = it.dec ? v.toFixed(it.dec) : Math.round(v).toLocaleString('en-US');
        break;
      }
      case 'chap': { const fi = clamp((t - it.s) / 0.35); el.style.opacity = fi * fo; el.style.transform = `translateX(${(-18 * (1 - E.out(fi))).toFixed(1)}px)`; break; }
      case 'label': {
        const fi = clamp((t - it.s) / 0.3), [x, y] = anchor(it.anchor, t), side = it.side || 'c';
        const m = side === 'u' ? [0, -14] : side === 'd' ? [0, 14] : side === 'l' ? [-18, 0] : side === 'r' ? [18, 0] : [0, 0];
        el.style.left = (x + m[0]).toFixed(1) + 'px'; el.style.top = (y + m[1]).toFixed(1) + 'px';
        const zone = (1 - sstep(840, 880, y)) * sstep(40, 90, y) * sstep(40, 120, x) * (1 - sstep(1800, 1880, x));
        let pop = it.pop ? 1 + 0.35 * (1 - E.out(clamp((t - it.s) / 0.22))) : 1;
        if (it.turnAt) { const tt = t - it.turnAt; el.style.color = tt >= 0 ? '#f3e1b6' : '#e39a86'; if (tt >= 0) pop += 0.3 * Math.exp(-tt * 6); }
        el.style.transform = SIDE[side] + (it.pop ? ` scale(${pop.toFixed(3)})` : ''); el.style.opacity = fi * fo * zone; el.style.filter = fi < 1 ? `blur(${(6 * (1 - fi)).toFixed(1)}px)` : 'none';
        break;
      }
      case 'tag': {
        const [cx, cy] = project(0, 0.05, 0); const fx = it.from[0] * 1920, fy = it.from[1] * 1080;
        const p = clamp((t - it.s) / (it.hit - it.s)), e = E.in2(p), post = clamp((t - it.hit) / 0.45);
        const x = lerp(fx, lerp(fx, cx, 0.72), e), y = lerp(fy, lerp(fy, cy, 0.72), e);
        el.style.left = x.toFixed(1) + 'px'; el.style.top = y.toFixed(1) + 'px';
        el.style.transform = `translate(-50%,-50%) scale(${(1 + 0.7 * E.out(post)).toFixed(3)})`;
        el.style.opacity = clamp(p * 4) * (1 - post); el.style.filter = post > 0 ? `blur(${(16 * post).toFixed(1)}px)` : 'none';
        el.style.color = post > 0 ? '#e0644c' : '#9a9284';
        break;
      }
      case 'stack': {
        el.style.opacity = fo;
        it.lines.forEach((ln, j) => { const u = clamp((t - ln.at) / 0.45), d = it.lineEls[j]; d.style.opacity = u; d.style.transform = `translateY(${(16 * (1 - E.out(u))).toFixed(1)}px)`; d.style.filter = u < 1 ? `blur(${(8 * (1 - u)).toFixed(1)}px)` : 'none';
          d.style.color = j === Math.floor(clamp((t - it.lines[0].at) / (it.lines[1].at - it.lines[0].at), 0, 2)) ? '#eee7da' : '#b9b0a0'; });
        break;
      }
      case 'peel': {
        const [x, y] = anchor('peel' + it.k, t), side = it.k % 2 ? 'r' : 'l', pin = clamp((t - it.s) / 0.12), p = clamp((t - it.s - 0.05) / 0.85);
        el.style.left = (x + (side === 'r' ? 18 : -18)).toFixed(1) + 'px'; el.style.top = (y + 260 * E.in2(p)).toFixed(1) + 'px';
        el.style.transform = SIDE[side] + ` scale(${(1.25 - 0.25 * E.out(pin)).toFixed(3)})`; el.style.opacity = pin * (1 - p); el.style.color = '#e6c88c';
        break;
      }
      case 'final': { el.style.opacity = 1; revealSpans(it.spans, t, it.s + 0.1, 0.07, 0.6, 18); break; }
    }
  }
  if (activeSub) {
    if (lastSub !== activeSub) { subEl.textContent = activeSub.text; lastSub = activeSub; }
    const op = envIO(t, activeSub.s, activeSub.e, 0.25, 0.25); subEl.style.opacity = op; subEl.style.transform = `translateY(${(8 * (1 - E.out(clamp((t - activeSub.s) / 0.3)))).toFixed(1)}px)`;
  } else subEl.style.opacity = 0;
}

// ---------------------------------------------------------------- frame
let lastT = -1;
function renderAt(t) {
  t = clamp(t, 0, DUR);
  lastT = t;
  camAt(t);
  updateText(t);
  const gain = 1 - 0.42 * FOCUS; ptMat.uniforms.uGain.value = gain; lmat.color.setScalar(gain);
  updateParticles(t);
  buildLines(t);
  dust.rotation.y = 0.012 * t; dust.rotation.x = 0.004 * t;
  const pxBase = (540 / Math.tan((camera.fov * Math.PI) / 360)) * 0.045;
  const sz = 1 + 0.2 * beatEnv(t) * energy(t) + 0.35 * hitEnv(t);
  // bloom pass (low res)
  ptMat.uniforms.uPx.value = pxBase * (BW / 1920); ptMat.uniforms.uSize.value = sz * 1.6;
  renderer.setRenderTarget(rtA); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera);
  blur(rtA, rtB, 1, 0); blur(rtB, rtA, 0, 1); blur(rtA, rtB, 2, 0); blur(rtB, rtA, 0, 2);
  // main pass
  ptMat.uniforms.uPx.value = pxBase; ptMat.uniforms.uSize.value = sz;
  renderer.setRenderTarget(null); renderer.setClearColor(0x050404, 1); renderer.clear(); renderer.render(scene, camera);
  compMat.uniforms.tex.value = rtA.texture; compMat.uniforms.k.value = 0.75 + 0.3 * hitEnv(t); quad.material = compMat; renderer.render(qscene, qcam);
  const fade = sstep(DUR - 1.5, DUR - 0.05, t);
  fxMat.uniforms.flash.value = flashAmt(t); fxMat.uniforms.seed.value = frac(t * 7.31); quad.material = fxMat; renderer.render(qscene, qcam);
  gradeMat.uniforms.fade.value = fade; quad.material = gradeMat; renderer.render(qscene, qcam);
  layer.style.opacity = subWrap.style.opacity = (1 - fade).toFixed(3);
  document.documentElement.style.setProperty('--bk', clamp(1 - flashAmt(t) * 2.4).toFixed(3));
}
window.renderAt = renderAt;
window.DUR = DUR;
window.MARKS = { bar: (k, b) => bar(k, b) };

// ---------------------------------------------------------------- boot
(async () => {
  try {
    const ALL = '时间What is Time' + TEXT.map((it) => [it.top, it.main, it.text, ...(it.lines || []).map((l) => l.text)].filter(Boolean).join('')).join('') + '0123456789.%';
    await Promise.all([
      document.fonts.load('300 100px "Noto Serif SC"', ALL), document.fonts.load('500 46px "Noto Serif SC"', ALL),
      document.fonts.load('400 100px EBG', '0123456789.%'), document.fonts.load('italic 400 40px EBG', 'What is Time'),
    ]);
    await document.fonts.ready;
  } catch (e) { console.warn('font load', e); }
  renderAt(0);
  window.__ready = true;
  // live preview when opened in a browser without the renderer driving it
  if (!navigator.webdriver) { const t0 = performance.now(); const loop = () => { renderAt(((performance.now() - t0) / 1000) % DUR); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
})();
