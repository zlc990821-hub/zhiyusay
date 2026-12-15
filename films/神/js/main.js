// 《神》 — 确定性的粒子片。window.renderAt(t) 画出第 t 秒那一帧。引擎沿用《生命》（两万个金色粒子连续变形 + 文字层）。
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
const rnd = mulberry32(20261216);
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
const SOFTFLASH = [bar(0), bar(1), bar(3), bar(9), bar(10), bar(11), bar(12), bar(15), bar(17), bar(19), bar(21), bar(22), bar(23), bar(25), bar(27), bar(29), bar(33), bar(35), bar(37), bar(39), bar(51), bar(56), bar(57), bar(59), bar(63), bar(65), bar(66), bar(70), bar(73)];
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

// ---------------------------------------------------------------- 开场：羽民（浑身长羽毛的人）和帝江（没有脸的神）
const YMX = -2.5, YMF = -1.75, YMS = 0.56;
const FEATH = [];
for (const sd of [-1, 1]) {
  for (let k = 0; k < 8; k++) { const u = k / 7; FEATH.push([sd * lerp(0.52, 0.66, u), lerp(1.12, -0.4, u), sd * lerp(1.0, 0.7, u), lerp(0.05, -0.7, u), lerp(1.1, 0.55, u)]); }
  for (let k = 0; k < 5; k++) { const u = k / 4; FEATH.push([sd * 0.34, lerp(0.75, -0.7, u), sd * 0.55, -0.85, lerp(0.75, 0.5, u)]); }
}
for (let k = 0; k < 3; k++) FEATH.push([(k - 1) * 0.07, 2.6, (k - 1) * 0.35, 1, 0.55]);
const NFE = FEATH.length;
function yuminAt(i, j, t, o) {
  if (j < 6000) {
    humanAt(i, t, o, j);
    if (o[1] > 1.5) { o[1] = 1.5 + (o[1] - 1.5) * 1.75; o[0] *= 0.9; }      // 长头
    o[0] = o[0] * YMS + YMX; o[1] = (o[1] + 2.2) * YMS + YMF; o[2] *= YMS;
    setBase(o, i, 0.28, 1); return;
  }
  const f = (j - 6000) % NFE, F = FEATH[f], u = S1[i], fl = 0.1 * Math.sin(t * 1.7 + f * 1.3);
  let dx = F[2], dy = F[3]; const l = Math.hypot(dx, dy); dx /= l; dy /= l;
  const c = Math.cos(fl), s = Math.sin(fl), ex = dx * c - dy * s, ey = dx * s + dy * c, L = F[4];
  const barb = S4[i] < 0.22 ? 0 : (S2[i] < 0.5 ? -1 : 1) * S3[i] * 0.17 * Math.sin(Math.PI * Math.pow(u, 0.8));
  const x = F[0] + ex * L * u - ey * barb + ex * Math.abs(barb) * 0.6, y = F[1] + ey * L * u + ex * barb + ey * Math.abs(barb) * 0.6;
  o[0] = x * YMS + YMX; o[1] = (y + 2.2) * YMS + YMF; o[2] = (-0.08 - 0.05 * u + G1[i] * 0.02) * YMS;
  setC(o, u > 0.75 ? IVORY : BGOLD, 0.28 + 0.14 * u, 0.9);
}
// 帝江：黄口袋，赤如丹火，六足四翼，没有脸，会跟着拍子跳舞
const DJN = 10400, DJX = 2.5, DJY = -0.2;
const LEGX = [-0.72, -0.42, -0.13, 0.13, 0.42, 0.72];
function dijiangAt(i, j, t, o, cx, cy, sc, g) {
  const ph = (t - B0) / PER, bob = 0.1 * beatEnv(t), sway = 0.09 * Math.sin(ph * Math.PI);
  if (j < 5200) {
    const lump = 1 + 0.035 * Math.sin(t * 2.3 + S1[i] * 20);
    o[0] = DIR[i * 3] * 1.0 * lump; o[1] = DIR[i * 3 + 1] * 0.78 * lump; o[2] = DIR[i * 3 + 2] * 0.8 * lump;
    setC(o, S1[i] < 0.6 ? AMBER : GOLD, 0.24, 0.95); mixC(o, FIRE, 0.35 * (0.5 + 0.5 * Math.sin(t * 3 + S2[i] * 12)));
  } else if (j < 7200) {
    const r = 0.52 * Math.sqrt(S2[i]); o[0] = DIR[i * 3] * r; o[1] = DIR[i * 3 + 1] * r * 0.85 + 0.08 * Math.sin(t * 4 + S1[i] * 9); o[2] = DIR[i * 3 + 2] * r;
    setC(o, FIRE, 0.16 + 0.12 * Math.sin(t * 7 + S3[i] * 30), 1.15); mixC(o, WHITE, 0.3 * (1 - S2[i]));
  } else if (j < 8700) {
    const L = ((j - 7200) / 250) | 0, lx = LEGX[L], sd = lx < 0 ? -1 : 1;
    const lift = (((Math.floor(ph) % 2) + 2) % 2 === L % 2) ? 0.16 * beatEnv(t) : 0;
    const A0 = [lx * 0.95, -0.6, 0.15], K = [lx * 1.25 + sd * 0.16, -0.88 + lift, 0.3], Fo = [lx * 1.3 + sd * 0.08, -1.2 + lift * 1.6, 0.35];
    const u = S1[i], A = u < 0.5 ? A0 : K, B = u < 0.5 ? K : Fo, w = (u < 0.5 ? u : u - 0.5) * 2;
    o[0] = lerp(A[0], B[0], w); o[1] = lerp(A[1], B[1], w); o[2] = lerp(A[2], B[2], w); jit(o, i, 0.015);
    setC(o, AMBER, 0.34, 0.9); mixC(o, FIRE, 0.25);
  } else {
    const W = ((j - 8700) / 425) | 0, sd = W % 2 ? 1 : -1, back = W < 2 ? 0 : 1, edge = S4[i] < 0.4;
    const phi = (back ? 0.25 : 0.6) + 0.55 * Math.sin(t * 8.5 + back * 1.2), L = back ? 1.05 : 1.35;
    const u = edge ? (S2[i] < 0.6 ? 1 : S1[i]) : Math.sqrt(S1[i]), v = edge ? (S2[i] < 0.6 ? S1[i] : (S3[i] < 0.5 ? 0 : 1)) : S2[i], ang = phi - v * 0.85;
    o[0] = sd * (0.3 + Math.cos(ang) * L * u); o[1] = 0.45 + Math.sin(ang) * L * u; o[2] = -0.25 - 0.3 * back - 0.25 * u;
    setC(o, edge ? BGOLD : IVORY, edge ? 0.34 : 0.17, 0.85);
  }
  rotZ(o, sway); o[0] = cx + o[0] * sc * g; o[1] = cy + bob + o[1] * sc * g; o[2] = o[2] * sc * g;
  o[6] *= Math.min(1, g * 1.5);
}

// ---------------------------------------------------------------- formations: f(i, t, o) -> o = [x,y,z, r,g,b, a, size]
function F_seed(i, t, o) {
  const h = heart(t);
  if (i < 700) { const r = 0.05 * (1 + 1.3 * h); o[0] = G1[i] * r; o[1] = G2[i] * r; o[2] = G3[i] * r; setC(o, i % 3 === 0 ? WHITE : BGOLD, 0.5 + 0.5 * h, 1); return; }
  if (i < 1100) { const r = 0.32 + 0.35 * S2[i] + 0.12 * h, a = S1[i] * TAU + t * (0.6 + S3[i]); o[0] = Math.cos(a) * r; o[1] = Math.sin(a) * r * 0.9; o[2] = G3[i] * 0.1; setC(o, GOLD, 0.16 + 0.25 * h, 0.8); return; }
  o[0] = G1[i] * 0.03; o[1] = G2[i] * 0.03; o[2] = G3[i] * 0.03; setC(o, GOLD, 0, 1);
}
function F_hook(i, t, o) {
  if (i < 9000) { yuminAt(i, i, t, o); return; }
  if (i < 9000 + DJN) { const g = E.back(clamp((t - bar(0) + 0.06) / 0.55)); dijiangAt(i, i - 9000, t, o, DJX, DJY, 1.0, g); return; }
  hide(o);
}
function F_titleRing(i, t, o) {
  const th = S1[i] * TAU + 0.22 * (t - bar(3)), r = 3.9 + G1[i] * 0.16 + (S2[i] < 0.18 ? G2[i] * 0.55 : 0);
  o[0] = Math.cos(th) * r; o[1] = G3[i] * 0.05; o[2] = Math.sin(th) * r; rotX(o, -1.32); o[1] -= 0.15;
  setBase(o, i, 0.2 + 0.12 * Math.sin(th * 3 + t), 1);
}
// 草丛：风吹草动，人脑当成「有谁在」；人开始对着天说话
const GFL = -1.6, RUS = [2.6, -1.2], GPX = -1.6, GPS = 0.5, SKYP = [1.2, 5.2, -5.5];
const GHEAD = [GPX, GFL + HEADY * GPS + 0.05, 0.05];
function F_grass(i, t, o) {
  if (i < 10800) {
    const b = (i / 6) | 0, u = (i % 6) / 5, bx = -6.5 + 13 * hsh(b, 1), bz = -5.5 + 7.8 * hsh(b, 2), h = 0.22 + 0.34 * hsh(b, 3);
    const dr2 = (bx - RUS[0]) ** 2 + (bz - RUS[1]) ** 2;
    const rz = sstep(bar(5) - 0.05, bar(5) + 0.25, t) * (1 - sstep(bar(6) - 0.4, bar(6) + 0.2, t)) * Math.exp(-dr2 / 0.45);
    const sw = 0.07 * Math.sin(t * 1.1 + bx * 0.55 + bz * 0.35) + 0.025 * Math.sin(t * 2.6 + b) + rz * 0.2 * Math.sin(t * 19 + b * 1.7);
    o[0] = bx + sw * u * u + G1[i] * 0.004; o[1] = GFL + h * u * (1 + 0.15 * rz); o[2] = bz + 0.3 * sw * u * u;
    setC(o, u > 0.7 ? BGOLD : GOLD, (0.09 + 0.2 * u) * (1 + 1.3 * rz), 0.85); return;
  }
  if (i < 11000) {
    const e = sstep(bar(5) + 0.45, bar(5) + 0.75, t) * (1 - sstep(bar(6) - 0.3, bar(6) + 0.1, t)), blink = frac((t - bar(5)) / 1.3) > 0.9 ? 0.15 : 1;
    o[0] = RUS[0] + (i % 2 ? 0.1 : -0.1) + G1[i] * 0.012; o[1] = GFL + 0.32 + G2[i] * 0.01; o[2] = RUS[1] + 0.2;
    setC(o, WHITE, 0.6 * e * blink, 0.9); return;
  }
  if (i < 16000) { figAt(i, t, o, GPS, GPX, GFL, 0); setBase(o, i, 0.27, 1); mixC(o, WHITE, 0.2 * sstep(bar(6), bar(7), t)); return; }
  if (i < 17600) {
    const v = sstep(bar(4) - 0.2, bar(4) + 0.8, t) * (1 - sstep(bar(5) - 0.1, bar(5) + 0.5, t)), sc = 1 + 0.5 * sstep(bar(5) - 0.1, bar(5) + 0.6, t);
    figAt(i, t * 0.5, o, 1.25, 0.4, 1.3, -6.5, (i * 11) % N); o[0] += G1[i] * 0.06 * (sc - 1) * 6; o[1] += G2[i] * 0.06 * (sc - 1) * 6;
    setC(o, S1[i] < 0.3 ? WHITE : BGOLD, 0.16 * v, 1.3); return;
  }
  if (i < 19000) {
    o[0] = -9 + 18 * S1[i]; o[1] = 2.2 + 5 * S2[i]; o[2] = -8 + 3.5 * S3[i];
    setC(o, S4[i] < 0.2 ? WHITE : BGOLD, 0.06 + 0.2 * Math.pow(0.5 + 0.5 * Math.sin(t * (1 + 2 * S4[i]) + S1[i] * 40), 3), 0.75); return;
  }
  const p = E.out(clamp((t - bar(6)) / 1.3)), s = S1[i] * p, vis = p > 0 ? 1 : 0;
  along(o, GHEAD[0], GHEAD[1], GHEAD[2], SKYP[0], SKYP[1], SKYP[2], s, 0.4); jit(o, i, 0.025);
  const pk = Math.pow(Math.max(0, Math.sin((s * 5 - t * 1.6) * TAU)), 8);
  setC(o, pk > 0.4 ? WHITE : BGOLD, (0.05 + 0.4 * pk + 0.15 * sstep(bar(7) - 0.6, bar(7), t)) * vis, 0.8);
}
const burstAt = (t0) => (i, t, o) => {
  const r = (1.6 + 11.5 * Math.pow(S4[i], 0.75)) * (1 + 0.035 * (t - t0));
  o[0] = DIR[i * 3] * r; o[1] = DIR[i * 3 + 1] * r * 0.8; o[2] = DIR[i * 3 + 2] * r; rotY(o, 0.05 * (t - t0));
  const hot = Math.exp(-(t - t0) * 0.9);
  setC(o, S4[i] < 0.3 ? WHITE : BGOLD, 0.3 + 0.12 * hot, 1);
  mixC(o, WHITE, 0.5 * hot);
};
// 千万人的念头往一处投，聚密了，活了
const GC = [0, 1.55, 0], GS = 0.3, GN1 = 12, GN2 = 16, GP1 = 450, GP2 = 325, GNA = GN1 * GP1 + GN2 * GP2;
const GPOS = [];
for (let k = 0; k < GN1; k++) { const a = (k / GN1) * TAU + 0.26, x = Math.sin(a) * 2.7, z = Math.cos(a) * 2.7; GPOS.push([x, z, faceTo(x, z, 0, 0), 0, -1]); }
for (let k = 0; k < GN2; k++) { const a = ((k + 0.5) / GN2) * TAU + 0.26, x = Math.sin(a) * 4.0, z = Math.cos(a) * 4.0; GPOS.push([x, z, faceTo(x, z, 0, 0), 1, bar(9) + 0.05 + k * 0.1]); }
const alive = (t) => E.out(clamp((t - bar(10)) / 0.7));
function F_gather(i, t, o) {
  if (i < GNA) {
    const n = i < GN1 * GP1 ? (i / GP1) | 0 : GN1 + (((i - GN1 * GP1) / GP2) | 0), P = GPOS[n];
    figFace(i, t + n * 0.37, o, GS, P[0], FL, P[1], P[2], (i * 7 + n * 131) % N);
    const ap = P[4] < 0 ? 1 : sstep(P[4], P[4] + 0.4, t);
    setBase(o, i, (P[3] ? 0.17 : 0.25) * ap, 0.95); if (P[3]) mixC(o, GREY, 0.3); return;
  }
  if (i < 15000) {
    const n = i % (GN1 + GN2), P = GPOS[n], ap = P[4] < 0 ? sstep(bar(8) - 0.2, bar(8) + 0.4, t) : sstep(P[4] + 0.2, P[4] + 0.6, t), u = frac(S1[i] + t * 0.32);
    along(o, P[0], FL + HEADY * GS + 0.05, P[1], GC[0], GC[1], GC[2], u, 0.6); jit(o, i, 0.02);
    setC(o, BGOLD, 0.3 * ap * Math.sin(Math.PI * u), 0.75); return;
  }
  if (i < 19400) {
    const g = sstep(bar(8), bar(10), t), q = alive(t), r = lerp(1.1, 0.28, g);
    const cx = GC[0] + G1[i] * r, cy = GC[1] + G2[i] * r, cz = GC[2] + G3[i] * r;
    figAt(i, t, o, 0.24, GC[0], GC[1] - 0.55, GC[2], (i * 3) % N);
    o[0] = lerp(cx, o[0], q); o[1] = lerp(cy, o[1], q); o[2] = lerp(cz, o[2], q);
    const pl = q * beatEnv(t);
    setC(o, S1[i] < 0.4 ? WHITE : BGOLD, (0.05 + 0.26 * g) * (1 - q) + (0.2 + 0.2 * pl) * q, 0.9 + 0.3 * pl); return;
  }
  const q = alive(t), a = S1[i] * TAU + t * 0.5, r = 0.78 * (1 + 0.06 * beatEnv(t));
  o[0] = GC[0] + Math.cos(a) * r; o[1] = GC[1] + Math.sin(a) * r; o[2] = GC[2] - 0.1;
  setC(o, BGOLD, 0.3 * q, 0.8);
}
// 关羽：一个武将；死后拜的人越来越多；侯、公、王、帝，一拍升一级
const GUS = 0.5, LV = [0.55, 1.2, 1.85, 2.5], GW = 20, GWP = 340;
const guLift = (t) => kv(t, [[0, 0], [bar(14, 0), LV[0], 0.3], [bar(14, 1), LV[1], 0.3], [bar(14, 2), LV[2], 0.3], [bar(14, 3), LV[3], 0.3]]);
const dead = (t) => sstep(bar(12), bar(12) + 0.7, t);
const worship = (t) => sstep(bar(12) + 0.6, bar(14, 3), t);
const GWPOS = [];
for (let k = 0; k < GW; k++) {
  const sd = k % 2 ? 1 : -1, a = sd * (0.6 + ((k >> 1) / (GW / 2 - 1)) * (Math.PI - 0.75)), r = 2.3 + 0.8 * ((k >> 1) % 2), x = Math.sin(a) * r, z = Math.cos(a) * r;
  GWPOS.push([x, z, faceTo(x, z, 0, 0), bar(12) + 0.6 + (k / GW) * (bar(14, 3) - bar(12) - 0.6)]);
}
function F_guan(i, t, o) {
  const ly = guLift(t), d = dead(t), w = worship(t);
  if (i < 6500) {
    figAt(i, t, o, GUS, 0, FL + ly, 0);
    setBase(o, i, 0.28 * (1 - 0.62 * d) + 0.16 * w, 1); mixC(o, GREY, 0.7 * d * (1 - w));
    mixC(o, WHITE, 0.22 * w + 0.15 * fillPulse(t, 13) + 0.4 * fillPulse(t, 14)); return;
  }
  if (i < 7700) {   // 长柄大刀
    const m = i - 6500; let x, y;
    if (m < 650) { x = 0.74 + G1[i] * 0.012; y = -2.05 + 4.75 * S1[i]; }
    else { const a = -1.2 + 2.5 * S1[i], th = 0.2 * Math.sin(Math.PI * S1[i]) + 0.02, r = 0.42 + th * S2[i]; x = 0.78 + Math.cos(a) * r; y = 2.35 + Math.sin(a) * r * 1.2; }
    o[0] = x * GUS; o[1] = (y + 2.2) * GUS + FL + ly; o[2] = 0.03;
    setC(o, BGOLD, 0.34 * (1 - 0.6 * d) + 0.12 * w, 0.85); mixC(o, GREY, 0.6 * d * (1 - w)); return;
  }
  if (i < 7700 + GW * GWP) {
    const n = ((i - 7700) / GWP) | 0, P = GWPOS[n], ap = sstep(P[3], P[3] + 0.35, t);
    figFace(i, t + n * 0.4, o, 0.22, P[0], FL, P[1], P[2], (i * 7 + n * 131) % N);
    setBase(o, i, 0.22 * ap, 0.9); return;
  }
  if (i < 18700) {
    const n = i % GW, P = GWPOS[n], ap = sstep(P[3] + 0.2, P[3] + 0.6, t), u = frac(S1[i] + t * 0.35);
    along(o, P[0], FL + HEADY * 0.22, P[1], 0, FL + ly + CHESTY * GUS, 0, u, 0.5); jit(o, i, 0.02);
    setC(o, BGOLD, 0.28 * ap * Math.sin(Math.PI * u), 0.75); return;
  }
  if (i < 19800) {
    const j = ((i - 18700) / 275) | 0, ap = sstep(bar(14, j) - 0.02, bar(14, j) + 0.15, t), fl = t >= bar(14, j) ? Math.exp(-(t - bar(14, j)) * 4) : 0;
    const a = S1[i] * TAU, rr = 0.95 + 0.25 * fl; o[0] = Math.cos(a) * rr; o[1] = FL + LV[j] + G1[i] * 0.01; o[2] = Math.sin(a) * rr * 0.45;
    setC(o, j === 3 ? WHITE : BGOLD, (0.28 + 0.4 * fl) * ap, 0.85); return;
  }
  const ap = sstep(bar(14, 3), bar(14, 3) + 0.3, t), a = S1[i] * TAU + t * 0.6;
  o[0] = Math.cos(a) * 0.42; o[1] = FL + ly + 3.95 * GUS + Math.sin(a) * 0.42; o[2] = -0.12;
  setC(o, WHITE, 0.4 * ap, 0.85);
}
// 一张以地球为底座的网：念头落进去，聚成结；你求它，它回应
const GLC = [0, -3.1, 0], GR = 2.75, NR = 3.45, NN = 260;
const NDIR = new Float32Array(NN * 3);
for (let k = 0; k < NN; k++) { const y = 1 - (2 * (k + 0.5)) / NN, r = Math.sqrt(1 - y * y), th = k * 2.399963; NDIR[k * 3] = Math.cos(th) * r; NDIR[k * 3 + 1] = y; NDIR[k * 3 + 2] = Math.sin(th) * r; }
const NEDGE = [];
{
  const seen = new Set();
  for (let a = 0; a < NN; a++) {
    const d = [];
    for (let b = 0; b < NN; b++) if (b !== a) d.push([(NDIR[a * 3] - NDIR[b * 3]) ** 2 + (NDIR[a * 3 + 1] - NDIR[b * 3 + 1]) ** 2 + (NDIR[a * 3 + 2] - NDIR[b * 3 + 2]) ** 2, b]);
    d.sort((p, q) => p[0] - q[0]);
    for (let m = 0; m < 3; m++) { const b = d[m][1], key = a < b ? a * 1000 + b : b * 1000 + a; if (!seen.has(key)) { seen.add(key); NEDGE.push([a, b]); } }
  }
}
const gRot = (t) => 0.03 * t;
function toGlobe(o, t) { rotY(o, gRot(t)); o[0] += GLC[0]; o[1] += GLC[1]; o[2] += GLC[2]; }
function nodeAt(k, r, t, o) { o[0] = NDIR[k * 3] * r; o[1] = NDIR[k * 3 + 1] * r; o[2] = NDIR[k * 3 + 2] * r; toGlobe(o, t); }
function pickNode(tx, ty, tz, tt, avoid = []) {
  let best = 0, bd = -2; const v = new Float32Array(3);
  for (let k = 0; k < NN; k++) { if (avoid.includes(k)) continue; v[0] = NDIR[k * 3]; v[1] = NDIR[k * 3 + 1]; v[2] = NDIR[k * 3 + 2]; rotY(v, gRot(tt)); const d = v[0] * tx + v[1] * ty + v[2] * tz; if (d > bd) { bd = d; best = k; } }
  return best;
}
const KN = pickNode(0.3, 0.76, 0.58, bar(20));
const KF = pickNode(-0.42, 0.6, 0.68, bar(71), [KN]);
const KNS = [];
for (let k = 0; k < NN && KNS.length < 18; k++) if (k !== KN && k !== KF && NDIR[k * 3 + 1] > 0.0 && hsh(k, 9) < 0.17) KNS.push(k);
const KFLAG = new Uint8Array(NN); KNS.forEach((k) => (KFLAG[k] = 2)); KFLAG[KN] = 1; KFLAG[KF] = 3;
const finale = (t) => t > bar(60);
const kMain = (t) => (finale(t) ? 0.85 : sstep(bar(18) + 0.4, bar(20), t));
const kOth = (t) => (finale(t) ? 0.7 : sstep(bar(22), bar(22) + 0.8, t));
const kNew = (t) => sstep(bar(71), bar(72) - 0.2, t);
const fl22 = (t) => (!finale(t) && t >= bar(22) ? Math.exp(-(t - bar(22)) * 2) : 0);
const globeBoost = (t) => 1 + 0.55 * sstep(bar(16), bar(17), t) * (1 - sstep(bar(18), bar(19), t));
const frontK = (o) => 0.35 + 0.65 * clamp((o[2] - GLC[2]) / NR * 0.5 + 0.5);
function tangentRing(k, r, ang, o) {
  const nx = NDIR[k * 3], ny = NDIR[k * 3 + 1], nz = NDIR[k * 3 + 2];
  let ux = nz, uy = 0, uz = -nx; let l = Math.hypot(ux, uy, uz); if (l < 1e-3) { ux = 1; uy = 0; uz = 0; l = 1; } ux /= l; uz /= l;
  const wx = ny * uz - nz * uy, wy = nz * ux - nx * uz, wz = nx * uy - ny * ux, c = Math.cos(ang) * r, s = Math.sin(ang) * r;
  o[0] = nx * GR + ux * c + wx * s; o[1] = ny * GR + uy * c + wy * s; o[2] = nz * GR + uz * c + wz * s;
}
function F_net(i, t, o) {
  const fin = finale(t), km = kMain(t), ko = kOth(t);
  if (i < 6000) {
    let dx, dy, dz;
    if (i < 3600) { const lon = ((i % 12) / 12) * TAU, lat = -Math.PI / 2 + S1[i] * Math.PI; dx = Math.cos(lat) * Math.cos(lon); dy = Math.sin(lat); dz = Math.cos(lat) * Math.sin(lon); }
    else { const lat = [-1.05, -0.6, -0.2, 0.2, 0.6, 1.05][i % 6], lon = S1[i] * TAU; dx = Math.cos(lat) * Math.cos(lon); dy = Math.sin(lat); dz = Math.cos(lat) * Math.sin(lon); }
    o[0] = dx * GR; o[1] = dy * GR; o[2] = dz * GR; toGlobe(o, t);
    setC(o, S2[i] < 0.5 ? GOLD : BGOLD, 0.2 * frontK(o) * globeBoost(t), 0.8); return;
  }
  if (i < 8600) {
    const k = (i - 6000) % NN; nodeAt(k, NR, t, o); jit(o, i, 0.025);
    const fg = KFLAG[k], lv = fg === 1 ? km : fg === 2 ? ko : fg === 3 ? kNew(t) : 0;
    setC(o, lv > 0.3 ? WHITE : BGOLD, (0.2 + 0.3 * lv) * frontK(o), 0.9 + 0.6 * lv); return;
  }
  if (i < 13600) {
    const u = frac(S1[i] + t * 0.38), c = sstep(bar(18), bar(19), t);
    let tgt = -1;
    if (fin) tgt = S2[i] < 0.3 ? KN : KNS[i % KNS.length];
    else if (S2[i] < 0.7 * c) tgt = KN;
    else if (S3[i] < 0.8 * ko) tgt = KNS[i % KNS.length];
    const rx = DIR[i * 3], ry = DIR[i * 3 + 1], rz = DIR[i * 3 + 2];
    let sx, sy, sz, ex, ey, ez;
    if (tgt >= 0) {
      const ax = NDIR[tgt * 3] + 0.5 * rx, ay = NDIR[tgt * 3 + 1] + 0.5 * ry, az = NDIR[tgt * 3 + 2] + 0.5 * rz, l = Math.hypot(ax, ay, az);
      sx = (ax / l) * GR; sy = (ay / l) * GR; sz = (az / l) * GR; ex = NDIR[tgt * 3] * NR; ey = NDIR[tgt * 3 + 1] * NR; ez = NDIR[tgt * 3 + 2] * NR;
    } else { sx = rx * GR; sy = ry * GR; sz = rz * GR; ex = rx * NR; ey = ry * NR; ez = rz * NR; }
    o[0] = lerp(sx, ex, u); o[1] = lerp(sy, ey, u); o[2] = lerp(sz, ez, u);
    const bl = 1 + 0.08 * Math.sin(Math.PI * u); o[0] *= bl; o[1] *= bl; o[2] *= bl; toGlobe(o, t);
    setC(o, BGOLD, (tgt >= 0 ? 0.32 : 0.24) * Math.sin(Math.PI * u) * frontK(o), 0.75); return;
  }
  if (i < 17600) {
    let k = KN, sc = 1, lv = km, fl = fl22(t);
    if (fin) { if (i % 4) { k = KNS[(i >> 2) % KNS.length]; sc = 0.55; lv = ko; fl = 0; } }
    else if (S3[i] < 0.45 * ko) { k = KNS[i % KNS.length]; sc = 0.6; lv = ko; fl = 0; }
    nodeAt(k, NR, t, _a);
    const r = lerp(0.7, 0.32, fin ? 1 : sstep(bar(19), bar(20), t)) * sc * (1 + 0.6 * fl), sw = fin ? 1 : sstep(bar(20), bar(20) + 0.6, t);
    const ang = S1[i] * TAU + t * (1.5 + 2 * S2[i]); tiltCircle(i, r * (0.25 + 0.75 * S3[i]), ang, o, _a[0], _a[1], _a[2]);
    const gx = _a[0] + G1[i] * r * 0.6, gy = _a[1] + G2[i] * r * 0.6, gz = _a[2] + G3[i] * r * 0.6;
    o[0] = lerp(gx, o[0], sw); o[1] = lerp(gy, o[1], sw); o[2] = lerp(gz, o[2], sw);
    setC(o, S4[i] < 0.3 ? WHITE : BGOLD, (0.085 * lv * (1 + 0.6 * beatEnv(t) * sw) + 0.12 * fl) * frontK(o) * (k === KN ? 1 : 2.2), 0.8 + 0.3 * fl); return;
  }
  if (i < 19600) {
    // 你求它，它就回应（第 21 小节）；结尾：你的念头投到哪里，哪里就长出一尊神（第 70–72 小节）
    const k = fin ? KF : KN, t0 = fin ? bar(70) + 0.3 : bar(21);
    const vis = fin ? sstep(bar(70) - 0.2, bar(70) + 0.4, t) : sstep(bar(21) - 0.3, bar(21) + 0.1, t) * (1 - sstep(bar(22) + 0.4, bar(23) - 0.2, t));
    const m = i - 17600;
    nodeAt(k, GR, t, _a); nodeAt(k, NR, t, _b);
    if (m < 500) {   // 求的那个人：地上的一点光（结尾是一个小人）
      if (fin) { figAt(i, t, o, 0.085, _a[0], _a[1] - 0.05, _a[2], (i * 13) % N); setC(o, BGOLD, 0.45 * vis, 0.8); mixC(o, WHITE, 0.3); return; }
      const back = clamp((t - t0 - 1.0) / 0.7), arrive = t > t0 + 1.7 ? Math.exp(-(t - t0 - 1.7) * 2) : 0;
      o[0] = _a[0] + G1[i] * 0.05; o[1] = _a[1] + G2[i] * 0.05; o[2] = _a[2] + G3[i] * 0.05;
      setC(o, WHITE, (0.35 + 0.5 * arrive + 0.2 * back) * vis, 1.0 + 0.5 * arrive); return;
    }
    if (m < 1500 || !fin) {   // 那一缕
      const s = S1[i], grow = fin ? E.out(clamp((t - t0) / 1.0)) : 1, ss = s * grow;
      o[0] = lerp(_a[0], _b[0], ss); o[1] = lerp(_a[1], _b[1], ss); o[2] = lerp(_a[2], _b[2], ss); jit(o, i, 0.012);
      let pk = 0;
      if (!fin) {
        const up = clamp((t - t0) / 0.9), dn = 1 - clamp((t - t0 - 1.0) / 0.7);
        if (t > t0 && t < t0 + 0.95) pk = Math.exp(-(((s - up) / 0.08) ** 2));
        if (t > t0 + 1.0 && t < t0 + 1.75) pk = Math.max(pk, 1.3 * Math.exp(-(((s - dn) / 0.08) ** 2)));
      } else pk = Math.pow(Math.max(0, Math.sin((s * 3 - t * 1.2) * TAU)), 8);
      setC(o, pk > 0.3 ? WHITE : BGOLD, (0.12 + 0.55 * pk) * vis, 0.75 + 0.3 * pk); return;
    }
    // 结尾：新长出来的一尊
    const g = kNew(t); figAt(i, t, o, 0.24 * (0.4 + 0.6 * g), _b[0], _b[1] - 0.5 * (0.4 + 0.6 * g), _b[2], (i * 9) % N);
    setC(o, S1[i] < 0.4 ? WHITE : BGOLD, 0.5 * g, 0.9); return;
  }
  // 回应到了：那个人脚下一圈波纹
  const k = fin ? KF : KN, t1 = fin ? bar(72) - 0.3 : bar(21) + 1.7, age = t - t1;
  if (age < 0 || age > 2.2) { hide(o); return; }
  tangentRing(k, 0.1 + 0.55 * age, S1[i] * TAU, o); toGlobe(o, t);
  setC(o, BGOLD, 0.4 * Math.exp(-age * 1.6), 0.8);
}
// 信则有：门开了，回应才进得来
const DPX = -1.7, DPS = 0.52, DDX = 1.25, DW = 1.05, DH = 2.35, DLT = [DDX, FL + 1.15, -1.7];
const doorAng = (t) => 1.3 * E.out(clamp((t - bar(25)) / 0.9));
const recv = (t) => sstep(bar(26), bar(26) + 1.2, t);
const DTH = [DDX, FL + 1.2, 0], DCH = [DPX + 0.1, FL + CHESTY * DPS, 0.25];
function F_door(i, t, o) {
  const op = doorAng(t) / 1.3, rc = recv(t);
  if (i < 6000) { figFace(i, t, o, DPS, DPX, FL, 0.2, 0.75); setBase(o, i, 0.27 + 0.1 * rc, 1); mixC(o, WHITE, 0.35 * rc); return; }
  if (i < 7100) { rectPt(S1[i], DDX, FL + DH / 2, DW + 0.16, DH + 0.08, o); o[1] = Math.max(o[1], FL); o[2] = 0; setC(o, BGOLD, 0.3, 0.85); return; }
  if (i < 8700) {
    const a = doorAng(t), m = i - 7100;
    if (m < 900) rectPt(S1[i], DW / 2, DH / 2, DW, DH, o);
    else if (S2[i] < 0.5) rectPt(S1[i], DW / 2, DH * 0.7, DW * 0.66, DH * 0.36, o);
    else rectPt(S1[i], DW / 2, DH * 0.27, DW * 0.66, DH * 0.3, o);
    const px = o[0]; o[0] = DDX - DW / 2 + px * Math.cos(a); o[1] += FL; o[2] = px * Math.sin(a);
    setC(o, GOLD, m < 900 ? 0.26 : 0.12, 0.8); return;
  }
  if (i < 11700) {
    const r = 0.6 * Math.pow(S2[i], 0.6); o[0] = DLT[0] + DIR[i * 3] * r; o[1] = DLT[1] + DIR[i * 3 + 1] * r; o[2] = DLT[2] + DIR[i * 3 + 2] * r;
    setC(o, S1[i] < 0.4 ? WHITE : BGOLD, (0.02 + 0.3 * op) * (1 + 0.3 * beatEnv(t) * op), 1.0); return;
  }
  if (i < 12300) {   // 门缝里漏出来的光
    if (S1[i] < 0.7) { o[0] = DDX + DW / 2 - 0.02; o[1] = FL + S2[i] * DH; } else { o[0] = DDX - DW / 2 + S2[i] * DW; o[1] = FL + 0.01; }
    o[2] = 0.02; setC(o, WHITE, 0.3 * (1 - op) * sstep(bar(23), bar(23) + 0.8, t), 0.7); return;
  }
  if (i < 14800) {   // 照到地上的光
    const zf = S2[i], x = DDX + (S1[i] - 0.5) * (DW + 1.1 * zf);
    o[0] = x; o[1] = FL + 0.01; o[2] = 0.05 + 2.6 * zf * op;
    setC(o, BGOLD, 0.11 * op * (1 - 0.6 * zf), 0.8); return;
  }
  if (i < 16300) {   // 光穿过门洞
    const u = S1[i], px = DDX + (S2[i] - 0.5) * DW * 0.9, py = FL + S3[i] * DH * 0.95, f = 1 + 1.4 * u;
    o[0] = lerp(DLT[0], DLT[0] + (px - DLT[0]) * f, 1); o[1] = DLT[1] + (py - DLT[1]) * f; o[2] = DLT[2] + (0 - DLT[2]) * f;
    setC(o, BGOLD, 0.06 * op * (1 - u), 0.75); return;
  }
  if (i < 18300) {   // 回应：一缕光走进来，落到胸口
    const p = sstep(bar(26), bar(26) + 0.8, t), u = frac(S1[i] + t * 0.45) * p;
    if (u < 0.45) along(o, DLT[0], DLT[1], DLT[2], DTH[0], DTH[1], DTH[2], u / 0.45);
    else along(o, DTH[0], DTH[1], DTH[2], DCH[0], DCH[1], DCH[2], (u - 0.45) / 0.55, 0.15);
    jit(o, i, 0.02); setC(o, WHITE, 0.38 * (p > 0 ? 1 : 0), 0.75); return;
  }
  hide(o, DLT[0], DLT[1], DLT[2]);
}
// 人要什么，就聚出什么神：四扇门，一拍开一扇
const D4 = [[-6.0, -0.5], [-4.3, -1.5], [4.3, -1.5], [6.0, -0.5]], D4W = DW * 0.85, D4H = DH * 0.85, D4P = [0, FL, 0.8];
const d4Ang = (t, j) => 1.3 * E.out(clamp((t - bar(28, j)) / 0.5));
function F_doors4(i, t, o) {
  if (i < 6000) { let n = 0; for (let j = 0; j < 4; j++) n += sstep(bar(28, j), bar(28, j) + 0.3, t); figAt(i, t, o, 0.48, D4P[0], FL, D4P[2]); setBase(o, i, 0.27 + 0.03 * n, 1); mixC(o, WHITE, 0.07 * n); return; }
  if (i < 16000) {
    const m = i - 6000, j = (m / 2500) | 0, q = m % 2500, [dx, dz] = D4[j], a = d4Ang(t, j), op = a / 1.3, fa = faceTo(dx, dz, 0, 0.8);
    if (q < 700) { rectPt(S1[i], 0, D4H / 2, D4W + 0.14, D4H + 0.06, o); o[1] = Math.max(o[1], 0); o[2] = 0; setC(o, BGOLD, 0.26, 0.85); }
    else if (q < 1300) { rectPt(S1[i], D4W / 2, D4H / 2, D4W, D4H, o); const px = o[0]; o[0] = -D4W / 2 + px * Math.cos(a); o[2] = px * Math.sin(a); setC(o, GOLD, 0.22, 0.8); }
    else if (q < 2200) { figAt(i, t + j, o, 0.17, 0, 0.05, -0.4, (i * 5) % N); const g = sstep(bar(28, j), bar(28, j) + 0.3, t); setC(o, S1[i] < 0.4 ? WHITE : BGOLD, 0.3 * g, 0.85); }
    else { const r = 0.5 * Math.sqrt(S2[i]); o[0] = DIR[i * 3] * r; o[1] = D4H * 0.5 + DIR[i * 3 + 1] * r; o[2] = -0.45 + DIR[i * 3 + 2] * r; setC(o, BGOLD, 0.02 + 0.28 * op, 1.0); }
    rotY(o, fa); o[0] += dx; o[1] += FL; o[2] += dz; return;
  }
  if (i < 18000) {
    const j = i % 4, [dx, dz] = D4[j], g = sstep(bar(28, j) + 0.1, bar(28, j) + 0.5, t), u = frac(S1[i] + t * 0.5);
    along(o, D4P[0], FL + CHESTY * 0.48, D4P[2], dx, FL + 0.9, dz, u, 0.3); jit(o, i, 0.02);
    setC(o, BGOLD, 0.35 * g * Math.sin(Math.PI * u), 0.75); return;
  }
  const j = i % 4, [dx, dz] = D4[j], op = d4Ang(t, j) / 1.3, fa = faceTo(dx, dz, 0, 0.8), zf = S2[i];
  o[0] = (S1[i] - 0.5) * (D4W + 0.9 * zf); o[1] = 0.01; o[2] = 0.05 + 1.8 * zf * op; rotY(o, fa); o[0] += dx; o[1] += FL; o[2] += dz;
  setC(o, BGOLD, 0.1 * op * (1 - 0.6 * zf), 0.8);
}
// 自然神、社会神、行业神：每一尊底下，都是一群人
const TIERS = [[2.3, 5, 6.4], [0.75, 4, 5.0], [-0.8, 3, 3.4]], TCF = -2.75, TCZ = [-1.6, -0.2, 1.1];
const TK = [];
TIERS.forEach(([y, n, w], j) => { for (let k = 0; k < n; k++) TK.push([-w / 2 + (w * k) / (n - 1), y, j]); });
const tierOn = (t, j) => sstep(bar(29 + j) - 0.1, bar(29 + j) + 0.5, t);
function F_tiers(i, t, o) {
  const all = sstep(bar(32), bar(32) + 0.5, t);
  if (i < 8400) {
    const k = (i / 700) | 0, q = i % 700, [x, y, j] = TK[k], on = tierOn(t, j);
    if (q < 540) { figAt(i, t + k, o, 0.15, x, y - 0.33, 0, (i * 5) % N); setC(o, S1[i] < 0.3 ? WHITE : BGOLD, 0.3 * on, 0.85); }
    else { const a = S1[i] * TAU + t * 0.4; o[0] = x + Math.cos(a) * 0.36; o[1] = y + Math.sin(a) * 0.36; o[2] = -0.05; setC(o, BGOLD, 0.24 * on * (1 + 0.5 * all * beatEnv(t)), 0.75); }
    return;
  }
  if (i < 13200) {
    const k = i % 12, [x, y, j] = TK[k], on = tierOn(t, j), u = frac(S1[i] + t * 0.3 * (1 + all));
    const sx = x * 1.15 + (S2[i] - 0.5) * 1.1, sz = TCZ[j] + (S3[i] - 0.5) * 0.9;
    along(o, sx, TCF + 0.12, sz, x, y - 0.4, 0, u); jit(o, i, 0.01);
    setC(o, BGOLD, (0.13 + 0.15 * all) * on * Math.sin(Math.PI * u), 0.7); return;
  }
  if (i < 18600) {
    const k = (i - 13200) % 12, [x, , j] = TK[k], on = tierOn(t, j), a = S1[i] * TAU, r = 0.62 * Math.sqrt(S2[i]);
    o[0] = x * 1.15 + Math.cos(a) * r; o[1] = TCF + S4[i] * 0.14; o[2] = TCZ[j] + Math.sin(a) * r * 0.75;
    setC(o, GOLD, (0.16 + 0.14 * all * beatEnv(t)) * on, 0.8); return;
  }
  const j = (i - 18600) % 3, [y, , w] = TIERS[j], on = tierOn(t, j);
  o[0] = (S1[i] - 0.5) * (w + 1.6); o[1] = y - 0.45 + G1[i] * 0.05; o[2] = G2[i] * 0.25;
  setC(o, DGOLD, 0.1 * on * (1 - Math.abs(S1[i] - 0.5) * 1.6), 0.8);
}
// 帝江回来：它管的是歌舞
const DJ2 = [4.4, -0.8];
function F_dj2(i, t, o) {
  if (i < DJN) { dijiangAt(i, i, t, o, DJ2[0], DJ2[1], 0.95, 1); return; }
  const ring = (i - DJN) % 5, nb = Math.floor((t - B0) / PER) - ring, age = t - (B0 + nb * PER), a = S1[i] * TAU, r = 1.4 + 1.8 * age;
  o[0] = DJ2[0] + Math.cos(a) * r; o[1] = DJ2[1] + Math.sin(a) * r * 0.9; o[2] = -0.3;
  setC(o, BGOLD, 0.15 * Math.exp(-age * 0.9) * sstep(bar(33), bar(33) + 0.5, t), 0.8);
}
// 绝地天通：家家通神；一刀切开，天归天，地归地；人自己亮起来
const TTN = 11, TTS = 0.3, CUTY = 1.0, SKY0 = 3.4;
const ttX = (k) => (k - 5) * 1.2, ttZ = (k) => [0, -0.5, 0.3][k % 3];
const skyY = (t) => SKY0 + 2.8 * E.inOut(clamp((t - bar(37) - 0.4) / 2.6));
const cutT = (k) => bar(37) + 0.12 + (k / 10) * 0.45;
const selfLit = (t) => sstep(bar(39), bar(39) + 1.2, t);
function F_tongtian(i, t, o) {
  const sl = selfLit(t);
  if (i < 8250) {
    const k = (i / 750) | 0; figAt(i, t + k * 0.5, o, TTS * (1 + 0.08 * sl), ttX(k), FL, ttZ(k), (i * 7 + k * 131) % N);
    setBase(o, i, 0.25 + 0.08 * sl, 0.95); mixC(o, WHITE, 0.45 * sl * (0.65 + 0.35 * beatEnv(t))); return;
  }
  if (i < 12870) {
    const k = (i - 8250) % TTN, s = S1[i], hy = FL + HEADY * TTS + 0.05, busy = 1 + sstep(bar(36), bar(36) + 0.3, t);
    let y = lerp(hy, SKY0, s), a = 0.14;
    const pk = Math.pow(Math.max(0, Math.sin((s * 4 - t * 0.9 * busy * (k % 2 ? 1 : -1)) * TAU)), 10);
    a += 0.35 * pk;
    const tc = cutT(k);
    if (t > tc) { const d = t - tc; if (y > CUTY) { y += skyY(t) - SKY0; a *= 0.7 * (1 - sstep(tc + 0.5, tc + 2.6, t)); } else { y -= 0.5 * d * d * s; a *= Math.exp(-d * 2.2); } }
    o[0] = ttX(k) + G1[i] * 0.012; o[1] = y; o[2] = ttZ(k); setC(o, pk > 0.4 ? WHITE : BGOLD, a, 0.75); return;
  }
  if (i < 17870) {
    o[0] = -8.5 + 17 * S1[i]; o[1] = skyY(t) + 0.25 * G1[i] + 0.15 * Math.sin(o[0] * 0.8 + t * 0.4); o[2] = -4.5 + 5.5 * S2[i];
    const dim = 1 - 0.55 * sstep(bar(37) + 0.3, bar(38) + 0.5, t);
    setC(o, S3[i] < 0.25 ? WHITE : BGOLD, (0.09 + 0.08 * Math.sin(t * 0.8 + S4[i] * 30)) * dim, 0.9); return;
  }
  if (i < 18870) {
    const xs = lerp(-8, 8, clamp((t - bar(37) - 0.05) / 0.6)), x = -8 + 16 * S1[i];
    const fl = t > bar(37) ? Math.min(1, Math.exp(-(t - bar(37) - 0.5) * 1.6)) : 0, keep = 1 - sstep(bar(39), bar(39) + 1.0, t);
    o[0] = x; o[1] = CUTY + G1[i] * 0.01; o[2] = 0;
    setC(o, WHITE, x < xs ? (0.12 + 0.4 * fl) * keep : 0, 0.85); return;
  }
  hide(o);
}
// 几十亿人每天望着同一处
const SRW = 4, SCL = 9, SPN = 300, SCS = 0.27, SNA = SRW * SCL;
const sPos = (n) => { const r = (n / SCL) | 0, c = n % SCL; return [(c - 4) * 1.45 + 0.5 * (r % 2), 1.6 - r * 1.5]; };
const phoneOn = (n, t) => sstep(bar(40) + 0.1 + hsh(n, 4) * 1.6, bar(40) + 0.3 + hsh(n, 4) * 1.6, t);
const ATT = [0, 3.9, -4.6], N0 = 4;
function phonePos(n) { const [x, z] = sPos(n); return [x, FL + 3.75 * SCS, z - 0.2]; }
function F_screens(i, t, o) {
  if (i < SNA * SPN) {
    const n = (i / SPN) | 0, [x, z] = sPos(n);
    figFace(i, t + n * 0.3, o, SCS, x, FL, z, Math.PI, (i * 7 + n * 131) % N);
    setBase(o, i, 0.2, 0.9); mixC(o, WHITE, 0.2 * phoneOn(n, t)); return;
  }
  if (i < SNA * SPN + SNA * 60) {
    const n = (i - SNA * SPN) % SNA, [px, py, pz] = phonePos(n), on = phoneOn(n, t);
    if (S2[i] < 0.6) rectPt(S1[i], px, py, 0.13, 0.21, o); else { o[0] = px + (S1[i] - 0.5) * 0.13; o[1] = py + (S3[i] - 0.5) * 0.21; }
    o[2] = pz; setC(o, WHITE, 0.08 + 0.5 * on, 0.8); return;
  }
  if (i < 18620) {
    const n = i % SNA, [px, py, pz] = phonePos(n), ap = sstep(bar(41) + hsh(n, 5) * 0.8, bar(41) + 0.4 + hsh(n, 5) * 0.8, t), u = frac(S1[i] + t * 0.35);
    along(o, px, py, pz, ATT[0], ATT[1], ATT[2], u, 0.4); jit(o, i, 0.02);
    setC(o, BGOLD, 0.36 * ap * Math.sin(Math.PI * u), 0.75); return;
  }
  if (i < 19300) {
    const g = sstep(bar(41) + 0.3, bar(42), t), r = 0.35 * (1 + 0.2 * beatEnv(t));
    o[0] = ATT[0] + G1[i] * r; o[1] = ATT[1] + G2[i] * r; o[2] = ATT[2] + G3[i] * r; setC(o, WHITE, 0.4 * g, 1.0); return;
  }
  const [px, py, pz] = phonePos(N0), on = phoneOn(N0, t);
  o[0] = px + (S1[i] - 0.5) * 0.13; o[1] = py + (S2[i] - 0.5) * 0.21; o[2] = pz - 0.005;
  setC(o, WHITE, 0.25 * on, 0.55);
}
// 新的神：屏幕吃注意力，回应得最快，也最会把你留住
const SCN = [0, 0.7, -2.4], SW2 = 2.5, SH2 = 4.3;
const YOU = [2.7, FL, 1.3], YS = 0.56, YANG = faceTo(2.7, 1.3, 0, -2.4);
const YEYE = [YOU[0] - 0.07, FL + 3.92 * YS, YOU[2] - 0.12];
const YCH = [YOU[0], FL + CHESTY * YS, YOU[2]];
const scrollY = (t) => 0.35 * t + 1.5 * Math.max(0, t - bar(47));
const HK = [[-1.95, 2.3, -2.2], [1.95, 2.3, -2.2], [-1.95, -0.5, -2.2], [1.95, 0.9, -2.2]];
const hookOn = (t, j) => sstep(bar(50, j) - 0.02, bar(50, j) + 0.12, t);
const warnA = (t) => sstep(bar(50), bar(51), t);
function F_algo(i, t, o) {
  if (i < 1600) { rectPt(S1[i], SCN[0], SCN[1], SW2, SH2, o); o[2] = SCN[2]; setC(o, BGOLD, 0.38, 0.85); return; }
  if (i < 7200) {
    const k = Math.floor(S2[i] * 6), L = 6 * 0.95, cy = SCN[1] - SH2 / 2 - 0.5 + ((k * 0.95 + scrollY(t)) % L);
    if (S3[i] < 0.45) rectPt(S1[i], 0, 0, 2.1, 0.78, o);
    else if (S3[i] < 0.7) { o[0] = -0.68 + (S1[i] - 0.5) * 0.56; o[1] = (S4[i] - 0.5) * 0.56; }
    else { const ln = Math.floor(S4[i] * 3); o[0] = -0.25 + S1[i] * (ln === 2 ? 0.6 : 1.1); o[1] = 0.2 - ln * 0.2; }
    o[0] += SCN[0]; o[1] += cy; o[2] = SCN[2] + 0.02;
    const inside = Math.abs(o[1] - SCN[1]) < SH2 / 2 - 0.08 ? 1 : 0;
    setC(o, S3[i] < 0.45 ? BGOLD : IVORY, 0.2 * inside, 0.75); mixC(o, WARN, 0.5 * warnA(t)); return;
  }
  if (i < 10700) {
    const ap = sstep(bar(45), bar(45) + 0.6, t), u = frac(S1[i] + t * 0.3), st = i % 48, th = hsh(st, 1) * TAU, rr = 3.8 + 2.2 * hsh(st, 2);
    const sx = SCN[0] + Math.cos(th) * rr * 1.3, sy = SCN[1] + Math.sin(th) * rr * 0.8, sz = SCN[2] + 1.5 * hsh(st, 3);
    along(o, sx, sy, sz, SCN[0] + (hsh(st, 4) - 0.5) * SW2 * 0.7, SCN[1] + (hsh(st, 5) - 0.5) * SH2 * 0.7, SCN[2], E.in2(u), 0.3); jit(o, i, 0.03);
    setC(o, BGOLD, 0.36 * ap * Math.sin(Math.PI * u), 0.8); return;
  }
  if (i < 12700) {
    const ap = sstep(bar(46), bar(46) + 0.5, t), spd = 0.45 + 1.1 * sstep(bar(47), bar(47) + 0.5, t), grp = i % 100, u = frac(grp / 100 + hsh(grp, 3) + t * spd * 0.5);
    rectPt(S1[i], 0, 0, 0.2, 0.13, o); const lx = o[0], ly = o[1];
    along(o, SCN[0] + (hsh(grp, 1) - 0.5) * 1.6, SCN[1] + (hsh(grp, 2) - 0.5) * 3, SCN[2] + 0.05, YEYE[0], YEYE[1], YEYE[2], u, 0.3);
    o[0] += lx * (1 - u); o[1] += ly * (1 - u);
    setC(o, IVORY, 0.3 * ap * Math.sin(Math.PI * Math.min(1, u * 1.2)), 0.7); mixC(o, WARN, 0.6 * warnA(t)); return;
  }
  if (i < 17700) { figFace(i, t, o, YS, YOU[0], YOU[1], YOU[2], YANG); setBase(o, i, 0.28, 1); mixC(o, WARN, 0.25 * warnA(t)); return; }
  if (i < 18200) { along(o, YEYE[0], YEYE[1], YEYE[2], SCN[0], SCN[1], SCN[2], S1[i]); jit(o, i, 0.01); setC(o, WHITE, 0.16, 0.7); return; }
  if (i < 19500) {
    const ring = i % 3, tight = sstep(bar(48), bar(50), t), ap = sstep(bar(48), bar(48) + 0.5, t), r = lerp(1.1, 0.45, tight) * (ring === 1 ? 0.85 : 1);
    const a = S1[i] * TAU + t * (2.2 + ring) * (ring % 2 ? -1 : 1), y = FL + [3.3, 2.2, 1.1][ring] * YS;
    o[0] = YOU[0] + Math.cos(a) * r; o[1] = y + 0.12 * Math.sin(a * 2 + t); o[2] = YOU[2] + Math.sin(a) * r * 0.6;
    setC(o, BGOLD, 0.3 * ap, 0.75); mixC(o, WARN, warnA(t)); return;
  }
  const j = (i - 19500) % 4, hn = hookOn(t, j), [hx, hy, hz] = HK[j], sc = 1 + 0.5 * (1 - E.out(clamp((t - bar(50, j)) / 0.25)));
  const u = S1[i]; let x, y;
  if (u < 0.55) { x = 0; y = 0.35 - (u / 0.55) * 0.55; } else { const a = Math.PI + ((u - 0.55) / 0.45) * Math.PI; x = 0.14 + Math.cos(a) * 0.14; y = -0.2 + Math.sin(a) * 0.14; }
  o[0] = hx + x * sc * (j % 2 ? 1 : -1); o[1] = hy + y * sc; o[2] = hz; jit(o, i, 0.008);
  setC(o, WARN, 0.6 * hn, 0.9);
}
// 门可以开，钥匙别交
const KX = 0, KZ = 0.4, KSC = 0.58, KCH = [KX, FL + CHESTY * KSC, KZ + 0.14];
const TPL = [-4.3, FL, -1.6], TPLG = [-4.3, FL + 0.75, -1.75], SCR = [4.3, -0.1, -1.6];
const giveP = (t) => E.inOut(clamp((t - bar(56) - 0.3) / 1.5));
const backP = (t) => E.inOut(clamp((t - bar(57)) / 1.1));
const keyAway = (t) => giveP(t) * (1 - backP(t));
const redLv = (t) => sstep(bar(53), bar(53) + 0.6, t) * (1 - sstep(bar(58), bar(58) + 0.8, t));
const redGone = (t) => sstep(bar(58), bar(58) + 1.2, t);
const OUTT = [[TPLG[0], TPLG[1], TPLG[2], bar(59)], [SCR[0], SCR[1], SCR[2], bar(59) + 0.35], [0.9, 3.3, -1.6, bar(59) + 0.7],
  [-2.6, 3.0, -2.6, bar(64, 0)], [2.9, 2.7, -2.5, bar(64, 1)], [-5.0, 2.2, -3.2, bar(64, 2)], [5.2, 1.9, -3.2, bar(64, 3)]];
const feed = (t) => sstep(bar(61), bar(63), t);
function keyPos(t, o) { const a = keyAway(t); along(o, KCH[0], KCH[1], KCH[2], SCR[0] - 0.7, SCR[1], SCR[2] + 0.2, a, 0.6); }
function F_key(i, t, o) {
  const ka = keyAway(t), rl = redLv(t);
  if (i < 6000) { figAt(i, t, o, KSC, KX, FL, KZ); setBase(o, i, 0.28 * (1 - 0.6 * ka) + 0.04 * feed(t), 1); mixC(o, GREY, 0.7 * ka); mixC(o, WHITE, 0.45 * fillPulse(t, 64)); return; }
  if (i < 6700) {
    const m = i - 6000; let x, y;
    if (m < 300) { const a = S1[i] * TAU; x = Math.cos(a) * 0.12; y = 0.16 + Math.sin(a) * 0.12; }
    else if (m < 520) { x = 0; y = 0.04 - S1[i] * 0.38; }
    else { const tooth = m < 610 ? 0 : 1; x = S1[i] * 0.1; y = -0.24 - tooth * 0.1 + S2[i] * 0.04; }
    keyPos(t, _a); o[0] = _a[0] + x + G1[i] * 0.006; o[1] = _a[1] + y + G2[i] * 0.006; o[2] = _a[2];
    setC(o, S1[i] < 0.5 ? WHITE : BGOLD, 0.55 + 0.25 * beatEnv(t) * (1 - ka), 0.8); return;
  }
  if (i < 9100) {   // 庙
    const m = i - 6700; let x, y;
    if (m < 300) { x = (S1[i] - 0.5) * 2.4; y = 0.02; }
    else if (m < 900) { x = [-0.85, -0.3, 0.3, 0.85][m % 4]; y = S1[i] * 1.55; }
    else if (m < 1600) { const u = S1[i] * 2 - 1; x = u * 1.45; y = 1.62 + 0.42 * (1 - u * u) + 0.22 * Math.pow(Math.abs(u), 6); }
    else if (m < 1900) { const u = S1[i] * 2 - 1; x = u * 0.95; y = 1.62 + 0.42 * (1 - u * u) + 0.32; }
    else { figAt(i, t, o, 0.16, 0, 0.05, -0.15, (i * 5) % N); x = o[0]; y = o[1]; }
    o[0] = TPL[0] + x; o[1] = TPL[1] + y; o[2] = TPL[2] - (m >= 1900 ? 0.15 : 0);
    setC(o, m >= 1900 ? WHITE : BGOLD, m >= 1900 ? 0.24 + 0.2 * feed(t) : 0.26, 0.8); return;
  }
  if (i < 10700) {  // 屏幕
    const m = i - 9100;
    if (m < 700) rectPt(S1[i], SCR[0], SCR[1], 1.25, 2.25, o);
    else { const row = Math.floor(S2[i] * 7); o[0] = SCR[0] - 0.45 + S1[i] * (row % 3 === 2 ? 0.5 : 0.9); o[1] = SCR[1] + 0.85 - row * 0.28; }
    o[2] = SCR[2]; setC(o, m < 700 ? BGOLD : IVORY, (m < 700 ? 0.3 : 0.14) + 0.2 * feed(t), 0.8); return;
  }
  if (i < 12700) {   // 敬：金线停在身外
    const src = i % 2 ? SCR : TPLG, u = frac(S1[i] + t * 0.3), dx = KCH[0] - src[0], dy = KCH[1] - src[1], dz = KCH[2] - src[2], l = Math.hypot(dx, dy, dz), stop = 1 - 0.9 / l;
    along(o, src[0], src[1], src[2], KCH[0], KCH[1], KCH[2], u * stop, 0.4); jit(o, i, 0.02);
    setC(o, BGOLD, 0.24 * Math.sin(Math.PI * u) * sstep(bar(51), bar(51) + 0.8, t) * (1 - 0.6 * rl) * (1 - sstep(bar(59), bar(60), t)), 0.7); return;
  }
  if (i < 15300) {   // 抓人的话：红线，带钩，直奔钥匙
    const src = i % 2 ? SCR : TPLG, u = frac(S1[i] + t * 0.42), gone = redGone(t);
    keyPos(t, _b);
    along(o, src[0], src[1], src[2], _b[0], _b[1], _b[2], u, 0.7 + 0.2 * Math.sin(t * 3));
    if (u > 0.86) { const a = ((u - 0.86) / 0.14) * Math.PI * 1.3; o[0] += (i % 2 ? -1 : 1) * 0.12 * Math.sin(a); o[1] += 0.12 * (1 - Math.cos(a)); }
    o[0] += G1[i] * (0.02 + 1.2 * gone); o[1] += G2[i] * (0.02 + 1.2 * gone) - 0.8 * gone; o[2] += G3[i] * (0.02 + 1.2 * gone);
    setC(o, WARN, 0.36 * rl * (0.6 + 0.4 * Math.sin(Math.PI * u)), 0.75); return;
  }
  if (i < 17680) {   // 念头投给谁，是你选的
    const j = ((i - 15300) / 340) | 0, T = OUTT[j], g = sstep(T[3], T[3] + 0.5, t), u = frac(S1[i] + t * 0.35) * E.out(clamp((t - T[3]) / 0.6));
    along(o, KCH[0], KCH[1], KCH[2], T[0], T[1], T[2], u, 0.35); jit(o, i, 0.015);
    setC(o, BGOLD, 0.32 * g * (0.4 + 0.6 * Math.sin(Math.PI * u)), 0.75); return;
  }
  if (i < 19290) {   // 每一缕念头，都在养着一个结
    const j = ((i - 17680) / 230) | 0, T = OUTT[j], g = sstep(T[3] + 0.4, T[3] + 1.0, t), grow = j < 2 ? 0.3 : 0.3 + 0.7 * (j === 2 ? feed(t) : g);
    const r = (0.08 + 0.22 * grow) * (1 + 0.15 * beatEnv(t));
    o[0] = T[0] + G1[i] * r; o[1] = T[1] + G2[i] * r; o[2] = T[2] + G3[i] * r;
    setC(o, S1[i] < 0.4 ? WHITE : BGOLD, (0.12 + 0.3 * grow) * g, 0.9); return;
  }
  const j = (i - 19290) % 4, age = t - bar(64, j);
  if (age < 0 || age > 2.2) { hide(o, KCH[0], KCH[1], KCH[2]); return; }
  const a = S1[i] * TAU, r = 0.3 + 2.4 * age; o[0] = KCH[0] + Math.cos(a) * r; o[1] = KCH[1] + Math.sin(a) * r; o[2] = KCH[2] - 0.1;
  setC(o, BGOLD, 0.35 * Math.exp(-age * 1.5), 0.8);
}

const FORMS = [
  { t: 0, f: F_seed, md: 0 },
  { t: 0.75, f: F_hook, md: 1.0, st: 0.3, ease: E.out },
  { t: bar(3), f: F_titleRing, md: 1.1, st: 0.45, ease: E.inOut },
  { t: bar(4), f: F_grass, md: 1.3, st: 0.45, ease: E.inOut },
  { t: bar(7), f: burstAt(bar(7)), md: 1.1, st: 0.12, ease: E.expo },
  { t: bar(8), f: F_gather, md: 1.4, st: 0.5, ease: E.inOut },
  { t: bar(11), f: F_guan, md: 0.9, st: 0.3, ease: E.inOut },
  { t: bar(15), f: F_net, md: 1.5, st: 0.5, ease: E.inOut },
  { t: bar(23), f: F_door, md: 1.3, st: 0.45, ease: E.inOut },
  { t: bar(27), f: F_doors4, md: 1.1, st: 0.35, ease: E.inOut },
  { t: bar(29), f: F_tiers, md: 1.2, st: 0.4, ease: E.inOut },
  { t: bar(33), f: F_dj2, md: 1.0, st: 0.35, ease: E.inOut },
  { t: bar(35), f: F_tongtian, md: 1.3, st: 0.45, ease: E.inOut },
  { t: bar(40), f: F_screens, md: 1.3, st: 0.45, ease: E.inOut },
  { t: bar(43), f: burstAt(bar(43)), md: 0.9, st: 0.15, ease: E.expo },
  { t: bar(44), f: F_algo, md: 1.4, st: 0.5, ease: E.inOut },
  { t: bar(51), f: F_key, md: 1.4, st: 0.5, ease: E.inOut },
  { t: bar(65), f: F_net, md: 1.4, st: 0.5, ease: E.inOut },
  { t: bar(72), f: F_seed, md: 1.5, st: 0.55, ease: E.inOut },
];

// ---------------------------------------------------------------- camera
const KFP = new Float32Array(3); nodeAt(KF, NR, bar(71), KFP);
// [t, pos, look, fov, ease-to-next]
const CAM = [
  [0.0, [0, 0, 7.2], [0, 0, 0], 38, 'sine'],
  [0.85, [-2.0, 0.3, 5.6], [-2.4, -0.2, 0], 40, 'sine'],
  [bar(0) - 0.08, [-1.8, 0.25, 5.2], [-2.3, -0.2, 0], 40, 'expo'],
  [bar(0) + 0.9, [2.0, 0.2, 5.0], [2.4, -0.15, 0], 40, 'sine'],
  [bar(1) - 0.1, [2.1, 0.25, 4.7], [2.4, -0.1, 0], 40, 'inOut'],
  [bar(1) + 0.9, [0, 0.4, 9.4], [0, -0.1, 0], 42, 'sine'],
  [bar(3) - 0.35, [0.3, 0.5, 8.8], [0, 0, 0], 42, 'expo'],
  [bar(3) + 0.7, [0, 0.1, 10.8], [0, 0, 0], 38, 'sine'],
  [bar(4) - 0.05, [0, 0.3, 9.6], [0, -0.5, 0], 38, 'inOut'],
  [bar(4) + 1.2, [-0.4, 0.2, 8.0], [0.2, 1.8, -3], 42, 'sine'],
  [bar(5) - 0.1, [-0.2, 0.3, 8.2], [0.3, 1.2, -3], 42, 'inOut'],
  [bar(5) + 0.8, [1.0, -0.5, 4.6], [2.4, -1.3, -1.2], 42, 'sine'],
  [bar(6) - 0.1, [1.2, -0.5, 4.3], [2.5, -1.3, -1.2], 42, 'inOut'],
  [bar(6) + 0.8, [-3.4, -0.7, 5.6], [-0.4, 1.6, -2.5], 44, 'sine'],
  [bar(7) - 0.1, [-2.6, 0.2, 4.4], [0.2, 3.0, -4], 44, 'expo'],
  [bar(7) + 1.0, [0, 0.6, 13.5], [0, 0.6, 0], 48, 'sine'],
  [bar(8) + 0.6, [0, 3.6, 11.5], [0, 0.4, 0], 42, 'sine'],
  [bar(9) + 0.3, [2.4, 4.4, 12.4], [0, 0.2, 0], 42, 'inOut'],
  [bar(10) + 0.3, [0.8, 2.0, 5.6], [0, 1.35, 0], 42, 'sine'],
  [bar(11) - 0.1, [0.4, 1.8, 5.0], [0, 1.4, 0], 42, 'inOut'],
  [bar(11) + 0.8, [0.6, 0.2, 6.6], [0.2, -0.5, 0], 42, 'sine'],
  [bar(12), [0.4, 0.3, 6.2], [0.2, -0.5, 0], 42, 'inOut'],
  [bar(12) + 1.2, [-1.5, 1.6, 9.8], [0, -0.6, 0], 42, 'sine'],
  [bar(14) - 0.1, [1.2, 1.0, 10.2], [0.2, -0.2, 0], 42, 'inOut'],
  [bar(14) + 0.3, [0.6, 1.1, 10.4], [0.4, 0.5, 0], 42, 'sine'],
  [bar(15) - 0.1, [0.2, 1.8, 10.6], [0.4, 1.0, 0], 42, 'inOut'],
  [bar(15) + 1.4, [0, 2.4, 12.6], [0, 0.2, 0], 42, 'sine'],
  [bar(17), [-1.0, 1.0, 10.6], [0, -1.7, 0], 42, 'sine'],
  [bar(18), [1.4, 1.6, 9.4], [0.6, -0.4, 0.8], 42, 'inOut'],
  [bar(19), [1.6, 0.9, 6.4], [0.9, -0.3, 1.8], 42, 'sine'],
  [bar(20), [-0.2, 0.6, 5.6], [0.9, -0.3, 1.8], 42, 'inOut'],
  [bar(21), [1.8, 0.0, 5.8], [0.8, -0.6, 1.6], 42, 'sine'],
  [bar(22) - 0.1, [1.2, 0.2, 6.6], [0.8, -0.5, 1.4], 42, 'inOut'],
  [bar(22) + 0.9, [0, 3.0, 11.6], [0, 1.3, 0], 42, 'sine'],
  [bar(23) - 0.05, [0, 2.6, 11.2], [0, 1.1, 0], 42, 'inOut'],
  [bar(23) + 0.9, [0.2, 0.4, 8.8], [0, -0.3, 0], 42, 'sine'],
  [bar(25) - 0.1, [0.6, 0.3, 8.0], [0.2, -0.6, 0], 42, 'inOut'],
  [bar(25) + 0.8, [2.2, 0.3, 6.6], [0.6, -0.7, 0], 42, 'sine'],
  [bar(26) + 0.6, [-0.6, 0.6, 7.2], [-0.2, -0.6, 0], 42, 'sine'],
  [bar(27) - 0.05, [-0.4, 0.7, 7.6], [-0.2, -0.5, 0], 42, 'inOut'],
  [bar(27) + 1.0, [0, 1.3, 11.4], [0, -0.3, -0.5], 44, 'sine'],
  [bar(29) - 0.05, [0, 1.2, 11.0], [0, -0.3, -0.5], 44, 'inOut'],
  [bar(29) + 1.0, [0.6, 1.0, 11.8], [0.2, 0.3, 0], 42, 'sine'],
  [bar(33) - 0.05, [-0.4, 0.4, 11.0], [0.2, 0.2, 0], 42, 'inOut'],
  [bar(33) + 0.9, [1.3, 0.3, 9.8], [0.9, -0.1, 0], 42, 'sine'],
  [bar(35) - 0.05, [1.0, 0.4, 9.6], [0.9, 0.0, 0], 42, 'inOut'],
  [bar(35) + 1.0, [0, 0.9, 11.8], [0, 0.9, 0], 42, 'sine'],
  [bar(37) - 0.05, [0.6, 0.9, 11.2], [0, 0.9, 0], 42, 'inOut'],
  [bar(38), [0, 1.6, 12.8], [0, 1.4, 0], 42, 'sine'],
  [bar(39), [0, 0.4, 9.4], [0, -0.6, 0], 42, 'sine'],
  [bar(40) - 0.05, [0, 0.2, 8.8], [0, -0.8, 0], 42, 'inOut'],
  [bar(40) + 1.0, [0, 1.0, 9.0], [0, 0.0, -1.5], 42, 'sine'],
  [bar(41) + 0.5, [-1.2, 1.6, 9.4], [0, 1.2, -2.0], 42, 'sine'],
  [bar(42), [0.3, 0.1, 5.4], [0, -0.7, 0.8], 42, 'in'],
  [bar(43) - 0.06, [0, -0.74, 2.05], [0, -0.85, 1.2], 42, 'expo'],
  [bar(43) + 1.0, [0, 0.8, 12.0], [0, 0.6, 0], 46, 'sine'],
  [bar(44) + 0.8, [0, 0.9, 10.8], [0, 0.6, -1.0], 42, 'sine'],
  [bar(46), [4.4, 1.0, 5.6], [0.6, 0.4, -1.8], 42, 'inOut'],
  [bar(48) - 0.1, [4.0, 0.6, 5.2], [1.0, 0.0, -1.0], 42, 'inOut'],
  [bar(48) + 0.8, [3.9, 0.2, 4.9], [2.5, -0.3, 1.0], 42, 'sine'],
  [bar(50) - 0.1, [-0.6, 1.0, 9.4], [0.4, 0.7, -0.8], 42, 'inOut'],
  [bar(51) - 0.05, [-0.7, 0.9, 9.8], [0.3, 0.7, -0.8], 42, 'inOut'],
  [bar(51) + 1.0, [0, 1.5, 10.6], [0, 1.0, 0], 42, 'sine'],
  [bar(53), [0.4, 1.0, 9.6], [0, 0.3, 0], 42, 'sine'],
  [bar(54), [-1.4, 0.5, 6.8], [0, 0.0, 0], 42, 'inOut'],
  [bar(56), [1.2, 0.5, 7.0], [0.4, 0.0, 0], 42, 'sine'],
  [bar(56) + 1.6, [3.0, 0.6, 7.6], [2.4, -0.1, -0.6], 42, 'inOut'],
  [bar(57) + 1.0, [0.2, 0.4, 6.0], [0, 0.0, 0.3], 42, 'sine'],
  [bar(58) + 0.6, [-0.6, 0.6, 7.0], [0, 0.1, 0], 42, 'inOut'],
  [bar(59) + 0.8, [0, 1.4, 10.8], [0, 0.7, -0.5], 42, 'sine'],
  [bar(61), [-1.2, 1.2, 10.2], [0, 0.8, -0.8], 42, 'sine'],
  [bar(63) - 0.05, [0.8, 1.5, 10.6], [0, 0.9, -0.5], 42, 'inOut'],
  [bar(63) + 0.9, [0, 1.6, 11.2], [0, 1.0, -0.5], 42, 'sine'],
  [bar(64) + 0.2, [0, 1.3, 11.8], [0, 0.9, -0.8], 42, 'sine'],
  [bar(65) - 0.1, [0, 1.3, 11.8], [0, 0.9, -0.8], 42, 'inOut'],
  [bar(65) + 1.2, [0, 2.6, 12.4], [0, 0.4, 0], 42, 'sine'],
  [bar(66), [0, 2.2, 11.6], [0, 1.2, 0], 42, 'sine'],
  [bar(70) - 0.1, [0.6, 2.0, 11.2], [0, 1.2, 0], 42, 'inOut'],
  [bar(70) + 1.2, [KFP[0] + 2.1, KFP[1] + 1.0, KFP[2] + 3.8], [KFP[0] + 1.95, KFP[1] + 0.3, KFP[2]], 42, 'sine'],
  [bar(72) - 0.1, [KFP[0] + 1.9, KFP[1] + 0.9, KFP[2] + 3.4], [KFP[0] + 1.75, KFP[1] + 0.3, KFP[2]], 42, 'inOut'],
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
  // 以地球为底座的那张网
  let w = win(bar(15) + 0.4, bar(23) + 0.3, 1.2, 0.6) + win(bar(65) + 0.3, bar(72) + 0.8, 1.2, 0.9);
  if (w > 0.001) {
    const km = kMain(t), ko = kOth(t), kn = kNew(t);
    for (const [a, b] of NEDGE) {
      nodeAt(a, NR, t, _a); nodeAt(b, NR, t, _b);
      const fa = KFLAG[a], fb = KFLAG[b];
      const lv = Math.max(fa === 1 || fb === 1 ? km : 0, fa === 2 || fb === 2 ? 0.7 * ko : 0, fa === 3 || fb === 3 ? kn : 0);
      const fr = 0.3 + 0.7 * clamp(((_a[2] + _b[2]) / 2 - GLC[2]) / NR * 0.5 + 0.5);
      seg(_a[0], _a[1], _a[2], _b[0], _b[1], _b[2], BGOLD, (0.12 * globeBoost(t) + 0.3 * lv) * fr * w);
    }
  }
  // 自己的那道边：门可以开，钥匙在里面
  w = win(bar(51) + 0.5, bar(59) + 0.6, 0.8, 0.9);
  if (w > 0) {
    let px = 0, py = 0;
    for (let k = 0; k <= 80; k++) { const a = (k / 80) * TAU, x = KX + Math.cos(a) * 1.0, y = FL + 1.3 + Math.sin(a) * 1.65; if (k) seg(px, py, KZ, x, y, KZ, BGOLD, 0.13 * w); px = x; py = y; }
  }
  // 钩子勾向你
  w = win(bar(50) - 0.05, bar(51) + 0.6, 0.1, 0.5);
  if (w > 0) for (let j = 0; j < 4; j++) { const hn = hookOn(t, j); if (hn > 0) seg(HK[j][0], HK[j][1] - 0.2, HK[j][2], YCH[0], YCH[1], YCH[2], WARN, 0.3 * hn * w, WARN, 0.12 * hn * w); }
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
    const mn = document.createElement('div'); mn.className = 'main'; el.appendChild(mn); it.spans = spanify(mn, '神');
    const en = document.createElement('div'); en.className = 'en'; en.textContent = 'What is a God'; el.appendChild(en); it.en = en;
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
const _v = new THREE.Vector3();
function project(x, y, z) { _v.set(x, y, z).project(camera); return [(_v.x + 1) * 960, (1 - _v.y) * 540, _v.z]; }
function anchor(name, t) {
  if (name === 'yumin') return project(YMX, YMF + 5.6 * YMS, 0);
  if (name === 'dijiang') return project(DJX, DJY + 1.6, 0);
  if (name === 'dj2') return project(DJ2[0], DJ2[1] - 1.3, 0);
  if (name.startsWith('rank')) { const j = +name.slice(4); return project(1.1, FL + LV[j], 0); }
  if (name.startsWith('door')) { const j = +name.slice(4); return project(D4[j][0], FL + D4H + 0.3, D4[j][1]); }
  if (name.startsWith('tier')) { const j = +name.slice(4); return project(TIERS[j][2] / 2 + 0.55, TIERS[j][0], 0); }
  if (name.startsWith('hook')) { const j = +name.slice(4); return project(HK[j][0] + (j % 2 ? 0.3 : -0.3), HK[j][1], HK[j][2]); }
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
    const ALL = '神What is a God' + TEXT.map((it) => [it.top, it.main, it.text, ...(it.lines || []).map((l) => l.text)].filter(Boolean).join('')).join('') + '0123456789.%';
    await Promise.all([
      document.fonts.load('300 100px "Noto Serif SC"', ALL), document.fonts.load('500 46px "Noto Serif SC"', ALL),
      document.fonts.load('400 100px EBG', '0123456789.%'), document.fonts.load('italic 400 40px EBG', 'What is a God'),
    ]);
    await document.fonts.ready;
  } catch (e) { console.warn('font load', e); }
  renderAt(0);
  window.__ready = true;
  // live preview when opened in a browser without the renderer driving it
  if (!navigator.webdriver) { const t0 = performance.now(); const loop = () => { renderAt(((performance.now() - t0) / 1000) % DUR); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
})();
