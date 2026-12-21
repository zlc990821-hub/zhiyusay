// 《记忆》 — 确定性的粒子片。window.renderAt(t) 画出第 t 秒那一帧。引擎沿用《生命》（两万个金色粒子连续变形 + 文字层）。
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
const rnd = mulberry32(20261221);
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
const SOFTFLASH = [bar(0), bar(1), bar(2), bar(3), bar(9), bar(10), bar(11), bar(12), bar(13), bar(15), bar(17), bar(19), bar(20), bar(22), bar(23), bar(25), bar(26), bar(27), bar(29), bar(30), bar(31), bar(33), bar(35), bar(36), bar(37), bar(38), bar(39), bar(41), bar(51), bar(53), bar(55), bar(56), bar(59), bar(61), bar(62), bar(63), bar(65), bar(66), bar(70), bar(73)];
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
const FL = -1.9;                                         // 地面
const hsh = (n, k = 0) => frac(Math.sin(n * 12.9898 + k * 78.233 + 0.5) * 43758.5453);
const HEADY = 4.06, CHESTY = 3.3;                        // 脚底为 0、缩放 1 时，头和胸口的高度
const FIRE = [0.98, 0.5, 0.26];
// 人：缩放 s，脚踩在 fy；figFace 再让他面朝 ang
function figAt(i, t, o, s, ox, fy, oz = 0, k = i) { humanAt(i, t, o, k); o[0] = o[0] * s + ox; o[1] = (o[1] + 2.2) * s + fy; o[2] = o[2] * s + oz; }
function figFace(i, t, o, s, ox, fy, oz, ang, k = i) { humanAt(i, t, o, k); o[0] *= s; o[1] = (o[1] + 2.2) * s; o[2] *= s; rotY(o, ang); o[0] += ox; o[1] += fy; o[2] += oz; }
const faceTo = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
function along(o, ax, ay, az, bx, by, bz, u, bulge = 0) { o[0] = lerp(ax, bx, u); o[1] = lerp(ay, by, u) + bulge * 4 * u * (1 - u); o[2] = lerp(az, bz, u); }
function jit(o, i, r) { o[0] += G1[i] * r; o[1] += G2[i] * r; o[2] += G3[i] * r; }
function rectPt(u, cx, cy, w, h, o) {
  const P = 2 * (w + h), d = u * P;
  if (d < w) { o[0] = cx - w / 2 + d; o[1] = cy - h / 2; }
  else if (d < w + h) { o[0] = cx + w / 2; o[1] = cy - h / 2 + (d - w); }
  else if (d < 2 * w + h) { o[0] = cx + w / 2 - (d - w - h); o[1] = cy + h / 2; }
  else { o[0] = cx - w / 2; o[1] = cy + h / 2 - (d - 2 * w - h); }
}
function kv(t, list, d = 0.3) { let v = list[0][1]; for (let k = 1; k < list.length; k++) { const q = clamp((t - list[k][0]) / (list[k][2] ?? d)); if (q <= 0) break; v = lerp(v, list[k][1], E.out(q)); } return v; }
function hide(o, x = 0, y = 0, z = 0) { o[0] = x; o[1] = y; o[2] = z; setC(o, GOLD, 0, 1); }

// ---------------------------------------------------------------- 《记忆》公用的小部件
const SIL = [0.80, 0.88, 0.95];                          // 冷白：被改过的那一版
function starAt(i, t, o, a = 1) {
  o[0] = -15 + 30 * S1[i]; o[1] = -3 + 11 * S2[i]; o[2] = -9 - 7 * S3[i];
  setC(o, S4[i] < 0.2 ? WHITE : BGOLD, a * (0.03 + 0.14 * Math.pow(0.5 + 0.5 * Math.sin(t * (1 + 2 * S4[i]) + S1[i] * 40), 3)), 0.7);
}
// 真的汉字：开机时用字体把每个字画到画布上，取像素点（boot 里填）
const TXT = new Map();
const TXT_CHARS = '床前明月光举头望看山撞上碎';
function sampleChar(ch, px = 150) {
  const W = Math.round(px * 1.3), cv = document.createElement('canvas'); cv.width = cv.height = W;
  const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `500 ${px}px "Noto Serif SC"`; g.fillText(ch, W / 2, W / 2 + px * 0.04);
  const d = g.getImageData(0, 0, W, W).data, P = [];
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 150) P.push((x - W / 2) / px, -(y - W / 2) / px);
  return new Float32Array(P);
}
function charPt(ch, i, o, cx, cy, cz, sc) {
  const P = TXT.get(ch); if (!P || !P.length) { hide(o, cx, cy, cz); return; }
  const n = P.length / 2, k = (i * 7919 + 17) % n;
  o[0] = cx + P[2 * k] * sc + G1[i] * 0.004; o[1] = cy + P[2 * k + 1] * sc + G2[i] * 0.004; o[2] = cz + G3[i] * 0.01;
}
// 线段画的小图形（-1..1 的格子里），按长度均匀撒点；u 是沿着笔画走的进度
function arcSegs(cx, cy, r, a0, a1, n, sx = 1) { const L = []; for (let k = 0; k < n; k++) { const t0 = a0 + (a1 - a0) * k / n, t1 = a0 + (a1 - a0) * (k + 1) / n; L.push([cx + Math.cos(t0) * r * sx, cy + Math.sin(t0) * r, cx + Math.cos(t1) * r * sx, cy + Math.sin(t1) * r]); } return L; }
function box(x0, y0, x1, y1) { return [[x0, y0, x1, y0], [x1, y0, x1, y1], [x1, y1, x0, y1], [x0, y1, x0, y0]]; }
function mkShape(L) { const cum = [0]; for (const s of L) cum.push(cum[cum.length - 1] + Math.hypot(s[2] - s[0], s[3] - s[1])); return { L, cum, tot: cum[cum.length - 1] }; }
function carSegs(dx, dy, sc, flip) {
  const f = flip ? -1 : 1, L = [...box(-1, -0.3, 1, 0.2), [-0.5, 0.2, -0.3, 0.62], [-0.3, 0.62, 0.42, 0.62], [0.42, 0.62, 0.62, 0.2], ...arcSegs(-0.55, -0.3, 0.22, 0, TAU, 8), ...arcSegs(0.55, -0.3, 0.22, 0, TAU, 8)];
  return L.map((s) => [dx + s[0] * sc * f, dy + s[1] * sc, dx + s[2] * sc * f, dy + s[3] * sc]);
}
const SH = {
  crash: mkShape([...carSegs(-0.5, -0.1, 0.45, false), ...carSegs(0.5, -0.1, 0.45, true), [-1, -0.42, 1, -0.42]]),
  window: mkShape([...box(-0.6, -0.6, 0.6, 0.6), [-0.3, -0.6, -0.3, 0.6], [0, -0.6, 0, 0.6], [0.3, -0.6, 0.3, 0.6]]),
  tv: mkShape([...box(-0.75, -0.5, 0.75, 0.45), ...box(-0.6, -0.36, 0.6, 0.32), [-0.2, 0.45, -0.45, 0.8], [0.2, 0.45, 0.45, 0.8], [-0.35, -0.5, -0.5, -0.75], [0.35, -0.5, 0.5, -0.75]]),
  candle: mkShape([...box(-0.16, -0.8, 0.16, 0.15), ...arcSegs(0, 0.42, 0.2, -1.3, 4.44, 10, 0.6), [-0.5, -0.8, 0.5, -0.8]]),
  mic: mkShape([...arcSegs(0, 0.35, 0.25, 0, TAU, 10), [0, 0.1, 0, -0.55], [-0.5, -0.55, 0.5, -0.55], ...box(-0.55, -0.8, 0.55, -0.55)]),
  house: mkShape([...box(-0.85, -0.7, 0.05, 0.05), [-0.98, 0.0, -0.4, 0.55], [-0.4, 0.55, 0.18, 0.0], ...box(-0.5, -0.7, -0.25, -0.3), [0.55, -0.7, 0.55, -0.15], ...arcSegs(0.55, 0.18, 0.36, 0, TAU, 10), [-1, -0.7, 1, -0.7]]),
  house2: mkShape([...box(-0.85, -0.7, 0.05, 0.05), [-0.98, 0.05, 0.18, 0.05], [-0.8, 0.05, -0.8, 0.35], [-0.8, 0.35, 0.0, 0.35], ...box(-0.5, -0.7, -0.25, -0.3), ...arcSegs(0.62, 0.45, 0.2, 0, TAU, 8), [-1, -0.7, 1, -0.7]]),
};
function shapePt(S, u, o, cx, cy, cz, sc) {
  const d = u * S.tot; let lo = 0, hi = S.L.length - 1;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (S.cum[m] <= d) lo = m; else hi = m - 1; }
  const s = S.L[lo], len = S.cum[lo + 1] - S.cum[lo], w = len > 0 ? (d - S.cum[lo]) / len : 0;
  o[0] = cx + lerp(s[0], s[2], w) * sc; o[1] = cy + lerp(s[1], s[3], w) * sc; o[2] = cz;
}
// 一个念头泡泡：一圈 + 三个小点连到头上
function bubbleAt(i, j, n, t, o, B, r, H, a, col = BGOLD) {
  const f = j / n;
  if (f < 0.85) { const th = (j / (n * 0.85)) * TAU + 0.15 * t; o[0] = B[0] + Math.cos(th) * r * (1 + 0.03 * Math.sin(th * 5 + t)); o[1] = B[1] + Math.sin(th) * r * 0.82; o[2] = B[2]; jit(o, i, 0.01); setC(o, col, 0.3 * a, 0.8); return; }
  const k = (j * 3) % 3, w = (k + 1) / 4, rr = 0.05 + 0.04 * (2 - k);
  o[0] = lerp(H[0], B[0], w) + G1[i] * rr; o[1] = lerp(H[1] + 0.25, B[1] - r * 0.8, w) + G2[i] * rr; o[2] = lerp(H[2], B[2], w);
  setC(o, col, 0.32 * a, 0.8);
}
const headOf = (P, s) => [P[0], FL + 3.92 * s, P[2]];
const chestOf = (P, s) => [P[0], FL + CHESTY * s, P[2] + 0.1 * s];
const PA0 = 3000, PA1 = 7000;                             // 「那个人」固定用这一段粒子，跨场景连贯
const fig = (i, t, o, P, s, ang, a = 0.3) => { figFace(i, t, o, s, P[0], P[1], P[2], ang); setBase(o, i, a, 1); mixC(o, IVORY, 0.25); };

// ---------------------------------------------------------------- 0 开场：床前明月光 → 看；举头望明月 → 山
const PCS = 1.2, PSP = 1.42, PY1 = 1.55, PY2 = -0.05;
const L1 = [...'床前明月光'], L2 = [...'举头望明月'];
function F_poem(i, t, o) {
  if (i < 13000) {
    const line = i < 6500 ? 0 : 1, j = line ? i - 6500 : i, c = (j / 1300) | 0, cx = (c - 2) * PSP, cy = line ? PY2 : PY1;
    const swapAt = line ? bar(1, 2) : bar(0), swap = (line ? c === 3 : c === 2);
    const show = line ? sstep(bar(1) - 0.25 + c * 0.06, bar(1) + 0.3 + c * 0.06, t) : 1;
    if (!swap) { charPt((line ? L2 : L1)[c], i, o, cx, cy, 0, PCS); setC(o, S1[i] < 0.2 ? WHITE : IVORY, 0.47 * show, 0.85); return; }
    const u = E.inOut(clamp((t - swapAt + 0.05 - S1[i] * 0.12) / 0.5)), sc = Math.sin(Math.PI * u);
    charPt('明', i, _a, cx, cy, 0, PCS); charPt(line ? '山' : '看', i, _b, cx, cy, 0, PCS);
    o[0] = lerp(_a[0], _b[0], u) + DIR[i * 3] * sc * 0.5; o[1] = lerp(_a[1], _b[1], u) + DIR[i * 3 + 1] * sc * 0.5; o[2] = DIR[i * 3 + 2] * sc * 0.5;
    const hit = Math.exp(-Math.max(0, t - swapAt) * 2.5) * (t > swapAt ? 1 : 0);
    setC(o, u > 0.5 ? AMBER : IVORY, (0.47 + 0.3 * hit) * show, 0.9); if (u > 0.5) mixC(o, BGOLD, 0.35); return;
  }
  if (i < 14400) {       // 月亮
    const j = i - 13000, M = [5.3, 3.0, -2.5];
    if (j < 500) { const th = S1[i] * TAU, r = 0.6 + G1[i] * 0.012; o[0] = M[0] + Math.cos(th) * r; o[1] = M[1] + Math.sin(th) * r; o[2] = M[2]; setC(o, WHITE, 0.3, 0.8); return; }
    const r = 0.58 * Math.sqrt(S2[i]), th = S3[i] * TAU; o[0] = M[0] + Math.cos(th) * r; o[1] = M[1] + Math.sin(th) * r; o[2] = M[2]; setC(o, BGOLD, 0.1, 0.8); return;
  }
  if (i < 16400) {       // 地上霜：月光落在地上的一片
    const u = S1[i], v = S2[i]; o[0] = -6 + u * 6.5 + v * 1.6; o[1] = -3.2 + v * 0.25 + G1[i] * 0.02; o[2] = -1 + v * 1.5;
    setC(o, WHITE, 0.07 + 0.08 * Math.pow(Math.sin(u * 40 + t * 0.6), 8), 0.7); return;
  }
  starAt(i, t, o, 0.8);
}
function F_titleRing(i, t, o) {
  const th = S1[i] * TAU + 0.22 * (t - bar(3)), r = 3.9 + G1[i] * 0.16 + (S2[i] < 0.18 ? G2[i] * 0.55 : 0);
  o[0] = Math.cos(th) * r; o[1] = G3[i] * 0.05; o[2] = Math.sin(th) * r; rotX(o, -1.32); o[1] -= 0.15;
  setBase(o, i, 0.2 + 0.12 * Math.sin(th * 3 + t), 1);
}
// ---------------------------------------------------------------- 1 录像机：录下来，存好，想看就调出来
const RC = [1.3, 0.55, 0], RCW = 1.1, RCH = 0.65, RCD = 0.55, RP = [-4.3, FL, 0.6], RPS = 0.58;
const TAPE = (k) => [4.3 + (k % 2) * 0.95, -1.35 + ((k / 2) | 0) * 0.5, 0.2];
function boxEdge(u, o, C, w, h, d) {
  const E12 = [[-1, -1, -1, 1, -1, -1], [-1, 1, -1, 1, 1, -1], [-1, -1, 1, 1, -1, 1], [-1, 1, 1, 1, 1, 1], [-1, -1, -1, -1, 1, -1], [1, -1, -1, 1, 1, -1], [-1, -1, 1, -1, 1, 1], [1, -1, 1, 1, 1, 1], [-1, -1, -1, -1, -1, 1], [1, -1, -1, 1, -1, 1], [-1, 1, -1, -1, 1, 1], [1, 1, -1, 1, 1, 1]];
  const e = E12[Math.min(11, (u * 12) | 0)], w2 = frac(u * 12);
  o[0] = C[0] + lerp(e[0], e[3], w2) * w; o[1] = C[1] + lerp(e[1], e[4], w2) * h; o[2] = C[2] + lerp(e[2], e[5], w2) * d;
}
function F_recorder(i, t, o) {
  const doubt = sstep(bar(6) - 0.1, bar(6) + 0.6, t);
  if (i < 2400) { boxEdge(S1[i], o, RC, RCW, RCH, RCD); jit(o, i, 0.01); setC(o, BGOLD, 0.34 * (1 - 0.4 * doubt), 0.85); return; }
  if (i < PA0) {         // 镜头：两圈，朝左
    const j = i - 2400, k = j % 3, th = S1[i] * TAU, r = [0.42, 0.5, 0.36][k], x = RC[0] - RCW - [0.15, 0.6, 0.62][k];
    o[0] = x; o[1] = RC[1] + Math.cos(th) * r; o[2] = RC[2] + Math.sin(th) * r; setC(o, k === 2 ? WHITE : BGOLD, (k === 2 ? 0.2 : 0.3) * (1 - 0.4 * doubt), 0.85); return;
  }
  if (i < PA1) { fig(i, t, o, RP, RPS, 1.35, 0.3); return; }
  if (i < 8600) {        // 两个转盘，一直在转
    const j = i - PA1, side = j % 2, cx = RC[0] + (side ? 0.55 : -0.55), cy = RC[1] + RCH + 0.48, sp = S1[i] < 0.75;
    const th = sp ? S2[i] * TAU : ((S2[i] * 3) | 0) * TAU / 3 - t * 2.4, r = sp ? 0.42 + G1[i] * 0.01 : S3[i] * 0.4;
    o[0] = cx + Math.cos(sp ? th : th) * r; o[1] = cy + Math.sin(th) * r; o[2] = RC[2]; setC(o, GOLD, 0.3 * (1 - 0.4 * doubt), 0.8); return;
  }
  if (i < 8700) {        // 录制灯
    const r = 0.05; o[0] = RC[0] + RCW - 0.18 + G1[i] * r; o[1] = RC[1] + RCH - 0.15 + G2[i] * r; o[2] = RC[2] + RCD + G3[i] * r;
    setC(o, WARN, (0.5 + 0.5 * (Math.sin(t * 6) > 0 ? 1 : 0)) * 0.6, 1); return;
  }
  if (i < 10200) {       // 镜头照过去的一束光
    const u = S1[i], th = S2[i] * TAU, rr = lerp(0.36, 1.3, u) * Math.sqrt(S3[i]);
    o[0] = lerp(RC[0] - RCW - 0.62, RP[0] + 0.3, u); o[1] = lerp(RC[1], FL + 1.25, u) + Math.cos(th) * rr; o[2] = lerp(RC[2], RP[2], u) + Math.sin(th) * rr * 0.5;
    setC(o, WHITE, 0.045 * (1 - 0.6 * doubt), 0.7); return;
  }
  if (i < 12800) {       // 一拍一盘带子，排到架子上
    const j = i - 10200, k = (j / 325) | 0, tk = bar(5, k % 4) + (k >= 4 ? 4 * PER : 0), q = E.out(clamp((t - tk + 0.1) / 0.35)), P = TAPE(k);
    const sx = RC[0] + RCW, sy = RC[1];
    boxEdge(S1[i], o, [0, 0, 0], 0.4, 0.18, 0.1); const fl = doubt * (S2[i] < 0.5 ? 1 : 0) * (0.5 + 0.5 * Math.sin(t * 9 + k * 2));
    o[0] = lerp(sx, P[0], q) + o[0]; o[1] = lerp(sy, P[1], q) + o[1]; o[2] = lerp(RC[2], P[2], q) + o[2]; o[0] += DIR[i * 3] * doubt * 0.12 * (S3[i] < 0.3 ? 1 : 0);
    setC(o, BGOLD, 0.34 * (q > 0 ? 1 : 0) * (1 - 0.7 * fl), 0.85); return;
  }
  starAt(i, t, o, 0.8);
}
// ---------------------------------------------------------------- 2 现画一遍：脑子里的光，一笔一笔画出一幅画
const DP = [-4.3, FL, 0.8], DPS = 0.6, DH = headOf(DP, DPS), DF = [1.3, 0.55, 0], DFW = 5.6, DFH = 3.6;
const drawN = (t) => Math.max(0, Math.floor((t - bar(7) - 0.6) / (2 * PER)));
const drawT = (n) => bar(7) + 0.6 + n * 2 * PER;
function drawProg(t) { const n = drawN(t); return clamp((t - drawT(n)) / (1.6 * PER)); }
function F_draw(i, t, o) {
  const n = drawN(t), pr = drawProg(t), S = n % 2 ? SH.house2 : SH.house, sc = 1.55, ox = DF[0] + 0.15 * Math.sin(n * 1.7), oy = DF[1] - 0.1;
  if (i < 1400) { rectPt(S1[i], DF[0], DF[1], DFW, DFH, o); o[2] = DF[2]; jit(o, i, 0.01); setC(o, BGOLD, 0.3, 0.85); return; }
  if (i < PA0) { hide(o, DF[0], DF[1], DF[2]); return; }
  if (i < PA1) { fig(i, t, o, DP, DPS, 1.25, 0.3); if (i % 9 === 0) { o[0] = DH[0] + G1[i] * 0.06; o[1] = DH[1] + 0.05 + G2[i] * 0.06; o[2] = DH[2] + G3[i] * 0.06; setC(o, WHITE, 0.5, 1); } return; }
  if (i < 13500) {       // 这一遍画的，和上一遍不完全一样
    const u = S3[i], vis = u < pr ? 1 : 0, old = n > 0 ? (n % 2 ? SH.house : SH.house2) : null;
    shapePt(S, u, o, ox, oy, DF[2], sc); jit(o, i, 0.012);
    if (!vis && old && S2[i] < 0.5) { shapePt(old, u, o, DF[0] + 0.15 * Math.sin((n - 1) * 1.7), oy, DF[2], sc); jit(o, i, 0.03); setC(o, GOLD, 0.08 * (1 - pr), 0.7); return; }
    setC(o, S1[i] < 0.15 ? WHITE : BGOLD, 0.36 * vis + 0.25 * vis * Math.exp(-(pr - u) * 12), 0.85); return;
  }
  if (i < 15500) {       // 从头里流到笔尖
    const P = _a; shapePt(S, pr, P, ox, oy, DF[2], sc); const u = frac(S1[i] + t * 0.9);
    along(o, DH[0] + 0.1, DH[1], DH[2], P[0], P[1], P[2], u, 0.6); jit(o, i, 0.03); setC(o, WHITE, 0.3 * Math.sin(Math.PI * u) * (pr < 1 ? 1 : 0.3), 0.8); return;
  }
  if (i < 15800) { const P = _a; shapePt(S, pr, P, ox, oy, DF[2], sc); o[0] = P[0] + G1[i] * 0.05; o[1] = P[1] + G2[i] * 0.05; o[2] = P[2] + G3[i] * 0.05; setC(o, WHITE, pr < 1 ? 0.8 : 0, 1); return; }
  starAt(i, t, o, 0.8);
}
// ---------------------------------------------------------------- 3 车祸录像：「撞上」还是「撞碎」，一周后的碎玻璃
const CV = [0, 1.15, -0.6], CVW = 4.6, CVH = 2.6;
const GA = [-4.3, FL, 1.0], GB = [4.3, FL, 1.0], GS = 0.42;
const GX = [-0.75, 0, 0.75];
const BA = [-4.3, 1.85, 0.6], BB = [4.3, 1.85, 0.6], BR = 1.05;
const crashLoop = (t) => { const c = frac((t - bar(9)) / (2 * PER)); return c; };
function carPt(i, o, cx, cy, sc, flip) {
  const L = carSegs(0, 0, 1, flip), s = L[(S2[i] * L.length) | 0], u = S3[i];
  o[0] = cx + lerp(s[0], s[2], u) * sc; o[1] = cy + lerp(s[1], s[3], u) * sc;
}
function F_crash(i, t, o) {
  const week = sstep(bar(13) - 0.1, bar(13) + 0.5, t), push = sstep(bar(15) - 0.1, bar(15) + 0.5, t);
  if (i < 1200) { const j = i; if (j < 1000) { rectPt(S1[i], CV[0], CV[1], CVW, CVH, o); o[2] = CV[2]; } else { o[0] = CV[0] - CVW / 2 + S1[i] * CVW * crashLoop(t); o[1] = CV[1] - CVH / 2 - 0.18; o[2] = CV[2]; }
    jit(o, i, 0.008); setC(o, BGOLD, 0.3 * (1 - 0.5 * week + 0.5 * push), 0.85); return; }
  if (i < PA0) {         // 录像里的两辆车：一小节撞一次，没有碎玻璃
    const side = (i - 1200) % 2, c = crashLoop(t), x = side ? lerp(1.6, 0.62, E.in2(clamp(c / 0.5))) : lerp(-1.6, -0.62, E.in2(clamp(c / 0.5)));
    carPt(i, o, CV[0] + x, CV[1] - 0.6, 0.5, side === 1); o[2] = CV[2]; jit(o, i, 0.006);
    setC(o, IVORY, 0.36 * (1 - 0.5 * week + 0.5 * push), 0.85); return;
  }
  if (i < PA1) {         // 左右两组人，各三个
    const j = i - PA0, g = j < 2000 ? 0 : 1, k = (j % 2000) % 3, G = g ? GB : GA;
    figFace(i, t, o, GS, G[0] + GX[k], FL, G[2] - Math.abs(GX[k]) * 0.3, g ? -0.5 - 0.15 * k : 0.5 + 0.15 * k); setBase(o, i, 0.28, 1); mixC(o, IVORY, 0.25); return;
  }
  if (i < 9800 || (i >= 15400 && i < 18200)) {        // 两个词：撞上 / 撞碎（两段粒子，每个字 1400 个）
    const j = i < 9800 ? i - PA1 : i - 15400, g = j < 1400 ? 0 : 1, c = ((j % 1400) / 700) | 0, G = g ? GB : GA, tk = g ? bar(11) + 0.2 : bar(10) + 0.2;
    const on = sstep(tk - 0.15, tk + 0.3, t) * (1 - sstep(bar(13) - 0.2, bar(13) + 0.4, t)), sh = g ? 0.012 * Math.sin(t * 26 + S1[i] * 6) * on : 0;
    charPt(g ? (c ? '碎' : '撞') : (c ? '上' : '撞'), i, o, G[0] + (c - 0.5) * 1.12 + sh, 0.8 + (g ? 0.04 : 0), 0.6, 1.0 * (g ? 1.08 : 1));
    setC(o, g ? AMBER : IVORY, 0.5 * on, 0.9); if (g) mixC(o, WARN, 0.25); return;
  }
  if (i < 13800) {       // 一周后：两个念头泡泡，里面是那场车祸
    const j = i - 9800, g = j < 2000 ? 0 : 1, jj = j % 2000, B = g ? BB : BA, H = [(g ? GB : GA)[0], FL + 3.92 * GS + 0.1, (g ? GB : GA)[2]];
    if (jj < 700) { bubbleAt(i, jj, 700, t, o, B, BR, H, week); return; }
    shapePt(SH.crash, S1[i], o, B[0], B[1] - 0.05, B[2], 0.62); jit(o, i, 0.008); setC(o, IVORY, 0.3 * week, 0.85); return;
  }
  if (i < 15400) {       // 碎玻璃：「撞上」那组一点，「撞碎」那组一大片
    const j = i - 13800, g = j < 500 ? 0 : 1, B = g ? BB : BA, tk = g ? bar(14, 3) : bar(14, 2), q = E.out(clamp((t - tk + 0.05) / 0.3));
    const a = S1[i] * TAU, r = (0.1 + 0.55 * Math.sqrt(S2[i])) * q, cx = B[0], cy = B[1] + 0.0;
    o[0] = cx + Math.cos(a) * r; o[1] = cy + Math.sin(a) * r * 0.7; o[2] = B[2] + 0.02; if (S3[i] < 0.5) { o[0] += 0.04 * Math.cos(a * 7); o[1] += 0.04 * Math.sin(a * 5); }
    setC(o, S4[i] < 0.4 ? WHITE : SIL, (g ? 0.55 : 0.4) * (q > 0 ? 1 : 0) * (1 + Math.exp(-Math.max(0, t - tk) * 4)), 0.8); mixC(o, WARN, g ? 0.25 : 0); return;
  }
  starAt(i, t, o, 0.8);
}
// ---------------------------------------------------------------- 4 一群人记得同一件没发生过的事
const MCOL = 7, MROW = 4, MN = MCOL * MROW, MS = 0.3;
const MPOS = (k) => { const c = k % MCOL, r = (k / MCOL) | 0; return [(c - (MCOL - 1) / 2) * 1.5 + (r % 2) * 0.4, FL, 1.6 - r * 1.35]; };
const MSH = [SH.window, SH.tv, SH.candle, SH.mic];
const TLY = 3.0, TLX = (yr) => -5.6 + (yr - 1975) * 0.27;   // 时间线：1975–2016
function F_mandela(i, t, o) {
  const crowd = sstep(bar(19) + 0.2, bar(20) + 0.2, t), tl = sstep(bar(22) - 0.1, bar(22) + 0.6, t), err = sstep(bar(23) - 0.1, bar(23) + 0.5, t);
  if (i < PA0) {         // 时间线 + 三个点：人们记得的 1985 年（红），1990 出狱，2013 去世
    const j = i;
    if (j < 1600) { o[0] = lerp(TLX(1975), TLX(2016), S1[i]); o[1] = TLY + G1[i] * 0.01; o[2] = -0.5; setC(o, BGOLD, 0.3 * tl, 0.8); return; }
    const k = j < 2100 ? 0 : j < 2550 ? 1 : 2, X = TLX([1985, 1990, 2013][k]), r = 0.09 + 0.03 * k;
    o[0] = X + G1[i] * r; o[1] = TLY + G2[i] * r; o[2] = -0.5 + G3[i] * r;
    setC(o, k === 0 ? WARN : WHITE, (k === 0 ? 0.45 * tl * (0.5 + 0.5 * err) : 0.55 * tl), 1); return;
  }
  if (i < PA1) {         // 第一个人，后来站进人群
    const P = MPOS(17), first = 1 - crowd;
    figFace(i, t, o, lerp(0.55, MS, crowd), lerp(0, P[0], crowd), FL, lerp(0.8, P[2], crowd), 0.15); setBase(o, i, 0.3, 1); mixC(o, IVORY, 0.25); return;
  }
  if (i < 14000) {       // 人群
    const j = i - PA1, k = j % MN; if (k === 17) { hide(o); return; }
    const P = MPOS(k), app = sstep(bar(19) + 0.2 + hsh(k, 3) * 0.8, bar(19) + 0.7 + hsh(k, 3) * 0.8, t);
    figFace(i, t, o, MS, P[0], FL, P[2], (hsh(k, 4) - 0.5) * 0.6); setBase(o, i, 0.26 * app, 1); mixC(o, IVORY, 0.2); return;
  }
  if (i < 19300) {       // 每人一个泡泡：牢窗 → 电视 → 蜡烛 → 话筒（第 21 小节一拍换一样）
    const j = i - 14000, k = j % MN, m = (j / MN) | 0, P = MPOS(k), H = [P[0], FL + 3.92 * MS + 0.05, P[2]], B = [P[0] + 0.25, H[1] + 0.85, P[2]];
    const one = k === 17 ? 1 : crowd * sstep(bar(19) + 0.5 + hsh(k, 3) * 0.8, bar(19) + 1.0 + hsh(k, 3) * 0.8, t);
    const sIdx = t < bar(21) ? 0 : Math.min(3, Math.floor((t - bar(21)) / PER));
    if (m < 70) { bubbleAt(i, m, 70, t, o, B, 0.42, H, one * 1.2, err > 0.3 ? WARN : BGOLD); return; }
    shapePt(MSH[sIdx], S1[i], o, B[0], B[1], B[2], 0.26); jit(o, i, 0.006); setC(o, IVORY, 0.32 * one, 0.8); mixC(o, WARN, 0.6 * err); return;
  }
  starAt(i, t, o, 0.8);
}
// ---------------------------------------------------------------- 5 世界被改了一段：换下来，接上，照常往下走
const WY = -1.25, WW = 0.85, WZ = (x) => -0.035 * x * x, WFL = 0.012;  // 世界这条带子，一直往左流
const WSEG0 = 0.0;                                          // 被换掉那一段在带子上的位置（0..1）
const wX = (s, t) => -9 + 18 * frac(s + WFL * (t - bar(28)) * -1 + 0.5);
const wl = (t) => [sstep(bar(28, 0) - 0.05, bar(28, 0) + 0.4, t), sstep(bar(28, 1) - 0.05, bar(28, 1) + 0.4, t), sstep(bar(28, 2) - 0.05, bar(28, 2) + 0.3, t)];
const segX = (t) => wX(WSEG0, t);
const WFIG = [-5.6, -2.9, 3.0, 5.7], WOLD = [1, 3];                 // 第 1、3 个人还记得旧版
const WBUB = (k) => [WFIG[k] + 0.3, WY + 0.45 + 3.92 * 0.42 + 0.95, -0.2];
function F_world(i, t, o) {
  const [lift, drop, join] = wl(t), hi = sstep(bar(26) - 0.1, bar(26) + 0.4, t), beam = sstep(bar(27) - 0.1, bar(27) + 0.3, t) * (1 - sstep(bar(28, 2), bar(28, 3), t));
  const fp = sstep(bar(31) - 0.1, bar(31) + 0.6, t), sx = segX(t);
  if (i < 6000) {        // 带子本身 + 上面的小房子小树
    const s = S1[i], x = wX(s, t), d = Math.abs(frac(s - WSEG0 + 0.5) - 0.5) * 18, inSeg = d < 0.9;
    if (inSeg && i < 4500) { hide(o, x, WY, WZ(x)); return; }
    if (i < 4500) { o[0] = x; o[1] = WY + (S2[i] - 0.5) * WW; o[2] = WZ(x) + (S2[i] - 0.5) * 0.4; setC(o, GOLD, 0.2 + 0.06 * Math.sin(x * 3), 0.75); return; }
    const m = (s * 14) | 0, mx = wX((m + 0.5) / 14, t), md = Math.abs(frac((m + 0.5) / 14 - WSEG0 + 0.5) - 0.5) * 18;
    if (md < 0.9) { hide(o, mx, WY, WZ(mx)); return; }
    shapePt(hsh(m, 2) < 0.5 ? SH.house : SH.house2, S3[i], o, mx, WY + 0.55, WZ(mx) - 0.1, 0.32); setC(o, BGOLD, 0.3, 0.8); return;
  }
  if (i < 9600) {        // 四个人站在带子上，各有一个泡泡
    const j = i - 6000, k = j % 4; figFace(i, t, o, 0.42, WFIG[k], WY + 0.45, -0.2, (hsh(k, 7) - 0.5) * 0.5);
    setBase(o, i, 0.28, 1); mixC(o, IVORY, 0.25); return;
  }
  if (i < 11000) {       // 被换下来的旧的一段（暖），往上浮走
    const j = i - 9600, x0 = sx + (S1[i] - 0.5) * 1.8, up = lift * 1.4 + sstep(bar(29), bar(31), t) * 2.0;
    if (j < 900) { o[0] = x0; o[1] = WY + (S2[i] - 0.5) * WW + up; o[2] = WZ(x0) + (S2[i] - 0.5) * 0.4; } else { shapePt(SH.house, S3[i], o, sx, WY + 0.55 + up, WZ(sx) - 0.1, 0.32); }
    setC(o, AMBER, (0.3 + 0.2 * hi) * (1 - sstep(bar(30), bar(32), t)), 0.85); mixC(o, BGOLD, 0.3); return;
  }
  if (i < 12400) {       // 换上去的新的一段（冷白），从上面落下来
    const j = i - 11000, x0 = sx + (S1[i] - 0.5) * 1.8, dn = (1 - drop) * 3.2;
    if (j < 900) { o[0] = x0; o[1] = WY + (S2[i] - 0.5) * WW + dn; o[2] = WZ(x0) + (S2[i] - 0.5) * 0.4; } else { shapePt(SH.house2, S3[i], o, sx, WY + 0.55 + dn, WZ(sx) - 0.1, 0.32); }
    setC(o, SIL, 0.32 * drop * (1 + 1.2 * Math.exp(-Math.max(0, t - bar(28, 2)) * 4) * join), 0.85); return;
  }
  if (i < 13000) {       // 从更高处照下来的一束光
    const u = S1[i]; o[0] = sx + G1[i] * 0.25 * (1 - u * 0.5); o[1] = WY + 0.5 + u * 6; o[2] = WZ(sx) + G2[i] * 0.1;
    setC(o, WHITE, 0.12 * beam * (1 - u * 0.6), 0.75); return;
  }
  if (i < 14800) {       // 指纹：在接缝上
    const j = i - 13000, k = (j / 180) | 0, th = S1[i] * TAU, r = 0.1 + k * 0.075, w = 1 + 0.07 * Math.sin(3 * th + k * 0.9);
    if (k > 5 && Math.abs(Math.sin(th) + 0.95) < 0.12) { hide(o); return; }
    const cx = sx + 0.9, cy = WY + 0.35; o[0] = cx + Math.cos(th) * r * w * 0.52; o[1] = cy + Math.sin(th) * r * w * 0.7 * (th > Math.PI ? 0.8 : 1.05); o[2] = WZ(cx) + 0.3;
    setC(o, BGOLD, 0.34 * fp * sstep(-0.2 + k * 0.05, 0.4 + k * 0.05, fp), 0.85); mixC(o, SIL, 0.3); return;
  }
  if (i < 19000) {       // 泡泡：多数人记得新的一版，第 1、3 个人还留着旧版
    const j = i - 14800, k = j % 4, m = (j / 4) | 0, B = WBUB(k), H = [WFIG[k], WY + 0.45 + 3.92 * 0.42 + 0.05, -0.2], old = WOLD.includes(k), sv = sstep(bar(29) + 0.3, bar(30) + 0.2, t);
    const flick = k === 1 ? sstep(bar(32), bar(32) + 0.4, t) * (Math.sin(t * 9) > 0 ? 1 : 0) : 0;
    if (m < 260) { bubbleAt(i, m, 260, t, o, B, 0.62, H, sv, old ? AMBER : SIL); return; }
    const useOld = old ? (flick ? 0 : 1) : 0;
    shapePt(useOld ? SH.house : SH.house2, S1[i], o, B[0], B[1], B[2], 0.38); jit(o, i, 0.006); setC(o, useOld ? AMBER : SIL, 0.36 * sv, 0.85); return;
  }
  starAt(i, t, o, 0.8);
}
// ---------------------------------------------------------------- 6 克莱夫：琴、门、日记
const CP = [-0.6, FL, 1.0], CPS = 0.58, CH = headOf(CP, CPS), CC = chestOf(CP, CPS);
const PIA = [0.9, FL, -0.4], PIW = 3.2, PIH = 2.2;               // 立式琴
const DOOR = [4.6, FL, -0.2], DW = 1.15, DH2 = 2.5;
const WP = (t) => { const c = doorCyc(t); return [lerp(4.6, 3.1, E.out(clamp((c - 0.25) / 0.45))), FL, 0.3]; };
function doorCyc(t) { if (t < bar(36)) return 0; return clamp(frac((t - bar(36)) / (4 * PER)) * 1.4); }
function doorOpen(t) { if (t < bar(36)) return 0; const c = frac((t - bar(36)) / (4 * PER)); return E.out(clamp(c / 0.25)) * (1 - sstep(0.85, 1, c)); }
const joy = (t) => { if (t < bar(36)) return 0; const c = (t - bar(36)) % (4 * PER) - 1.05; return c > 0 ? Math.exp(-c * 2.5) : 0; };
const DIA = [-3.9, 1.4, 0.2], DIW = 1.9, DIH = 2.3, DLN = 7;
const keyLit = (t, k) => { const st = bar(39) + 0.1; if (t < st) return 0; const n = Math.floor((t - st) / (PER / 2)), d = t - st - n * PER / 2; return ((n * 5 + 3) % 14 === k ? Math.exp(-d * 5) : 0); };
function F_clive(i, t, o, late = 0) {
  const diary = late ? 0 : sstep(bar(37) - 0.1, bar(37) + 0.4, t) * (1 - sstep(bar(39) - 0.2, bar(39) + 0.4, t));
  const tie = late ? sstep(bar(54) - 0.1, bar(54) + 0.5, t) : sstep(bar(39) - 0.1, bar(39) + 0.6, t);
  if (i < 2200) {        // 琴身 + 键盘
    const j = i;
    if (j < 1100) { rectPt(S1[i], PIA[0], FL + PIH / 2, PIW, PIH, o); o[2] = PIA[2]; jit(o, i, 0.008); setC(o, BGOLD, 0.26, 0.8); return; }
    const k = (S1[i] * 14) | 0, x = PIA[0] - PIW / 2 + 0.1 + (k + 0.1 + 0.8 * S2[i]) * ((PIW - 0.2) / 14), lit = keyLit(t, k) + (late ? keyLit(t + (bar(39) - bar(55)), k) * sstep(bar(55) - 0.1, bar(55) + 0.3, t) : 0);
    o[0] = x; o[1] = FL + 1.05 + (S3[i] - 0.5) * 0.05; o[2] = PIA[2] + 0.35 + S3[i] * 0.3; setC(o, lit > 0.05 ? WHITE : IVORY, 0.26 + 0.6 * lit, 0.85); return;
  }
  if (i < PA0) {         // 门框 + 门板（一小节开一次）
    const j = i - 2200, op = late ? 0 : doorOpen(t);
    if (j < 450) { const u = S1[i] * 3, s = (u | 0), w = frac(u); if (s === 0) { o[0] = DOOR[0] - DW / 2; o[1] = FL + w * DH2; } else if (s === 1) { o[0] = DOOR[0] - DW / 2 + w * DW; o[1] = FL + DH2; } else { o[0] = DOOR[0] + DW / 2; o[1] = FL + w * DH2; } o[2] = DOOR[2]; setC(o, BGOLD, 0.3, 0.8); return; }
    const a = op * 1.25, x = S1[i] * DW, y = FL + S2[i] * DH2; o[0] = DOOR[0] - DW / 2 + Math.cos(a) * x; o[1] = y; o[2] = DOOR[2] + Math.sin(a) * x;
    setC(o, GOLD, 0.1, 0.75); if (S3[i] < 0.15) setC(o, WHITE, 0.12 * op, 0.8); return;
  }
  if (i < PA1) { const jy = late ? lateJoy(t) : joy(t); fig(i, t, o, CP, CPS, 0.35, 0.3 + 0.12 * jy + 0.06 * tie); mixC(o, WHITE, 0.4 * jy); return; }
  if (i < 10000) {       // 妻子，一小节推门进来一次
    const P = WP(t), vis = t < bar(36) ? 0 : 1, c = doorCyc(t), fade = 1 - sstep(0.85, 1.0, frac((t - bar(36)) / (4 * PER)));
    figFace(i, t, o, 0.54, P[0], FL, P[2], -1.2, i); setBase(o, i, 0.28 * vis * (late ? 1 : fade * sstep(0.15, 0.35, c)), 1); mixC(o, IVORY, 0.25);
    if (late) { figFace(i, t, o, 0.54, 2.6, FL, 0.4, -1.2, i); setBase(o, i, 0.28 * sstep(bar(54) - 0.2, bar(54) + 0.3, t), 1); mixC(o, IVORY, 0.25); }
    return;
  }
  if (i < 11200) {       // 每次见到她：心口一圈光
    const jy = late ? lateJoy(t) : joy(t), th = S1[i] * TAU, r = 0.15 + (1 - jy) * 1.2 * S2[i] + 0.3 * S2[i];
    o[0] = CC[0] + Math.cos(th) * r; o[1] = CC[1] + 0.1 + Math.sin(th) * r; o[2] = CC[2]; setC(o, WHITE, 0.35 * jy, 0.85); return;
  }
  if (i < 14800) {       // 日记：一拍写一行「我现在，真的醒了」，下一拍划掉
    const j = i - 11200;
    if (j < 600) { rectPt(S1[i], DIA[0], DIA[1], DIW, DIH, o); o[2] = DIA[2]; setC(o, BGOLD, 0.26 * diary, 0.8); return; }
    const l = ((j - 600) / 430) | 0, tl = bar(37) + l * PER * 0.95, w = clamp((t - tl) / 0.3), y = DIA[1] + DIH / 2 - 0.3 - l * 0.28;
    if (l >= DLN) { hide(o); return; }
    if (S2[i] < 0.8) { const x = -DIW / 2 + 0.2 + S1[i] * (DIW - 0.4) * w; glyphRow(i, o, DIA[0] + x, y, DIA[2]); setC(o, IVORY, 0.3 * diary * (w > 0 ? 1 : 0), 0.8); return; }
    const st = clamp((t - tl - PER * 0.95 + 0.1) / 0.18); o[0] = DIA[0] - DIW / 2 + 0.15 + S1[i] * (DIW - 0.3) * st; o[1] = y + 0.01; o[2] = DIA[2] + 0.01; setC(o, WARN, 0.45 * diary * (st > 0 ? 1 : 0), 0.8); return;
  }
  if (i < 16400) {       // 他和她之间一根线；琴声往上飘
    const j = i - 14800;
    if (j < 800) { const P = late ? [2.6, FL, 0.4] : WP(t), H2 = headOf(P, 0.54), u = S1[i]; along(o, CC[0], CC[1], CC[2], P[0], FL + CHESTY * 0.54, P[2], u, 0.4); jit(o, i, 0.015); setC(o, BGOLD, 0.28 * tie * (0.5 + 0.5 * Math.pow(Math.sin((u * 3 - t) * TAU), 2)), 0.8); return; }
    const u = frac(S1[i] + t * 0.25), k = (S2[i] * 14) | 0; o[0] = PIA[0] - PIW / 2 + 0.2 + k * 0.21 + 0.3 * Math.sin(u * 6 + k); o[1] = FL + 1.3 + u * 2.3; o[2] = PIA[2] + 0.4;
    const pl = late ? sstep(bar(55) - 0.1, bar(55) + 0.4, t) : tie; setC(o, BGOLD, 0.3 * pl * Math.sin(Math.PI * u), 0.75); return;
  }
  if (late && i < 17400) {   // 更深处：心口里面一团不靠记的光
    const deep = sstep(bar(56) - 0.1, bar(56) + 0.6, t), r = 0.12 * (1 + 0.3 * beatEnv(t)); o[0] = CC[0] + G1[i] * r; o[1] = CC[1] - 0.1 + G2[i] * r; o[2] = CC[2] + G3[i] * r;
    setC(o, WHITE, 0.6 * deep, 1); return;
  }
  starAt(i, t, o, 0.7);
}
function glyphRow(i, o, x, y, z) { o[0] = x + G1[i] * 0.004; o[1] = y + (S3[i] - 0.5) * 0.11 * (0.4 + 0.6 * Math.abs(Math.sin(x * 23))); o[2] = z; }
const lateJoy = (t) => (t > bar(54) + 0.2 ? Math.exp(-(t - bar(54) - 0.2) * 1.2) : 0);
const F_clive1 = (i, t, o) => F_clive(i, t, o, 0);
const F_clive2 = (i, t, o) => F_clive(i, t, o, 1);
// ---------------------------------------------------------------- 7 记忆散了，剩下的那一点
const AKP = [0, FL, 0.6], AKS = 0.62, AKH = headOf(AKP, AKS), AKC = chestOf(AKP, AKS), HIGH = [0, 7.2, -1.2];
function F_ask(i, t, o) {
  if (i < 2400) {        // 八个小泡泡，一个个散掉
    const k = i % 8, ang = k / 8 * TAU + 0.15 * t, R = 1.7, B = [AKP[0] + Math.cos(ang) * R, AKH[1] + 0.4 + Math.sin(ang) * 0.9, AKP[2] + Math.sin(ang) * 0.4];
    const gone = sstep(bar(40) + k * 0.22, bar(40) + 0.4 + k * 0.22, t), th = S1[i] * TAU, r = 0.28 + gone * 0.8 * S2[i];
    o[0] = B[0] + Math.cos(th) * r + DIR[i * 3] * gone * 0.6; o[1] = B[1] + Math.sin(th) * r * 0.8 - gone * 0.6; o[2] = B[2];
    setC(o, BGOLD, 0.3 * (1 - gone), 0.8); return;
  }
  if (i < PA0) { hide(o, AKC[0], AKC[1], AKC[2]); return; }
  if (i < PA1) { fig(i, t, o, AKP, AKS, 0, 0.3); return; }
  if (i < 8400) {        // 心口那一点，越来越亮
    const g = sstep(bar(41) - 0.1, bar(41) + 0.6, t), r = (0.08 + 0.08 * g) * (1 + 0.5 * beatEnv(t)); o[0] = AKC[0] + G1[i] * r; o[1] = AKC[1] + G2[i] * r; o[2] = AKC[2] + G3[i] * r;
    setC(o, WHITE, 0.45 + 0.3 * g, 1); return;
  }
  if (i < 10400) {       // 头顶一根线，一直往上
    const up = sstep(bar(42) - 0.2, bar(42) + 0.8, t), u = S1[i]; o[0] = AKH[0] + G1[i] * 0.01; o[1] = AKH[1] + 0.3 + u * (HIGH[1] - AKH[1]) * up; o[2] = lerp(AKH[2], HIGH[2], u * up);
    setC(o, Math.pow(Math.sin((u * 4 - t * 1.2) * TAU), 8) > 0.3 ? WHITE : BGOLD, (0.14 + 0.3 * Math.pow(Math.sin((u * 4 - t * 1.2) * TAU), 8)) * up, 0.8); return;
  }
  if (i < 11400) { const r = 0.12 * (1 + 0.6 * beatEnv(t)); o[0] = HIGH[0] + G1[i] * r; o[1] = HIGH[1] + G2[i] * r; o[2] = HIGH[2] + G3[i] * r; setC(o, WHITE, 0.6 * sstep(bar(42), bar(42) + 0.8, t), 1); return; }
  starAt(i, t, o, 0.8);
}
// ---------------------------------------------------------------- 8 三层：地上那一份，脑子里那一份，更高处的你是谁
const LP = [0, FL, 0.8], LPS = 0.6, LH = headOf(LP, LPS), LC = chestOf(LP, LPS), LB = [-1.9, LH[1] + 0.9, 0.6], LHI = [0, 6.4, -1.5];
const GROUND = (k) => { const a = k * 2.39996, r = 1.6 + 4.2 * Math.sqrt((k + 0.5) / 64); return [Math.cos(a) * r, FL - 0.02, Math.sin(a) * r * 0.75 - 0.3]; };
const PHOTO = (j) => [[-2.6, 0.6, 0.9], [2.4, 1.2, 0.6], [-2.2, 2.6, 0.3], [2.7, 2.9, 0.2]][j];
function F_layers(i, t, o, late = 0) {
  const ap = sstep(bar(43), bar(43) + 0.9, t), err = late ? 0 : sstep(bar(45) - 0.1, bar(45) + 0.4, t) * (1 - sstep(bar(47), bar(48), t));
  const rew = late ? 1 : sstep(bar(46) - 0.1, bar(46) + 1.2, t), hi = late ? 1 : sstep(bar(48) - 0.1, bar(48) + 0.6, t), you = late ? 1 : sstep(bar(47) - 0.1, bar(47) + 0.5, t);
  if (i < 2600 || (i >= 15500 && i < 19500)) {        // 地上那一份：一大片平放着的相片（两段粒子）
    const k = i % 64, P = GROUND(k), seam = Math.atan2(P[2] + 0.3, P[0]) < -1.2 + 2.8 * rew && Math.atan2(P[2] + 0.3, P[0]) > -1.2 ? 1 : 0;
    const back = late ? photoBack(t, k) : 0;
    rectPt(S1[i], 0, 0, 0.55, 0.4, o); const x = o[0], y = o[1]; o[0] = P[0] + x; o[1] = P[1]; o[2] = P[2] + y;
    setC(o, seam && rew < 1.01 && rew > 0 && !late ? SIL : BGOLD, (0.34 + 0.25 * back + (late ? 0.15 * sstep(bar(62) - 0.1, bar(62) + 0.5, t) : 0)) * ap * (1 - 0.4 * err * (hsh(k, 5) < 0.3 ? 1 : 0)), 0.8); return;
  }
  if (i < PA0) {         // 脑子里那一份：泡泡，里面的画一直在重画
    const j = i - 2600, n = Math.floor((t - bar(43)) / (2 * PER)), S = n % 2 ? SH.house2 : SH.house;
    if (j < 160) { bubbleAt(i, j, 160, t, o, LB, 0.72, LH, ap); return; }
    shapePt(S, S1[i], o, LB[0], LB[1], LB[2], 0.42); jit(o, i, 0.008 + 0.05 * err * (S2[i] < 0.3 ? 1 : 0)); setC(o, IVORY, 0.32 * ap, 0.85); mixC(o, WARN, 0.6 * err * (S2[i] < 0.4 ? 1 : 0)); return;
  }
  if (i < PA1) { fig(i, t, o, LP, LPS, 0.1, 0.3 + 0.08 * you); return; }
  if (i < 8000) {        // 心口
    const r = (0.07 + 0.05 * you) * (1 + 0.4 * beatEnv(t)); o[0] = LC[0] + G1[i] * r; o[1] = LC[1] + G2[i] * r; o[2] = LC[2] + G3[i] * r; setC(o, WHITE, (0.35 + 0.3 * you) * ap, 1); return;
  }
  if (i < 10000) {       // 头顶一根线，连到更高处
    const u = S1[i], pk = Math.pow(Math.max(0, Math.sin((u * 3 - t * 0.9) * TAU)), 8);
    along(o, LH[0], LH[1] + 0.25, LH[2], LHI[0], LHI[1], LHI[2], u, 0); jit(o, i, 0.01); setC(o, pk > 0.3 ? WHITE : BGOLD, (0.1 + 0.15 * hi + 0.4 * pk * (0.4 + 0.6 * hi)) * ap, 0.8); return;
  }
  if (i < 11500) {       // 更高处那一缕
    const j = i - 10000;
    if (j < 600) { const r = 0.14 * (1 + 0.5 * beatEnv(t) + 0.6 * hi * fillPulse(t, 50)); o[0] = LHI[0] + G1[i] * r; o[1] = LHI[1] + G2[i] * r; o[2] = LHI[2] + G3[i] * r; setC(o, WHITE, (0.5 + 0.3 * hi) * ap, 1); return; }
    const th = S1[i] * TAU + t * 0.2, r = 0.6 + 0.5 * (j % 3); o[0] = LHI[0] + Math.cos(th) * r; o[1] = LHI[1] + G1[i] * 0.01; o[2] = LHI[2] + Math.sin(th) * r * 0.5; setC(o, BGOLD, (0.08 + 0.1 * hi) * ap, 0.75); return;
  }
  if (i < 14700) {       // 第 49–50 小节：身边浮起四张相片，一拍散一张，往地上落（没丢）
    if (late) { lateExtra(i, t, o); return; }
    const j = i - 11500, k = (j / 800) | 0, P = PHOTO(k), rise = sstep(bar(49) + 0.2 + k * 0.15, bar(49) + 0.8 + k * 0.15, t), tk = bar(50, k), go = clamp((t - tk) / 1.1);
    if (go <= 0) { rectPt(S1[i], P[0], P[1], 0.9, 0.66, o); o[2] = P[2]; if (S2[i] < 0.35) { o[0] = P[0] + (S3[i] - 0.5) * 0.7; o[1] = P[1] + (S4[i] - 0.5) * 0.45; } setC(o, BGOLD, 0.34 * rise, 0.85); return; }
    const G = GROUND((k * 17 + 5) % 64), u = E.in2(clamp(go - S1[i] * 0.3));
    o[0] = lerp(P[0] + (S3[i] - 0.5) * 0.9, G[0], u) + DIR[i * 3] * Math.sin(Math.PI * u) * 0.5; o[1] = lerp(P[1] + (S4[i] - 0.5) * 0.6, G[1], u); o[2] = lerp(P[2], G[2], u);
    setC(o, BGOLD, 0.3 * (1 - 0.5 * u), 0.8); return;
  }
  starAt(i, t, o, 0.8);
}
const F_layers1 = (i, t, o) => F_layers(i, t, o, 0);
// 你也一样：一首歌、一个味道，把地上的一张相片拉回泡泡里
const photoBack = (t, k) => (k === 9 ? sstep(bar(60) - 0.1, bar(60) + 0.5, t) : 0) + (k % 5 === 0 ? 0.6 * sstep(bar(60), bar(60) + 1.0, t) : 0);
function lateExtra(i, t, o) {
  const j = i - 11500;
  if (j < 1200) {        // 歌：一圈圈声波从右边来
    const ring = j % 4, ph = frac((t - bar(59)) * 0.9 - ring * 0.25), on = sstep(bar(59) - 0.1, bar(59) + 0.3, t) * (1 - sstep(bar(61), bar(61) + 0.5, t)), th = (S1[i] - 0.5) * 1.6;
    o[0] = 5.5 - ph * 4.2 * Math.cos(th) * 0.4 - ph * 2.5; o[1] = LH[1] + Math.sin(th) * (0.3 + ph * 1.2); o[2] = 0.6; setC(o, BGOLD, 0.3 * on * Math.sin(Math.PI * ph), 0.75); return;
  }
  if (j < 2000) {        // 味道：一缕弯弯的烟从左边来
    const u = frac(S1[i] + t * 0.18), on = sstep(bar(59) + 0.8, bar(59) + 1.3, t) * (1 - sstep(bar(61), bar(61) + 0.5, t));
    o[0] = -5.5 + u * 3.6; o[1] = LH[1] - 0.6 + Math.sin(u * 9 + t * 1.5) * 0.25 + u * 0.4; o[2] = 0.6 + G1[i] * 0.04; setC(o, GOLD, 0.26 * on * Math.sin(Math.PI * u), 0.75); return;
  }
  // 地上的一张相片，被拉回泡泡里
  const G = GROUND(9), u = E.inOut(clamp((t - bar(59) - 1.0 - S1[i] * 0.2) / 1.4)), back = sstep(bar(61) + 0.4, bar(62) + 1.0, t);
  rectPt(S2[i], 0, 0, 0.55, 0.4, _a); o[0] = lerp(G[0] + _a[0], LB[0] + _a[0] * 0.9, u); o[1] = lerp(G[1], LB[1] + _a[1] * 0.9, u) + Math.sin(Math.PI * u) * 1.2; o[2] = lerp(G[2] + _a[1], LB[2], u);
  setC(o, WHITE, 0.36 * (u > 0 ? 1 : 0) * (1 - back), 0.85);
}
const F_layers2 = (i, t, o) => F_layers(i, t, o, 1);
// ---------------------------------------------------------------- 9 收尾：世界那条带子在最下面，地上那一份，你，更高处
function F_final(i, t, o) {
  if (i < 2600 || (i >= 15500 && i < 19500)) { F_layers(i, t, o, 1); return; }
  if (i < PA0) { F_layers(i, t, o, 1); return; }
  if (i < 11500) { F_layers(i, t, o, 1); return; }
  if (i < 15500) {       // 最后，身边的相片一张张往下落，人还亮着
    const j = i - 11500, k = (j / 500) | 0, tk = bar(70, k) + 0.1, A = [(k % 2 ? 1 : -1) * (1.5 + hsh(k, 1) * 2.6), LH[1] - 1.1 + hsh(k, 2) * 1.5, 0.4 + hsh(k, 3)], G = GROUND((k * 7 + 3) % 64);
    const app = sstep(bar(66) + k * 0.25, bar(66) + 0.6 + k * 0.25, t), u = E.in2(clamp((t - tk - S1[i] * 0.2) / 1.2));
    rectPt(S2[i], 0, 0, 0.6, 0.44, _a); o[0] = lerp(A[0] + _a[0], G[0], u); o[1] = lerp(A[1] + _a[1], G[1], u); o[2] = lerp(A[2], G[2], u);
    setC(o, BGOLD, 0.3 * app * (1 - 0.5 * u), 0.8); return;
  }
  starAt(i, t, o, 0.8);
}
function F_seed(i, t, o) {
  const h = heart(t);
  if (i < 700) { const r = 0.05 * (1 + 1.3 * h); o[0] = G1[i] * r; o[1] = G2[i] * r; o[2] = G3[i] * r; setC(o, i % 3 === 0 ? WHITE : BGOLD, 0.5 + 0.5 * h, 1); return; }
  if (i < 1100) { const r = 0.32 + 0.35 * S2[i] + 0.12 * h, a = S1[i] * TAU + t * (0.6 + S3[i]); o[0] = Math.cos(a) * r; o[1] = Math.sin(a) * r * 0.9; o[2] = G3[i] * 0.1; setC(o, GOLD, 0.16 + 0.25 * h, 0.8); return; }
  o[0] = G1[i] * 0.03; o[1] = G2[i] * 0.03; o[2] = G3[i] * 0.03; setC(o, GOLD, 0, 1);
}
function burstAt(t0) {
  return (i, t, o) => {
    const r = 0.25 + 6.5 * E.expo(clamp((t - t0) / 1.2)) * (0.3 + 0.7 * S2[i]);
    o[0] = DIR[i * 3] * r; o[1] = DIR[i * 3 + 1] * r * 0.8 + 0.5; o[2] = DIR[i * 3 + 2] * r;
    setC(o, S1[i] < 0.2 ? WHITE : BGOLD, 0.3 * (1 - 0.6 * clamp((t - t0) / 1.4)), 0.9);
  };
}

const FORMS = [
  { t: 0, f: F_seed, md: 0 },
  { t: 0.75, f: F_poem, md: 0.7, st: 0.25, ease: E.out },
  { t: bar(3), f: F_titleRing, md: 1.1, st: 0.45, ease: E.inOut },
  { t: bar(4), f: F_recorder, md: 0.8, st: 0.3, ease: E.inOut },
  { t: bar(7), f: burstAt(bar(7)), md: 1.0, st: 0.12, ease: E.expo },
  { t: bar(7) + 0.7, f: F_draw, md: 0.8, st: 0.3, ease: E.inOut },
  { t: bar(9) + 0.5, f: F_crash, md: 1.0, st: 0.35, ease: E.inOut },
  { t: bar(18), f: F_mandela, md: 1.0, st: 0.35, ease: E.inOut },
  { t: bar(25), f: F_world, md: 1.2, st: 0.4, ease: E.inOut },
  { t: bar(35), f: F_clive1, md: 1.3, st: 0.45, ease: E.inOut },
  { t: bar(40), f: F_ask, md: 1.0, st: 0.35, ease: E.inOut },
  { t: bar(43), f: F_layers1, md: 0.9, st: 0.35, ease: E.out },
  { t: bar(53), f: F_clive2, md: 1.2, st: 0.4, ease: E.inOut },
  { t: bar(57), f: F_layers2, md: 1.2, st: 0.4, ease: E.inOut },
  { t: bar(65), f: F_final, md: 1.4, st: 0.5, ease: E.inOut },
  { t: bar(72), f: F_seed, md: 1.5, st: 0.55, ease: E.inOut },
];

// ---------------------------------------------------------------- camera
// [t, pos, look, fov, ease-to-next]
const CAM = [
  [0.0, [0, 0, 7.2], [0, 0, 0], 38, 'sine'],
  [0.8, [0, 0.9, 11.6], [0, 0.9, 0], 42, 'sine'],
  [bar(0) - 0.05, [0.3, 1.0, 10.8], [0.2, 1.0, 0], 42, 'inOut'],
  [bar(0) + 0.9, [0, 0.8, 11.2], [0, 0.8, 0], 42, 'sine'],
  [bar(1) - 0.1, [-0.2, 0.6, 11.4], [0, 0.6, 0], 42, 'inOut'],
  [bar(1) + 1.0, [0.3, 0.5, 11.8], [0.2, 0.5, 0], 42, 'sine'],
  [bar(2) - 0.05, [0.2, -1.9, 14.0], [0, -2.55, 0], 42, 'inOut'],
  [bar(3) - 0.35, [0, -2.0, 13.6], [0, -2.6, 0], 42, 'expo'],
  [bar(3) + 0.7, [0, 0.1, 10.8], [0, 0, 0], 38, 'sine'],
  [bar(4) - 0.05, [0, 0.3, 10.0], [0, 0, 0], 38, 'inOut'],
  [bar(4) + 1.0, [-0.4, 0.6, 10.6], [0.2, 0.1, 0], 42, 'sine'],
  [bar(5) - 0.1, [0.2, 0.6, 10.2], [0.4, 0.1, 0], 42, 'inOut'],
  [bar(5) + 1.0, [0.8, 0.5, 10.8], [0.9, 0.0, 0], 42, 'sine'],
  [bar(6) + 0.5, [0.3, 0.4, 10.0], [0.5, 0.1, 0], 42, 'in'],
  [bar(7) - 0.06, [0.2, 0.3, 8.0], [0.4, 0.2, 0], 42, 'expo'],
  [bar(7) + 1.0, [0, 0.5, 13.0], [0, 0.4, 0], 46, 'sine'],
  [bar(8) + 0.4, [-0.5, 0.5, 11.6], [-0.4, 0.2, 0], 42, 'sine'],
  [bar(9) + 0.45, [-0.4, 0.5, 11.4], [-0.3, 0.2, 0], 42, 'inOut'],
  [bar(9) + 1.6, [0, 0.8, 12.0], [0, 0.3, 0], 42, 'sine'],
  [bar(11), [0.5, 0.7, 11.6], [0.2, 0.3, 0], 42, 'sine'],
  [bar(13), [0, 0.9, 12.2], [0, 0.4, 0], 42, 'sine'],
  [bar(15) - 0.1, [0, 0.9, 12.0], [0, 0.4, 0], 42, 'inOut'],
  [bar(15) + 1.0, [0, 1.3, 9.0], [0, 1.0, -0.6], 42, 'sine'],
  [bar(17) + 0.5, [0, 1.0, 11.4], [0, 0.5, 0], 42, 'sine'],
  [bar(18) + 0.3, [0, 0.8, 8.6], [0, 0.6, 0.8], 42, 'sine'],
  [bar(19) + 0.8, [0, 2.4, 12.6], [0, 0.6, -0.5], 44, 'sine'],
  [bar(21), [0.6, 2.2, 11.8], [0.2, 0.5, -0.5], 44, 'sine'],
  [bar(22) - 0.1, [0.4, 2.4, 12.6], [0, 0.9, -0.5], 44, 'inOut'],
  [bar(22) + 0.9, [0, 2.6, 13.4], [0, 1.2, -0.5], 44, 'sine'],
  [bar(25) - 0.1, [0, 2.6, 13.4], [0, 1.0, -0.5], 44, 'inOut'],
  [bar(25) + 1.0, [0, 1.2, 12.6], [0, 0.3, 0], 42, 'sine'],
  [bar(27), [0.4, 1.6, 11.4], [0.2, 0.6, 0], 42, 'sine'],
  [bar(28) + 1.4, [0, 1.0, 11.8], [0, 0.4, 0], 42, 'sine'],
  [bar(30), [-0.6, 1.0, 11.6], [-0.4, 0.5, 0], 42, 'sine'],
  [bar(31) - 0.1, [-0.3, 0.8, 10.2], [-0.6, 0.3, 0], 42, 'inOut'],
  [bar(32) + 0.2, [-2.6, 0.9, 7.4], [-2.8, 0.7, 0], 42, 'sine'],
  [bar(33) + 1.0, [-2.6, 0.9, 7.8], [-2.8, 0.2, 0], 42, 'sine'],
  [bar(35) - 0.05, [-2.4, 1.0, 8.0], [-2.6, 0.2, 0], 42, 'inOut'],
  [bar(35) + 1.2, [0.6, -0.2, 9.0], [0.6, -0.5, 0], 42, 'sine'],
  [bar(37), [-0.6, 0.0, 9.6], [-0.6, -0.2, 0], 42, 'sine'],
  [bar(38) + 1.0, [-0.4, 0.1, 9.4], [-0.4, -0.2, 0], 42, 'sine'],
  [bar(39) + 0.5, [0.6, 0.0, 9.6], [0.6, -0.4, 0], 42, 'sine'],
  [bar(40) - 0.05, [0.5, 0.0, 9.4], [0.5, -0.4, 0], 42, 'inOut'],
  [bar(40) + 1.0, [0, 0.4, 9.0], [0, -0.1, 0.6], 42, 'sine'],
  [bar(41) + 1.4, [0, 0.2, 8.6], [0, -0.2, 0.6], 42, 'sine'],
  [bar(42) + 0.3, [0, 1.6, 8.0], [0, 2.4, 0], 42, 'in'],
  [bar(43) - 0.06, [0, 6.6, 2.6], [0, 7.2, -1.2], 42, 'expo'],
  [bar(43) + 1.0, [0, 2.4, 15.6], [0, 1.5, 0], 46, 'sine'],
  [bar(45), [-1.2, 2.7, 15.0], [0, 1.4, 0], 44, 'sine'],
  [bar(47), [1.2, 2.2, 14.4], [0, 1.3, 0], 44, 'sine'],
  [bar(49) - 0.05, [0.6, 2.2, 14.0], [0, 1.2, 0], 44, 'inOut'],
  [bar(49) + 1.0, [0, 1.6, 12.8], [0, 0.9, 0], 44, 'sine'],
  [bar(51) - 0.05, [0, 1.6, 12.6], [0, 0.9, 0], 44, 'inOut'],
  [bar(51) + 1.0, [0, 2.2, 14.6], [0, 1.5, 0], 44, 'sine'],
  [bar(53) - 0.05, [0, 2.2, 14.6], [0, 1.4, 0], 44, 'inOut'],
  [bar(53) + 1.2, [0.6, -0.2, 9.0], [0.6, -0.5, 0], 42, 'sine'],
  [bar(56), [-0.2, -0.3, 8.0], [-0.2, -0.5, 0.5], 42, 'sine'],
  [bar(57) - 0.05, [-0.2, -0.3, 7.8], [-0.2, -0.5, 0.5], 42, 'inOut'],
  [bar(57) + 1.2, [0, 2.2, 14.2], [0, 1.2, 0], 44, 'sine'],
  [bar(59), [0.4, 2.0, 13.6], [0, 1.2, 0], 44, 'sine'],
  [bar(61), [-0.4, 2.3, 14.0], [0, 1.2, 0], 44, 'sine'],
  [bar(63) - 0.05, [-0.2, 2.3, 14.2], [0, 1.3, 0], 44, 'inOut'],
  [bar(63) + 1.0, [0, 2.5, 15.0], [0, 1.6, 0], 44, 'sine'],
  [bar(65) - 0.1, [0, 2.5, 15.0], [0, 1.6, 0], 44, 'inOut'],
  [bar(65) + 1.2, [0, 3.2, 16.4], [0, 2.1, 0], 44, 'sine'],
  [bar(70) - 0.1, [0.3, 3.0, 16.0], [0, 2.0, 0], 44, 'inOut'],
  [bar(70) + 1.2, [0, 0.3, 11.6], [0, 2.0, 0], 42, 'sine'],
  [bar(72) - 0.1, [0, 0.3, 11.2], [0, 2.0, 0], 42, 'inOut'],
  [bar(73) - 0.1, [0, 0, 7.0], [0, 0, 0], 40, 'sine'],
  [DUR, [0, 0, 5.8], [0, 0, 0], 38, 'sine'],
];

// ---------------------------------------------------------------- 线
function buildLines(t) {
  nseg = 0;
  const win = (s, e, fi = 0.4, fo = 0.4) => clamp((t - s) / fi) * (1 - clamp((t - (e - fo)) / fo));
  // 录像机镜头照向人
  let w = win(bar(4) + 0.4, bar(7) - 0.1, 0.5, 0.4) * (1 - 0.6 * sstep(bar(6) - 0.1, bar(6) + 0.6, t));
  if (w > 0.001) for (const s of [-1, 1]) for (const v of [-1, 1]) seg(RC[0] - RCW - 0.62, RC[1] + 0.4 * s, RC[2] + 0.4 * v, RP[0] + 0.3, FL + 1.25 + 1.2 * s, RP[2] + 0.6 * v, WHITE, 0.08 * w, WHITE, 0.01 * w);
  // 时间线上的刻度：1985 那一点（红）连向人群的泡泡
  w = win(bar(20) + 0.2, bar(25) - 0.1, 0.6, 0.5) * sstep(bar(22) - 0.1, bar(22) + 0.6, t);
  if (w > 0.001) for (let k = 0; k < MN; k += 2) { const P = MPOS(k); seg(P[0] + 0.25, FL + 3.92 * MS + 1.3, P[2], TLX(1985), TLY - 0.1, -0.5, WARN, 0.12 * w, WARN, 0.04 * w); }
  // 世界那条带子：上下两条边，接缝
  w = win(bar(25) - 0.1, bar(35) - 0.1, 0.8, 0.8);
  if (w > 0.001) {
    for (let k = 0; k < 90; k++) { const x0 = -9 + k * 0.2, x1 = x0 + 0.2; for (const s of [-1, 1]) seg(x0, WY + s * WW / 2, WZ(x0) + s * 0.2, x1, WY + s * WW / 2, WZ(x1) + s * 0.2, BGOLD, 0.16 * w); }
    const j = sstep(bar(28, 2) - 0.05, bar(28, 2) + 0.2, t), sx = segX(t), fl = 1 + 2 * Math.exp(-Math.max(0, t - bar(28, 2)) * 3);
    if (j > 0) for (const e of [-0.9, 0.9]) seg(sx + e, WY - WW / 2 - 0.1, WZ(sx + e) - 0.2, sx + e, WY + WW / 2 + 0.1, WZ(sx + e) + 0.2, WHITE, 0.4 * j * w * fl);
  }
  // 克莱夫和她之间（第 39 小节起）
  // 收尾：地上那一份的外圈
  w = win(bar(43) + 0.2, bar(53), 0.8, 0.5) + win(bar(57) + 0.3, bar(72) + 0.5, 0.8, 0.8);
  if (w > 0.001) { const ww = Math.min(1, w); for (let k = 0; k < 96; k++) { const a0 = k / 96 * TAU, a1 = (k + 1) / 96 * TAU; seg(Math.cos(a0) * 6.2, FL - 0.02, Math.sin(a0) * 6.2 * 0.75 - 0.3, Math.cos(a1) * 6.2, FL - 0.02, Math.sin(a1) * 6.2 * 0.75 - 0.3, BGOLD, 0.12 * ww); } }
  lgeo.setDrawRange(0, nseg * 2); lgeo.attributes.position.needsUpdate = true; lgeo.attributes.color.needsUpdate = true;
}

const _v = new THREE.Vector3();
function project(x, y, z) { _v.set(x, y, z).project(camera); return [(_v.x + 1) * 960, (1 - _v.y) * 540, _v.z]; }
function anchor(name, t) {
  if (name === 'grpA') return project(GA[0], FL + 3.92 * GS + 0.25, GA[2]);
  if (name === 'grpB') return project(GB[0], FL + 3.92 * GS + 0.25, GB[2]);
  if (name === 'bubA') return project(BA[0], BA[1] + BR * 0.82 + 0.1, BA[2]);
  if (name === 'bubB') return project(BB[0], BB[1] + BR * 0.82 + 0.1, BB[2]);
  if (name === 'yr0') return project(TLX(1990), TLY + 0.22, -0.5);
  if (name === 'yr1') return project(TLX(2013), TLY + 0.22, -0.5);
  if (name.startsWith('wl')) {
    const j = +name.slice(2), sx = segX(t), [lift] = wl(t);
    if (j === 0) return project(sx, WY + 0.9 + lift * 1.4, WZ(sx));
    if (j === 1) return project(sx + 1.05, WY + 0.2 + (1 - wl(t)[1]) * 3.2, WZ(sx + 1.05));
    if (j === 2) return project(sx - 0.9, WY - 0.5, WZ(sx - 0.9));
    return project(4.35, WY + 0.5, WZ(4.35));
  }
  if (name.startsWith('ph')) { const j = +name.slice(2), P = PHOTO(j); return project(P[0] + (j % 2 ? 0.55 : -0.55), P[1], P[2]); }
  if (name.startsWith('k')) {
    const j = +name.slice(1);
    if (j === 0) return project(LB[0] - 0.8, LB[1] + 0.2, LB[2]);
    if (j === 1) return project(LB[0] + 0.8, LB[1] - 0.1, LB[2]);
    if (j === 2) { const G = GROUND(20); return project(G[0] - 0.4, G[1] + 0.1, G[2]); }
    return project(LC[0] + 0.3, LC[1], LC[2]);
  }
  return [960, 540, 0];
}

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
    const mn = document.createElement('div'); mn.className = 'main'; el.appendChild(mn); it.spans = spanify(mn, '记忆');
    const en = document.createElement('div'); en.className = 'en'; en.textContent = 'What is Memory'; el.appendChild(en); it.en = en;
    const ru = document.createElement('div'); ru.className = 'rule'; el.appendChild(ru); it.rule = ru;
  } else if (it.type === 'count') {
    el.className = 'blk count';
    el.innerHTML = `<div class="top">${it.top}</div><div><span class="num"></span>${it.unit ? `<span class="unit">${it.unit}</span>` : ''}${it.after ? `<span class="after">${it.after}</span>` : ''}</div>`;
    it.num = el.querySelector('.num');
  } else if (it.type === 'chap') {
    el.className = 'chap'; el.innerHTML = `<span class="n">${it.num}</span><span class="t">${it.text}</span>`;
  } else if (it.type === 'label') {
    el.className = 'label' + (it.dim ? ' dim' : ''); el.textContent = it.text; if (it.size) el.style.fontSize = it.size + 'px'; if (it.color) el.style.color = it.color;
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
    const ALL = '记忆What is Memory' + TXT_CHARS + TEXT.map((it) => [it.top, it.main, it.text, ...(it.lines || []).map((l) => l.text)].filter(Boolean).join('')).join('') + '0123456789.%';
    await Promise.all([
      document.fonts.load('300 100px "Noto Serif SC"', ALL), document.fonts.load('500 46px "Noto Serif SC"', ALL),
      document.fonts.load('400 100px EBG', '0123456789.%'), document.fonts.load('italic 400 40px EBG', 'What is Memory'),
    ]);
    await document.fonts.ready;
  } catch (e) { console.warn('font load', e); }
  for (const ch of TXT_CHARS) TXT.set(ch, sampleChar(ch));
  renderAt(0);
  window.__ready = true;
  // live preview when opened in a browser without the renderer driving it
  if (!navigator.webdriver) { const t0 = performance.now(); const loop = () => { renderAt(((performance.now() - t0) / 1000) % DUR); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
})();
