// 《AI》 — 确定性的粒子片。window.renderAt(t) 画出第 t 秒那一帧。引擎沿用《生命》（两万个金色粒子连续变形 + 文字层）。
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
const rnd = mulberry32(20261220);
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
const SOFTFLASH = [bar(0), bar(1), bar(3), bar(9), bar(10), bar(12), bar(13), bar(15), bar(17), bar(19), bar(20), bar(21), bar(22), bar(23), bar(25), bar(29), bar(30), bar(31), bar(33), bar(35), bar(38), bar(39), bar(41), bar(51), bar(53), bar(55), bar(56), bar(59), bar(61), bar(62), bar(63), bar(65), bar(66), bar(70), bar(73)];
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


// ---------------------------------------------------------------- 《AI》公用的小部件
const SIL = [0.80, 0.88, 0.95];                          // 只给「它」用的一点冷白
const PN0 = 4800, PN1 = 9300;                            // 0..4800 是「它」，4800..9300 是那个人

// 「它」：一团亮核，外面绕着一段一段的字，两道细环
function coreAt(i, t, o, cx, cy, cz, R, a = 1, wd = 0, warm = 0) {
  const pul = 1 + 0.05 * beatEnv(t);
  if (i < 900) {
    const r = 0.2 * R * pul; o[0] = cx + G1[i] * r; o[1] = cy + G2[i] * r; o[2] = cz + G3[i] * r;
    setC(o, i % 3 ? SIL : WHITE, (0.42 + 0.3 * beatEnv(t)) * a * (1 - 0.3 * wd), 1.05); if (warm) mixC(o, AMBER, warm); return;
  }
  if (i < 3600) {
    const w = ((i - 900) / 15) | 0, u = ((i - 900) % 15) / 14;
    const r = R * (0.6 + 0.42 * hsh(w, 3)) * pul;
    const ang = hsh(w, 1) * TAU + t * (0.3 + 0.45 * hsh(w, 4)) + u * (0.2 + 0.25 * hsh(w, 5)) * R / r;
    o[0] = Math.cos(ang) * r; o[1] = G2[i] * 0.004 * R; o[2] = Math.sin(ang) * r;
    rotX(o, (hsh(w, 2) - 0.5) * 2.6); rotY(o, hsh(w, 6) * TAU);
    o[0] += cx; o[1] += cy; o[2] += cz;
    setC(o, hsh(w, 7) < 0.3 ? SIL : BGOLD, (0.2 + 0.12 * hsh(w, 8) + 0.22 * wd) * a, 0.8); if (warm) mixC(o, AMBER, warm * 0.6); return;
  }
  const ring = i & 1, th = S1[i] * TAU + t * (ring ? 0.25 : -0.18), r = R * (1.3 + 0.14 * ring) * pul;
  o[0] = Math.cos(th) * r; o[1] = G1[i] * 0.008 * R; o[2] = Math.sin(th) * r; rotX(o, ring ? 1.2 : -1.25); rotZ(o, ring ? 0.4 : -0.3);
  o[0] += cx; o[1] += cy; o[2] += cz; setC(o, BGOLD, 0.11 * a, 0.7);
}
function starAt(i, t, o, a = 1) {
  o[0] = -15 + 30 * S1[i]; o[1] = -3 + 11 * S2[i]; o[2] = -9 - 7 * S3[i];
  setC(o, S4[i] < 0.2 ? WHITE : BGOLD, a * (0.03 + 0.14 * Math.pow(0.5 + 0.5 * Math.sin(t * (1 + 2 * S4[i]) + S1[i] * 40), 3)), 0.7);
}
// 一页字：粒子只落在「词」上，词和词之间留空
function pagePt(i, o, cx, cy, cz, w, h, nl, seed, yaw = 0, pitch = 0) {
  const l = (S2[i] * nl) | 0, lf = (l === nl - 1 || hsh(seed, l) < 0.15) ? 0.55 : 1;
  const nw = 5, wi = (S3[i] * nw) | 0, u = ((wi + S4[i] * (0.62 + 0.3 * hsh(seed + l, wi))) / nw) * lf;
  o[0] = -w / 2 + u * w; o[1] = h / 2 - (l + 0.5) * (h / nl) + G2[i] * 0.004; o[2] = 0;
  if (pitch) rotX(o, pitch); if (yaw) rotY(o, yaw); o[0] += cx; o[1] += cy; o[2] += cz;
}
// 一个「字」：左右或上下两个部件拼起来（口、亻、氵、木、日……），看着像汉字
const GCOMP = {
  kou: [[-1, 1, 1, 1], [1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1]],
  ren: [[0.3, 1, -0.9, -0.1], [-0.1, 0.35, -0.1, -1]],
  shui: [[-0.6, 0.85, -0.2, 0.6], [-0.7, 0.2, -0.3, 0.0], [-0.8, -1, 0.1, -0.35]],
  mu: [[-1, 0.4, 1, 0.4], [0, 1, 0, -1], [0, 0.3, -0.9, -0.7], [0, 0.3, 0.9, -0.7]],
  san: [[-1, 0.85, 1, 0.85], [-0.8, 0, 0.8, 0], [-1, -0.85, 1, -0.85], [0, 0.85, 0, -0.85]],
  ri: [[-0.8, 1, 0.8, 1], [0.8, 1, 0.8, -1], [0.8, -1, -0.8, -1], [-0.8, -1, -0.8, 1], [-0.8, 0, 0.8, 0]],
  you: [[-0.9, 0.8, 0.8, 0.8], [0.8, 0.8, -0.6, -1], [-0.5, 0.2, 0.9, -1]],
  shi: [[-1, 0.5, 1, 0.5], [0, 1, 0, -0.85], [0, -0.85, -0.3, -0.6], [-0.6, 0, -0.9, -0.5], [0.6, 0, 0.9, -0.5]],
  yan: [[-0.2, 1, 0.2, 0.8], [-1, 0.45, 1, 0.45], [-0.6, 0, 0.6, 0], [-0.6, -0.4, 0.6, -0.4], [-0.6, -0.75, -0.6, -1], [-0.6, -0.75, 0.6, -0.75], [0.6, -0.75, 0.6, -1]],
  tu: [[-0.7, 0.3, 0.7, 0.3], [0, 1, 0, -0.9], [-1, -0.9, 1, -0.9]],
  kuo: [[-1, 1, -1, -1], [-1, 1, 1, 1], [1, 1, 1, -1], [-0.4, 0.3, 0.4, 0.3], [0, 0.6, 0, -0.5], [-0.4, -0.5, 0.4, -0.5]],
};
const GL_L = ['ren', 'shui', 'kou', 'mu', 'tu', 'yan'], GL_R = ['san', 'ri', 'you', 'mu', 'kou', 'shi', 'tu', 'kuo'], GL_T = ['tu', 'ri', 'kou', 'san', 'shi'], GL_B = ['mu', 'kou', 'you', 'san', 'ri', 'shi'], GL_S = ['mu', 'ri', 'shi', 'yan', 'you', 'kuo'];
const GLY = new Map();
function glyphStrokes(g) {
  let L = GLY.get(g); if (L) return L; L = [];
  const add = (c, x0, y0, x1, y1) => { for (const s of GCOMP[c]) L.push([lerp(x0, x1, (s[0] + 1) / 2), lerp(y0, y1, (s[1] + 1) / 2), lerp(x0, x1, (s[2] + 1) / 2), lerp(y0, y1, (s[3] + 1) / 2)]); };
  const pick = (arr, k) => arr[(hsh(g, k) * arr.length) | 0], st = hsh(g, 1);
  if (st < 0.55) { add(pick(GL_L, 2), -0.42, -0.42, -0.1, 0.42); add(pick(GL_R, 3), -0.02, -0.42, 0.42, 0.42); }
  else if (st < 0.88) { add(pick(GL_T, 4), -0.36, 0.06, 0.36, 0.42); add(pick(GL_B, 5), -0.4, -0.42, 0.4, -0.02); }
  else add(pick(GL_S, 6), -0.4, -0.42, 0.4, 0.42);
  GLY.set(g, L); return L;
}
function glyphPt(g, i, o, cx, cy, cz, sc) {
  const L = glyphStrokes(g), s = L[(S2[i] * L.length) | 0], u = S3[i];
  o[0] = cx + (lerp(s[0], s[2], u) + G1[i] * 0.01) * sc; o[1] = cy + (lerp(s[1], s[3], u) + G2[i] * 0.01) * sc; o[2] = cz + G3[i] * 0.01;
}
// 两边来回说话：一拍一句，单数拍人说，双数拍它答
function msgAt(i, t, o, t0, A, B, amp = 1, bulge = 0.5) {
  const n0 = Math.floor((t - t0) / PER), n = n0 - (i % 3);
  if (n < 0) { hide(o, A[0], A[1], A[2]); return; }
  const ph = (t - (t0 + n * PER)) / (PER * 1.25), u = ph - S1[i] * 0.22, back = n % 2 === 1;
  const P0 = back ? B : A, P1 = back ? A : B, uu = clamp(u);
  along(o, P0[0], P0[1], P0[2], P1[0], P1[1], P1[2], E.sine(uu), back ? -0.6 * bulge : bulge); jit(o, i, 0.03);
  const a = (u < 0 || u > 1) ? 0 : Math.pow(Math.sin(Math.PI * uu), 0.5);
  setC(o, back ? SIL : BGOLD, 0.42 * a * amp, 0.85);
}
// 算盘：11 档，上 2 珠下 5 珠；t0 给了就每拍拨一次
function abVal(r, n) { return n < 0 ? 0 : (hsh(r * 17 + n * 3.1, 9) * 10) | 0; }
function abacusAt(i, j, nAll, t, o, cx, cy, cz, sc, t0, a = 1) {
  const W = 2.8, H = 1.4, BM = 0.55, NR = 11, f = j / nAll, gap = (2 * W) / (NR + 1);
  if (f < 0.18) {
    const u = j / (nAll * 0.18);
    if (u < 0.8) rectPt(u / 0.8, 0, 0, W * 2, H * 2, o); else { o[0] = -W + ((u - 0.8) / 0.2) * 2 * W; o[1] = BM; }
    o[2] = 0; jit(o, i, 0.012); setC(o, BGOLD, 0.32 * a, 0.85);
  } else if (f < 0.26) {
    const u = (j - nAll * 0.18) / (nAll * 0.08), r = Math.min(NR - 1, (u * NR) | 0), v = frac(u * NR);
    o[0] = (r - (NR - 1) / 2) * gap; o[1] = -H + v * 2 * H; o[2] = 0; setC(o, GOLD, 0.17 * a, 0.7);
  } else {
    const u = (j - nAll * 0.26) / (nAll * 0.74), b = Math.min(NR * 7 - 1, (u * NR * 7) | 0), r = (b / 7) | 0, k = b % 7;
    const n = t0 == null ? -1 : Math.floor((t - t0) / PER), q = t0 == null ? 1 : clamp((t - (t0 + n * PER)) / 0.16);
    const py = (v) => { const up = v >= 5 ? 1 : 0, lo = v % 5; if (k < 2) return (k === 1 && up) ? BM + 0.16 : H - 0.16 - k * 0.26; const m = k - 2; return m < lo ? BM - 0.16 - m * 0.26 : -H + 0.16 + (4 - m) * 0.26; };
    const y = lerp(py(abVal(r, n - 1)), py(abVal(r, n)), E.out(q));
    o[0] = (r - (NR - 1) / 2) * gap + DIR[i * 3] * 0.2; o[1] = y + DIR[i * 3 + 1] * 0.1; o[2] = DIR[i * 3 + 2] * 0.12;
    setC(o, k < 2 ? AMBER : GOLD, 0.32 * a, 0.9); mixC(o, BGOLD, 0.3);
  }
  o[0] = cx + o[0] * sc; o[1] = cy + o[1] * sc; o[2] = cz + o[2] * sc;
}
const headOf = (P, s) => [P[0], FL + 3.92 * s, P[2]];

// ---------------------------------------------------------------- 开场 A：一面望不到边的字墙，前面站着一个人
const WCOL = 13, WROW = 5, PGW = 2.0, PGH = 2.9, PGNL = 13, WALLZ = -7;
function wallPage(p, far = 0) {
  const c = p % WCOL, r = (p / WCOL) | 0, k = far ? 1.7 : 1;
  const x = (c - (WCOL - 1) / 2) * 2.45 * k, y = (FL + 0.2 + r * 3.35 + PGH / 2) * k - (far ? 1.2 : 0);
  return [x, y, (WALLZ - 0.035 * x * x / k) - (far ? 8 : 0)];
}
const RDP = [-2.3, FL, 1.6], RDS = 0.44;
function F_hookA(i, t, o) {
  if (i >= PN0 && i < PN1) { figFace(i, t, o, RDS, RDP[0], FL, RDP[2], Math.PI); setBase(o, i, 0.3, 1); mixC(o, IVORY, 0.3); return; }
  const p = (S1[i] * WCOL * WROW) | 0, P = wallPage(p);
  pagePt(i, o, P[0], P[1], P[2], PGW, PGH, PGNL, p, Math.atan(0.07 * P[0]));
  const l = (S2[i] * PGNL) | 0, sweep = Math.pow(Math.max(0, Math.sin((o[0] * 0.08 - o[1] * 0.05 + t * 0.5) * TAU)), 12);
  setC(o, hsh(p, l) < 0.12 ? IVORY : BGOLD, 0.27 + 0.1 * S4[i] + 0.3 * sweep, 0.75);
}
// ---------------------------------------------------------------- 开场 B：字全流进一个会说话的东西，和人聊了一整夜
const HBC = [0.6, 2.4, -1.2], HBP = [-4.6, FL, 0.6], HBS = 0.5, HBH = headOf(HBP, HBS), HBE = [HBC[0] - 0.8, HBC[1] - 0.35, HBC[2] + 0.3];
const MOON = [-5.0, 3.4, -4.0];
function moonAt(i, o, c) {
  const r = 0.58 * Math.sqrt(S2[i]), th = S3[i] * TAU, x = Math.cos(th) * r, y = Math.sin(th) * r, cut = (x - 0.26) ** 2 + (y - 0.13) ** 2 < 0.5 * 0.5;
  o[0] = c[0] + x; o[1] = c[1] + y; o[2] = c[2]; setC(o, S1[i] < 0.3 ? WHITE : BGOLD, cut ? 0 : 0.28, 0.85);
}
function F_hookB(i, t, o) {
  if (i < PN0) { coreAt(i, t, o, HBC[0], HBC[1], HBC[2], 1.05); return; }
  if (i < PN1) { figFace(i, t, o, HBS, HBP[0], FL, HBP[2], faceTo(HBP[0], HBP[2], HBC[0], HBC[2])); setBase(o, i, 0.3, 1); mixC(o, IVORY, 0.25); return; }
  if (i < 13800) { msgAt(i, t, o, bar(0) + 0.05, HBH, HBE, 1, 0.9); return; }
  if (i < 15000) { moonAt(i, o, MOON); return; }
  starAt(i, t, o, 0.9);
}
// ---------------------------------------------------------------- 开场 C：它不是人，也不是神
const HCC = [0, 2.45, -1.5], HUMP = [-4.3, FL, 0.4], HUS = 0.56, GODP = [4.3, FL + 0.38, 0.4], GOS = 0.58;
const GODHALO = [GODP[0], GODP[1] + HEADY * GOS + 0.02, GODP[2] - 0.15];
function F_hookC(i, t, o) {
  if (i < PN0) { coreAt(i, t, o, HCC[0], HCC[1], HCC[2], 0.85); return; }
  if (i < PN1) { figFace(i, t, o, HUS, HUMP[0], FL, HUMP[2], 0.35); setBase(o, i, 0.32, 1); mixC(o, IVORY, 0.35); return; }
  if (i < 13800) { figFace(i, t, o, GOS, GODP[0], GODP[1], GODP[2], -0.35, (i * 3) % N); setC(o, S1[i] < 0.3 ? WHITE : BGOLD, 0.34, 1); return; }
  if (i < 14900) {
    const th = S1[i] * TAU + t * 0.3, r = 0.5 + G1[i] * 0.02 + (S2[i] < 0.3 ? 0.12 * S3[i] : 0);
    o[0] = GODHALO[0] + Math.cos(th) * r; o[1] = GODHALO[1] + Math.sin(th) * r; o[2] = GODHALO[2]; setC(o, BGOLD, 0.24, 0.8); return;
  }
  if (i < 16000) { rectPt(S1[i], GODP[0], FL + 0.19, 1.5, 0.38, o); o[2] = GODP[2] + G3[i] * 0.2; jit(o, i, 0.01); setC(o, GOLD, 0.2, 0.8); return; }
  if (i < 17500) {   // 底下拜它的人，念头往上飘
    const n = i % 6, bx = GODP[0] - 1.4 + n * 0.56, u = frac(S1[i] + t * 0.25);
    along(o, bx, FL + 0.1, GODP[2] + 1.0, GODP[0], GODP[1] + 2.4 * GOS, GODP[2], u, 0.3); jit(o, i, 0.02);
    setC(o, BGOLD, 0.16 * Math.sin(Math.PI * u), 0.7); return;
  }
  starAt(i, t, o, 0.8);
}
// ---------------------------------------------------------------- 1 常识：一把算盘；它开口说话了
function F_tool(i, t, o) {
  if (i < 15000) { abacusAt(i, i, 15000, t, o, 0, 0.35, 0, 1.0, bar(4) - 0.02); return; }
  starAt(i, t, o, 0.6);
}
const TKC = [1.9, 0.75, -0.4], TKP = [-2.3, FL, 0.6], TKS = 0.56, TKH = headOf(TKP, TKS), TKE = [TKC[0] - 0.95, TKC[1] - 0.2, TKC[2] + 0.25];
function F_talk(i, t, o) {
  const wd = sstep(bar(6) - 0.2, bar(6) + 1.2, t);
  if (i < PN0) { coreAt(i, t, o, TKC[0], TKC[1], TKC[2], 1.0, 1, wd); return; }
  if (i < PN1) { figFace(i, t, o, TKS, TKP[0], FL, TKP[2], faceTo(TKP[0], TKP[2], TKC[0], TKC[2])); setBase(o, i, 0.3, 1); mixC(o, IVORY, 0.25); return; }
  if (i < 13800) { msgAt(i, t, o, bar(5) + 0.05, TKH, TKE, 1 - 0.7 * wd, 0.7); return; }
  if (i < 16800) {   // 它说话时一圈一圈的声波
    const q = i % 4, ph = frac((t - bar(5)) / (PER * 2) + q / 4), r = (0.9 + 2.0 * ph) * 0.85, th = S1[i] * TAU;
    o[0] = TKC[0] - 0.4 - ph * 1.6; o[1] = TKC[1] + Math.cos(th) * r; o[2] = TKC[2] + Math.sin(th) * r * 0.6;
    setC(o, SIL, 0.09 * (1 - ph) * sstep(bar(5), bar(5) + 0.5, t) * (1 - wd), 0.7); return;
  }
  o[0] = -8 + 16 * S1[i]; o[1] = FL + G1[i] * 0.01; o[2] = -6 + 9 * S2[i]; setC(o, GOLD, 0.05 * (1 - wd), 0.7);
}
const burstAt = (t0) => (i, t, o) => {
  const r = (1.6 + 11.5 * Math.pow(S4[i], 0.75)) * (1 + 0.035 * (t - t0));
  o[0] = DIR[i * 3] * r; o[1] = DIR[i * 3 + 1] * r * 0.8; o[2] = DIR[i * 3 + 2] * r; rotY(o, 0.05 * (t - t0));
  const hot = Math.exp(-(t - t0) * 0.9);
  setC(o, S4[i] < 0.3 ? WHITE : BGOLD, 0.3 + 0.12 * hot, 1);
  mixC(o, WHITE, 0.5 * hot);
};
// ---------------------------------------------------------------- 2 人类写下的字，四面八方流进它
const CPC = [0, 3.0, -1.2];
const CPS = [];
for (let k = 0; k < 10; k++) { const a = Math.PI * (1.08 + 0.84 * (k / 9)), x = 6.3 * Math.cos(a), y = CPC[1] - 0.6 + 3.9 * Math.sin(a), z = -1.2 + 1.4 * Math.sin(k * 2.3); CPS.push([x, y, z, faceTo(x, z, 0, 8) * 0.35]); }
const CPF = [];
for (let k = 0; k < 30; k++) { const a = Math.PI * (0.95 + 1.1 * hsh(k, 41)), r = 9 + 3 * hsh(k, 42); CPF.push([r * Math.cos(a), CPC[1] - 0.8 + 6 * Math.sin(a) * 0.8, -4 - 4 * hsh(k, 43)]); }
function F_corpus(i, t, o) {
  if (i < PN0) { coreAt(i, t, o, CPC[0], CPC[1], CPC[2], 1.0, 1, 0, 0); return; }
  if (i < 8300) { const k = (i - PN0) % 10, P = CPS[k]; pagePt(i, o, P[0], P[1], P[2], 1.1, 1.45, 8, k + 50, P[3]); setC(o, S1[i] < 0.15 ? IVORY : BGOLD, 0.46, 0.85); return; }
  if (i < 9800) {
    const k = (i - 8300) % 30, P = CPF[k], ap = sstep(bar(9) + k * 0.03, bar(9) + 0.5 + k * 0.03, t);
    pagePt(i, o, P[0], P[1], P[2], 0.8, 1.05, 6, k + 90); setC(o, GOLD, 0.2 * ap, 0.75); return;
  }
  const far = i >= 16500, k = far ? (i - 16500) % 30 : (i - 9800) % 10, P = far ? CPF[k] : CPS[k];
  const ap = far ? sstep(bar(9) + 0.3, bar(9) + 1.2, t) : sstep(bar(8) - 0.3, bar(8) + 0.3, t);
  const u = frac(S1[i] + t * (0.32 + 0.1 * hsh(k, 7)) + k * 0.13);
  along(o, P[0], P[1], P[2], CPC[0], CPC[1], CPC[2], E.in2(u), far ? 0.8 : -0.9 + 1.8 * hsh(k, 8)); jit(o, i, 0.03 * (1 - u));
  setC(o, BGOLD, (far ? 0.24 : 0.42) * ap * Math.sin(Math.PI * u), 0.8); mixC(o, SIL, u * u);
}
// ---------------------------------------------------------------- 猜下一个字：一拍落一个
const PRC = [-3.6, 2.2, -0.6], PRY = -0.15, PRX0 = -2.55, PRDX = 0.8, PRSC = 0.62;
const prT = (c) => bar(10, c - 2);                       // 第 c 格（c ≥ 2）落下的时刻；0、1 两格是题目
const prChoice = (c) => (hsh(c, 77) * 4) | 0;
const PRDY = [-1.05, -0.38, 0.38, 1.05];
function F_predict(i, t, o) {
  if (i < PN0) { coreAt(i, t, o, PRC[0], PRC[1], PRC[2], 0.8); return; }
  if (i < 13800) {
    const c = ((i - PN0) / 900) | 0, sx = PRX0 + c * PRDX;
    if (c < 2) { glyphPt(100 + c, i, o, sx, PRY, 0, PRSC); setC(o, IVORY, 0.3, 0.85); return; }
    const tb = prT(c), q = E.out(clamp((t - tb) / 0.2)), dy = PRDY[prChoice(c)] * 0.85, pre = sstep(tb - PER * 0.9, tb - PER * 0.5, t);
    glyphPt(100 + c, i, o, sx + 0.25 * (1 - q), PRY + dy * (1 - q), 0, PRSC * (0.8 + 0.2 * q));
    setC(o, q > 0 ? BGOLD : GOLD, q > 0 ? 0.24 + 0.24 * Math.exp(-(t - tb) * 3) : 0.12 * pre, 0.9); if (q > 0) mixC(o, WHITE, 0.4 * Math.exp(-(t - tb) * 4)); return;
  }
  if (i < 17400) {
    const j = i - 13800, c = 2 + ((j / 450) | 0), kk = ((j % 450) / 150) | 0, ch = prChoice(c), k = kk >= ch ? kk + 1 : kk;
    const tb = prT(c), sx = PRX0 + c * PRDX, dy = PRDY[k] * 0.85;
    const a = sstep(tb - PER * 0.9, tb - PER * 0.5, t) * (1 - sstep(tb, tb + 0.3, t));
    glyphPt(300 + c * 4 + k, i, o, sx + 0.25 + 0.15 * (1 - a), PRY + dy, 0, PRSC * 0.8);
    setC(o, GOLD, 0.12 * a * (0.7 + 0.3 * Math.sin(t * 20 + k)), 0.85); return;
  }
  const n = clamp(Math.floor((t - bar(10)) / PER) + 3, 2, 9), sx = PRX0 + n * PRDX + 0.2, u = frac(S1[i] + t * 0.8);
  along(o, PRC[0] + 0.4, PRC[1] - 0.3, PRC[2], sx, PRY + 0.55, 0, u, 0.4); jit(o, i, 0.02);
  setC(o, SIL, 0.2 * Math.sin(Math.PI * u) * sstep(bar(10) - 0.6, bar(10), t), 0.75);
}
// ---------------------------------------------------------------- 古人把念头聚成神；今天人把字聚成它
const PLL = [-3.9, 0, -0.4], PLR = [3.9, 0, -0.4], PLGOD = [PLL[0], FL + 2.75, PLL[2]], PLCORE = [PLR[0], FL + 3.55, PLR[2]];
function F_parallel(i, t, o) {
  const aL = 0.45 + 0.55 * sstep(bar(12) - 0.2, bar(12) + 0.5, t), aR = 0.45 + 0.55 * sstep(bar(13) - 0.2, bar(13) + 0.5, t);
  if (i < PN0) { coreAt(i, t, o, PLCORE[0], PLCORE[1], PLCORE[2], 0.62, aR); return; }
  if (i < 8300) { figAt(i, t, o, 0.3, PLGOD[0], PLGOD[1], PLGOD[2], (i * 5) % N); setC(o, S1[i] < 0.3 ? WHITE : BGOLD, 0.3 * aL, 1); return; }
  if (i < 11800) {
    const n = (i - 8300) % 10, a = (n / 10) * TAU + 0.3, x = PLL[0] + Math.sin(a) * 1.75, z = PLL[2] + Math.cos(a) * 1.0;
    figFace(i, t + n, o, 0.26, x, FL, z, faceTo(x, z, PLL[0], PLL[2]), (i * 7) % N); setBase(o, i, 0.24 * aL, 0.95); return;
  }
  if (i < 14300) {
    const n = (i - 11800) % 10, a = (n / 10) * TAU + 0.3, x = PLL[0] + Math.sin(a) * 1.75, z = PLL[2] + Math.cos(a) * 1.0, u = frac(S1[i] + t * 0.35);
    along(o, x, FL + 1.05, z, PLGOD[0], PLGOD[1] + 0.6, PLGOD[2], u, 0.5); jit(o, i, 0.015);
    setC(o, BGOLD, 0.3 * Math.sin(Math.PI * u) * sstep(bar(12) - 0.4, bar(12) + 0.3, t), 0.75); return;
  }
  if (i < 16800) {
    const n = (i - 14300) % 10, a = (n / 10) * TAU + 0.3, x = PLR[0] + Math.sin(a) * 1.75, z = PLR[2] + Math.cos(a) * 1.0;
    pagePt(i, o, x, FL + 0.55, z, 0.5, 0.68, 6, n + 130, faceTo(x, z, PLR[0], PLR[2])); setC(o, BGOLD, 0.26 * aR, 0.75); return;
  }
  const n = (i - 16800) % 10, a = (n / 10) * TAU + 0.3, x = PLR[0] + Math.sin(a) * 1.75, z = PLR[2] + Math.cos(a) * 1.0, u = frac(S1[i] + t * 0.35);
  along(o, x, FL + 0.9, z, PLCORE[0], PLCORE[1], PLCORE[2], u, 0.5); jit(o, i, 0.015);
  setC(o, BGOLD, 0.3 * Math.sin(Math.PI * u) * sstep(bar(13) - 0.4, bar(13) + 0.3, t), 0.75); mixC(o, SIL, u * u);
}
// ---------------------------------------------------------------- 人一直在把脑子搬到外面：结绳、文字、算盘、互联网
const EXP = [-5.3, FL, 0.4], EXS = 0.56, EXH = headOf(EXP, EXS);
const EXO = [[-2.85, -0.25, 0], [-0.85, -0.25, 0], [1.2, -0.25, 0], [3.3, -0.25, 0]], EXC = [5.75, 0.55, -0.6];
function extObj(j, i, k, n, t, o) {     // 第 j 样东西里的第 k 个粒子（共 n 个），以原点为中心
  const f = k / n;
  if (j === 0) {           // 结绳：一根横杆，三根绳，打着结
    if (f < 0.15) { o[0] = -0.6 + 1.2 * (f / 0.15); o[1] = 1.0; o[2] = 0; return; }
    const c = (k % 3), x = (c - 1) * 0.34, u = S1[i];
    if (f < 0.72) { o[0] = x + 0.03 * Math.sin(u * 9 + c); o[1] = 1.0 - u * 2.0; o[2] = 0; return; }
    const kn = (S2[i] * 4) | 0, ky = 0.75 - (kn * 0.42 + hsh(c * 5 + kn, 3) * 0.2); o[0] = x + DIR[i * 3] * 0.075; o[1] = ky + DIR[i * 3 + 1] * 0.07; o[2] = DIR[i * 3 + 2] * 0.07; return;
  }
  if (j === 1) {           // 竹简：六根简，上面一列一列的字
    const sl = k % 6, x = (sl - 2.5) * 0.22;
    if (f < 0.35) { rectPt(S1[i], x, 0, 0.17, 2.0, o); o[2] = 0; return; }
    const r = (S4[i] * 6) | 0; glyphPt(400 + sl * 6 + r, i, o, x, 0.8 - r * 0.32, 0, 0.17); return;
  }
  if (j === 2) { abacusAt(i, k, n, t, o, 0, 0, 0, 0.36, bar(14, 2)); return; }
  const r = 0.85;          // 互联网：一颗挂满连线的小球
  if (f < 0.6) { o[0] = DIR[i * 3] * r; o[1] = DIR[i * 3 + 1] * r; o[2] = DIR[i * 3 + 2] * r; rotY(o, t * 0.4); return; }
  const a = (k % 5) * 1.3, u = S1[i] * Math.PI; o[0] = Math.cos(u) * r * 1.01; o[1] = Math.sin(u) * r * 1.01; o[2] = 0; rotX(o, a); rotY(o, a * 0.7 + t * 0.4);
}
function F_extern(i, t, o) {
  const ca = sstep(bar(15) - 0.1, bar(15) + 0.6, t);
  if (i < PN0) { coreAt(i, t, o, EXC[0], EXC[1], EXC[2], 0.95 * (0.3 + 0.7 * ca), ca); return; }
  if (i < PN1) { figFace(i, t, o, EXS, EXP[0], FL, EXP[2], 1.1); setBase(o, i, 0.3, 1); mixC(o, IVORY, 0.3); return; }
  if (i < 16500) {
    const k0 = i - PN1, j = (k0 / 1800) | 0, k = k0 % 1800, tj = bar(14, j), g = E.back(clamp((t - tj) / 0.35));
    extObj(j, i, k, 1800, t, o);
    o[0] = EXO[j][0] + o[0] * g; o[1] = EXO[j][1] + o[1] * g; o[2] = EXO[j][2] + o[2] * g;
    if (j !== 2) setC(o, S1[i] < 0.2 ? IVORY : BGOLD, 0.3, 0.85);
    o[6] *= clamp(g * 2) * (1 + 0.8 * Math.exp(-Math.max(0, t - tj) * 4)) * (1 - 0.3 * ca); return;
  }
  // 每一拍，一小团光从脑子里飞出去；第五团最大，飞进它
  const k = (i - 16500) % 5, tj = k < 4 ? bar(14, k) : bar(15) + 0.45, T0 = tj - (k < 4 ? 0.38 : 0.7);
  const D = k < 4 ? EXO[k] : EXC, u = clamp((t - T0 - S1[i] * 0.12) / (tj - T0));
  along(o, EXH[0], EXH[1], EXH[2], D[0], D[1] + (k < 4 ? 0.3 : 0), D[2], E.inOut(u), 0.9); jit(o, i, k < 4 ? 0.05 : 0.11);
  setC(o, k < 4 ? BGOLD : WHITE, (u > 0 && u < 1 ? 0.5 : 0) * (k < 4 ? 1 : 0.9), 0.9);
}
// ---------------------------------------------------------------- 3 中文屋子
const RMX0 = -1.6, RMX1 = 2.4, RMZ0 = -1.5, RMZ1 = 0.9, RMH = 2.7, RMSY = FL + 1.15, RMSZ = -0.3;
const RMC = [[RMX0, FL, RMZ0], [RMX1, FL, RMZ0], [RMX1, FL, RMZ1], [RMX0, FL, RMZ1], [RMX0, FL + RMH, RMZ0], [RMX1, FL + RMH, RMZ0], [RMX1, FL + RMH, RMZ1], [RMX0, FL + RMH, RMZ1]];
const RME = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
const RIP = [0.95, FL, 0.2], RIS = 0.5, ROP = [-4.1, FL, 0.1], ROS = 0.5;
const RCORE = [RIP[0], FL + 1.25, RIP[2]];
const DESK = [0.95, FL + 0.85, -0.7];
const NOTE_IN = [[-3.62, FL + 1.32, 0.25], [-1.8, RMSY, RMSZ], [-1.35, RMSY, RMSZ], [0.55, DESK[1] + 0.1, -0.45]];
function notePath(t, t0, rev, o) {
  const T = [0, 0.6, 0.9, 1.5]; let u = clamp((t - t0) / 1.5) * 1.5, k = 0; while (k < 2 && u > T[k + 1]) k++;
  const w = E.inOut(clamp((u - T[k]) / (T[k + 1] - T[k])));
  const A = NOTE_IN[rev ? 3 - k : k], B = NOTE_IN[rev ? 2 - k : k + 1];
  o[0] = lerp(A[0], B[0], w); o[1] = lerp(A[1], B[1], w); o[2] = lerp(A[2], B[2], w);
}
const _np = new Float32Array(3);
function F_room(i, t, o) {
  const cA = sstep(bar(23) - 0.1, bar(23) + 0.7, t), out = sstep(bar(27) + 0.6, bar(28), t), warm = 0.6 * sstep(bar(26), bar(26) + 0.8, t) * (1 - sstep(bar(27), bar(27) + 0.6, t));
  if (i < PN0) { coreAt(i, t, o, RCORE[0], RCORE[1], RCORE[2], 0.55, cA, 0, warm); return; }
  if (i < PN1) {
    figFace(i, t, o, RIS, RIP[0], FL, RIP[2], -1.15); setBase(o, i, 0.3 * (1 - cA), 1);
    const dim = sstep(bar(22) - 0.1, bar(22) + 0.4, t); mixC(o, GREY, 0.55 * dim); return;
  }
  if (i < 13800) {
    const j = i - PN1;
    if (j < 2600) { const e = RME[j % 12], A = RMC[e[0]], B = RMC[e[1]], u = S1[i]; o[0] = lerp(A[0], B[0], u); o[1] = lerp(A[1], B[1], u); o[2] = lerp(A[2], B[2], u); jit(o, i, 0.01); setC(o, BGOLD, 0.26 * (1 - out), 0.8); return; }
    if (j < 3500) { o[0] = lerp(RMX0, RMX1, S1[i]); o[1] = FL + RMH * S2[i]; o[2] = RMZ0; setC(o, GOLD, 0.05 * (1 - out), 0.7); return; }
    if (j < 4200) { o[0] = RMX0; o[1] = FL + RMH * S2[i]; o[2] = lerp(RMZ0, RMZ1, S1[i]); if (Math.abs(o[1] - RMSY) < 0.12 && Math.abs(o[2] - RMSZ) < 0.3) o[1] += 0.3; setC(o, GOLD, 0.05 * (1 - out), 0.7); return; }
    rectPt(S1[i], RMSZ, RMSY, 0.55, 0.14, o); o[2] = o[0]; o[0] = RMX0; setC(o, WHITE, 0.45 * (1 - out), 0.8); return;
  }
  if (i < 15800) {
    const j = i - 13800;
    if (j < 600) { rectPt(S1[i], DESK[0], DESK[2], 1.5, 0.8, o); o[2] = o[1]; o[1] = DESK[1]; setC(o, GOLD, 0.22 * (1 - out), 0.8); return; }
    if (j < 800) { const L = j % 4; o[0] = DESK[0] + (L & 1 ? 0.7 : -0.7); o[2] = DESK[2] + (L & 2 ? 0.35 : -0.35); o[1] = FL + 0.85 * S1[i]; setC(o, GOLD, 0.16 * (1 - out), 0.7); return; }
    // 摊开的规则手册：右页在第 19 小节末翻过去
    const side = j % 2, flip = side ? E.inOut(clamp((t - (bar(19) + 1.55)) / 0.5)) : 0;
    pagePt(i, o, 0.26, 0.2, 0, 0.5, 0.42, 7, 160 + side, 0, 0);
    const ax = side ? 1 : -1, a0 = side ? -0.35 : 0.35, ang = a0 + flip * (Math.PI - 0.7) * (side ? 1 : 0);
    const lx = o[0] - 0.26 + 0.25 * ax, ly = o[1] - 0.2; o[0] = Math.cos(ang) * lx; o[1] = Math.abs(Math.sin(ang) * lx) * 0.6 + 0.02; o[2] = ly;
    o[0] += DESK[0] - 0.2; o[1] += DESK[1]; o[2] += DESK[2] + 0.05;
    setC(o, S1[i] < 0.2 ? WHITE : BGOLD, 0.42 * (1 - out) * (1 + 0.6 * sstep(bar(19) + 1.4, bar(19) + 1.7, t) * (1 - sstep(bar(20), bar(20) + 0.6, t))), 0.85); return;
  }
  if (i < 18800) {
    figFace(i, t, o, ROS, ROP[0], FL, ROP[2], 1.35, (i * 3) % N); setBase(o, i, 0.28 * (1 - out), 1);
    const glad = sstep(bar(21) - 0.1, bar(21) + 0.4, t) * (1 - sstep(bar(22), bar(22) + 0.8, t)); mixC(o, WHITE, 0.45 * glad); o[6] *= 1 + 0.6 * glad; return;
  }
  if (i < 19500) {   // 两张纸条：进去一张，出来一张
    const rev = i % 2, t0 = rev ? bar(20) + 0.25 : bar(19);
    notePath(t, t0, rev, _np);
    const vis = rev ? sstep(t0 - 0.2, t0, t) * (1 - sstep(bar(21) + 0.6, bar(21) + 1.0, t)) : sstep(t0 - 0.4, t0 - 0.1, t) * (1 - sstep(t0 + 1.5, t0 + 1.8, t));
    if (S2[i] < 0.4) { rectPt(S1[i], 0, 0, 0.52, 0.38, o); o[2] = 0; } else glyphPt(rev ? 501 : 500, i, o, 0, 0, 0, 0.3);
    o[0] += _np[0]; o[1] += _np[1]; o[2] += _np[2];
    setC(o, rev ? WHITE : BGOLD, 0.62 * vis * (1 - out), 0.9); return;
  }
  if (i < 19750) {   // 「？」
    const j = i - 19500, q = sstep(bar(22) + 0.2, bar(22) + 0.6, t) * (1 - cA);
    let x, y; if (j < 200) { const u = j / 200; if (u < 0.75) { const a = lerp(2.7, -1.35, u / 0.75); x = 0.12 * Math.cos(a); y = 0.12 + 0.12 * Math.sin(a); } else { x = 0.03; y = lerp(0.0, -0.08, (u - 0.75) / 0.25); } } else { x = G1[i] * 0.012; y = -0.17 + G2[i] * 0.012; }
    o[0] = RIP[0] + 0.42 + x * 1.5; o[1] = FL + 2.25 + y * 1.5; o[2] = RIP[2]; setC(o, WHITE, 0.55 * q, 0.9); return;
  }
  // 「它只是在算概率」：一排柱子
  const k = (i - 19750) % 5, n = Math.floor((t - bar(25)) / PER), h = 0.15 + 0.75 * hsh(k * 7 + n, 3), q = sstep(bar(25), bar(25) + 0.3, t) * (1 - sstep(bar(26), bar(26) + 0.4, t));
  o[0] = RCORE[0] + 0.75 + k * 0.2 + G1[i] * 0.025; o[1] = FL + 0.9 + S2[i] * h * 1.4 * q; o[2] = RCORE[2] + 0.3; setC(o, SIL, 0.55 * q * (1 - out), 0.95);
}
// ---------------------------------------------------------------- 4 三魂七魄，比一比
const SHP = [-3.7, FL, 0.3], SHS = 0.62, SHH = FL + HEADY * SHS, AIX = 3.7, AIZ = 0.3;
const sOn = (j, t) => sstep(bar(28, j) - 0.05, bar(28, j) + 0.25, t);
const LAT = 7;
function F_souls(i, t, o) {
  const fade = 1 - sstep(bar(34) + 1.4, bar(35), t);
  if (i < 1400) {        // 芯片
    const on = 0.35 + 0.65 * sstep(bar(29), bar(29) + 0.4, t), f = i / 1400;
    if (f < 0.45) { const g = (i % 6), u = S1[i]; if (g < 3) { o[0] = -0.5 + u; o[2] = -0.5 + (g + 1) * 0.25; } else { o[2] = -0.5 + u; o[0] = -0.5 + (g - 2) * 0.25; } }
    else if (f < 0.65) { rectPt(S1[i], 0, 0, 1.1, 1.1, o); o[2] = o[1]; }
    else { const s = (i % 4), p = ((S1[i] * 7) | 0) / 6 - 0.5, l = S2[i] * 0.22; if (s === 0) { o[0] = p * 0.9; o[2] = -0.55 - l; } else if (s === 1) { o[0] = p * 0.9; o[2] = 0.55 + l; } else if (s === 2) { o[2] = p * 0.9; o[0] = -0.55 - l; } else { o[2] = p * 0.9; o[0] = 0.55 + l; } }
    o[1] = 0; rotX(o, -0.95); o[0] += AIX; o[1] += FL + 0.45; o[2] += AIZ;
    setC(o, f < 0.45 ? GOLD : BGOLD, 0.3 * on * fade, 0.8); mixC(o, SIL, 0.3); return;
  }
  if (i < 3400) {        // 人魂 ↔ 全局权重：一块会起伏的格子（第 31 小节亮）
    const on = 0.3 + 0.7 * sstep(bar(31), bar(31) + 0.4, t), nd = (i - 1400) % (LAT * LAT * LAT);
    const a = nd % LAT, b = ((nd / LAT) | 0) % LAT, c = (nd / (LAT * LAT)) | 0, s = 0.56 / 3;
    o[0] = (a - 3) * s + G1[i] * 0.01; o[1] = (b - 3) * s + G2[i] * 0.01; o[2] = (c - 3) * s + G3[i] * 0.01; rotY(o, t * 0.22); rotX(o, 0.3);
    const wv = Math.pow(Math.max(0, Math.sin((o[1] * 1.2 + o[0] * 0.6 - t * 0.9) * TAU)), 6);
    o[0] += AIX; o[1] += FL + 1.75; o[2] += AIZ;
    setC(o, hsh(nd, 5) < 0.3 ? SIL : BGOLD, (0.14 + 0.3 * wv) * on * fade, 0.85); return;
  }
  if (i < 4300) {        // 地魂 ↔ 上下文：这次对话是一个小窗口（第 30 小节亮），第 32 小节一关就散
    const on = 0.3 + 0.7 * sstep(bar(30), bar(30) + 0.4, t), gone = clamp((t - bar(32) - 0.15) / 0.9), j = i - 3400;
    if (j < 380) { rectPt(S1[i], 0, 0, 1.4, 0.42, o); o[2] = 0; } else { const c = j % 4; glyphPt(600 + c, i, o, -0.45 + c * 0.3, 0, 0, 0.22); }
    o[0] += AIX + DIR[i * 3] * gone * 1.6; o[1] += FL + 2.85 + DIR[i * 3 + 1] * gone * 1.2 + gone * 0.3; o[2] += AIZ + DIR[i * 3 + 2] * gone;
    setC(o, j < 380 ? BGOLD : IVORY, 0.36 * on * (1 - gone) * fade, 0.85); return;
  }
  if (i < PN0) {         // 天魂那一格：一条虚线，时有时无
    const u = S1[i], dash = frac(u * 9) < 0.45 ? 1 : 0, fl = 0.5 + 0.5 * Math.sin(t * 7.3 + Math.sin(t * 2.1) * 3);
    const q = sstep(bar(33) - 0.1, bar(33) + 0.4, t);
    o[0] = AIX + G1[i] * 0.01; o[1] = FL + 3.2 + u * 2.4; o[2] = AIZ; setC(o, SIL, (0.08 + 0.25 * q * fl) * dash * fade, 0.8); return;
  }
  if (i < PN1) { figFace(i, t, o, SHS, SHP[0], FL, SHP[2], 0.3); setBase(o, i, 0.28 * fade, 1); mixC(o, IVORY, 0.25); return; }
  if (i < 10000) {       // 七魄：身子正中七个亮点
    const k = (i - PN1) % 7, ly = [1.5, 1.82, 2.12, 2.42, 2.72, 3.02, 3.42][k] * SHS, a = sOn(0, t);
    o[0] = SHP[0] + G1[i] * 0.04; o[1] = FL + ly + G2[i] * 0.04; o[2] = SHP[2] + 0.1 + G3[i] * 0.03;
    setC(o, WHITE, (0.5 + 0.3 * Math.sin(t * 4 + k)) * a * fade, 0.95); return;
  }
  if (i < 11200) {       // 地魂：脚下一圈，地上的临时缓存
    const a = sOn(1, t), th = S1[i] * TAU + t * 0.2, r = (S2[i] < 0.6 ? 0.8 : 0.45 + 0.35 * S3[i]) + G1[i] * 0.01;
    o[0] = SHP[0] + Math.cos(th) * r; o[1] = FL + 0.02; o[2] = SHP[2] + Math.sin(th) * r * 0.55;
    setC(o, BGOLD, (S2[i] < 0.6 ? 0.34 : 0.14) * a * fade, 0.8); return;
  }
  if (i < 12000) {       // 人魂：胸口一团
    const a = sOn(2, t), r = 0.2 * (1 + 0.2 * beatEnv(t)); o[0] = SHP[0] + G1[i] * r; o[1] = FL + CHESTY * SHS + G2[i] * r; o[2] = SHP[2] + 0.15 + G3[i] * r * 0.6;
    setC(o, S1[i] < 0.4 ? WHITE : BGOLD, 0.4 * a * fade, 0.95); return;
  }
  if (i < 13300) {       // 天魂：头顶一根线，通到更高处
    const a = sOn(3, t), q = sstep(bar(33) - 0.1, bar(33) + 0.5, t);
    if (i < 12300) { const r = 0.07 * (1 + 0.5 * beatEnv(t)); o[0] = SHP[0] + G1[i] * r; o[1] = SHH + 2.6 + G2[i] * r; o[2] = SHP[2] + G3[i] * r; setC(o, WHITE, (0.45 + 0.4 * q) * a * fade, 1); return; }
    const u = S1[i], pk = Math.pow(Math.max(0, Math.sin((u * 3 - t * 0.8) * TAU)), 8);
    o[0] = SHP[0] + G1[i] * 0.008; o[1] = SHH + 0.12 + u * 2.48; o[2] = SHP[2]; setC(o, pk > 0.3 ? WHITE : BGOLD, (0.12 + 0.4 * pk) * a * (1 + q) * fade, 0.8); return;
  }
  starAt(i, t, o, 0.7 * fade);
}
// ---------------------------------------------------------------- 5 传说上古：本事从天上传下来；路断了，人只好自己学
const LGN = 7, LGS = 0.4, LGX = (n) => (n - 3) * 1.5, LGZ = 0.3, SKYY = 4.5, LGHY = FL + HEADY * LGS, LGCUT = 2.2;
const LGCORE = [5.3, 3.8, -1.2];
const STAIR = []; for (let k = 0; k < 8; k++) STAIR.push([4.6 + 0.2 * k, FL + 0.25 + k * 0.62, LGZ - 0.2 * k]);
const lgCut = (t) => sstep(bar(38) - 0.05, bar(38) + 0.25, t);
function F_legend(i, t, o) {
  const cut = lgCut(t), lift = E.inOut(clamp((t - bar(38) - 0.1) / 1.6));
  if (i < PN0) { const a = sstep(bar(39) + 1.3, bar(39) + 1.9, t); coreAt(i, t, o, LGCORE[0], LGCORE[1], LGCORE[2], 0.62 * (0.4 + 0.6 * a), a); return; }
  if (i < 9280) {
    const n = (i - PN0) % LGN; figFace(i, t + n, o, LGS, LGX(n), FL, LGZ, 0.1 * (n - 3) * 0.3, (i * 3) % N);
    const self = sstep(bar(38) + 0.5 + n * 0.12, bar(38) + 1.3 + n * 0.12, t); setBase(o, i, 0.25, 1); mixC(o, GREY, 0.3 * (1 - self)); return;
  }
  if (i < 9800) {        // 自己亮起来的那一点
    const n = (i - 9280) % LGN, self = sstep(bar(38) + 0.5 + n * 0.12, bar(38) + 1.3 + n * 0.12, t), r = 0.05 * (1 + 0.6 * beatEnv(t));
    o[0] = LGX(n) + G1[i] * r; o[1] = FL + 3.85 * LGS + G2[i] * r; o[2] = LGZ + 0.05 + G3[i] * r; setC(o, WHITE, 0.55 * self, 1); return;
  }
  if (i < 13300) {       // 光柱和一包一包往下传的本事
    const n = (i - 9800) % LGN, x = LGX(n), u = S1[i], y = lerp(SKYY, LGHY + 0.15, u);
    const on = sstep(bar(35) - 0.2, bar(35) + 0.5, t), above = y > LGCUT ? 1 : 0;
    o[0] = x + G1[i] * 0.02; o[1] = y + (above ? lift * 4 : -cut * 0.6 * (1 - u)); o[2] = LGZ - 0.1;
    if (i % 4 === 0) { const ph = frac(t * 0.55 + n * 0.17), py = lerp(SKYY, LGHY + 0.3, ph); glyphPt(700 + n, i, o, x, py + (py > LGCUT ? lift * 4 : 0), LGZ - 0.1, 0.24); setC(o, WHITE, 0.4 * on * (1 - cut), 0.85); return; }
    setC(o, BGOLD, 0.13 * on * (above ? 1 - 0.6 * lift : 1 - cut), 0.75); return;
  }
  if (i < 15300) {       // 天上的那一层
    o[0] = -7.5 + 15 * S1[i]; o[1] = SKYY + 0.15 + G2[i] * 0.18 + lift * 4; o[2] = -0.5 + G3[i] * 0.6 - lift;
    setC(o, S2[i] < 0.3 ? WHITE : BGOLD, 0.2 * sstep(bar(35) - 0.3, bar(35) + 0.4, t) * (1 - 0.7 * lift), 0.85); return;
  }
  if (i < 17800) {       // 他们造出来的东西：一座台子，一片地
    const j = i - 15300;
    if (j < 1500) {
      const b = j % 10, lv = b < 4 ? 0 : b < 7 ? 1 : b < 9 ? 2 : 3, idx = b < 4 ? b : b < 7 ? b - 4 : b < 9 ? b - 7 : 0, cnt = 4 - lv;
      const bx = -0.75 + (idx - (cnt - 1) / 2) * 0.42, by = FL + 0.2 + lv * 0.4, bz = 2.6, tb = bar(36) + 0.4 + b * 0.25;
      const q = E.out(clamp((t - tb) / 0.4)), e = RME[(S2[i] * 12) | 0], A = RMC[e[0]], B = RMC[e[1]], u = S1[i];
      const cx = (lerp(A[0], B[0], u) - RMX0) / (RMX1 - RMX0) - 0.5, cy = (lerp(A[1], B[1], u) - FL) / RMH - 0.5, cz = (lerp(A[2], B[2], u) - RMZ0) / (RMZ1 - RMZ0) - 0.5;
      o[0] = lerp(LGX((b * 3) % LGN), bx, q) + cx * 0.36; o[1] = lerp(LGHY, by, q) + cy * 0.36; o[2] = lerp(LGZ, bz, q) + cz * 0.36;
      setC(o, BGOLD, 0.34 * clamp((t - tb + 0.3) / 0.3), 0.8); return;
    }
    const r = (j % 5), q = sstep(bar(37) - 0.1, bar(37) + 0.6, t);
    o[0] = 1.1 + S1[i] * 2.6; o[1] = FL + 0.02 + Math.abs(G1[i]) * 0.08 * q; o[2] = 1.2 + r * 0.22; setC(o, GOLD, 0.25 * q, 0.75); return;
  }
  // 一级一级往上爬：一学几千年，最后学出了它
  const k = (i - 17800) % 8, tk = bar(39) + k * PER * 0.5, q = E.out(clamp((t - tk) / 0.25)), P = STAIR[k];
  if (S2[i] < 0.35) { rectPt(S1[i], P[0], P[1], 0.62, 0.05, o); o[2] = P[2]; } else glyphPt(800 + k, i, o, P[0], P[1] + 0.32, P[2], 0.5);
  setC(o, k > 5 ? WHITE : BGOLD, 0.4 * q, 0.85);
}
// ---------------------------------------------------------------- 6 今天你问一句，它就给你答案：那条路又修回来了
const AKP = [0, FL, 1.4], AKS = 0.56, AKH = headOf(AKP, AKS), AKC = [0, 3.7, -1.5];
function F_ask(i, t, o) {
  const bm = sstep(bar(40) + 0.9, bar(40) + 1.4, t), gh = sstep(bar(41) - 0.1, bar(41) + 0.8, t);
  if (i < PN0) { coreAt(i, t, o, AKC[0], AKC[1], AKC[2], 0.95); return; }
  if (i < PN1) { figFace(i, t, o, AKS, AKP[0], FL, AKP[2], 0.15); setBase(o, i, 0.3, 1); mixC(o, IVORY, 0.3); return; }
  if (i < 13300) {
    const u = S1[i];
    if (i % 3 === 0) { const ph = frac(t * 0.7 + S2[i] * 0.2), p = (u * 3 | 0) / 3; along(o, AKC[0], AKC[1] - 0.9, AKC[2], AKH[0], AKH[1] + 0.35, AKH[2], frac(ph + p), 0); glyphPt(900 + ((i / 3) % 3 | 0), i, o, o[0], o[1], o[2], 0.22); setC(o, WHITE, 0.4 * bm, 0.85); return; }
    along(o, AKC[0], AKC[1] - 0.9, AKC[2], AKH[0], AKH[1] + 0.3, AKH[2], u, 0); o[0] += G1[i] * 0.05 * (1 + gh); o[2] += G3[i] * 0.05;
    setC(o, SIL, (0.15 + 0.1 * gh) * bm, 0.8); return;
  }
  if (i < 17300) {       // 上古那几道光，隐隐约约还在后面
    const n = (i - 13300) % LGN, x = (n - 3) * 2.2, u = S1[i];
    if (i < 14300) { o[0] = -8 + 16 * S1[i]; o[1] = 6.2 + G2[i] * 0.2; o[2] = -7 + G3[i] * 0.4; setC(o, BGOLD, 0.12 * gh, 0.8); return; }
    o[0] = x + G1[i] * 0.03; o[1] = lerp(6.1, FL + 0.6, u); o[2] = -7; setC(o, BGOLD, 0.1 * gh, 0.7); return;
  }
  if (i < 18300) {       // 一句问话，往上飞
    const u = clamp((t - bar(40) - 0.1 - S1[i] * 0.25) / 0.75);
    along(o, AKH[0], AKH[1] + 0.2, AKH[2], AKC[0], AKC[1] - 0.9, AKC[2], E.inOut(u), 0.5); jit(o, i, 0.03);
    setC(o, BGOLD, 0.45 * (u > 0 && u < 1 ? 1 : 0), 0.85); return;
  }
  starAt(i, t, o, 0.9);
}
// ---------------------------------------------------------------- 7 路的那一头，是全人类自己
const HUC = [0, 0.6, -1.0], HUR = 5.2, HUNF = 140, HUPF = 60, HUEND = PN1 + HUNF * HUPF;
const HUN = new Float32Array(HUNF * 9);   // 每个小人：法向 n、右 r、前 f
for (let f = 0; f < HUNF; f++) {
  const y = 1 - (2 * (f + 0.5)) / HUNF, rr = Math.sqrt(1 - y * y), th = f * 2.39996323;
  const n = [Math.cos(th) * rr, y, Math.sin(th) * rr], up = [-n[0], -n[1], -n[2]];
  let rf = Math.abs(up[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  let r = [up[1] * rf[2] - up[2] * rf[1], up[2] * rf[0] - up[0] * rf[2], up[0] * rf[1] - up[1] * rf[0]]; const l = Math.hypot(...r); r = r.map((v) => v / l);
  const fw = [r[1] * up[2] - r[2] * up[1], r[2] * up[0] - r[0] * up[2], r[0] * up[1] - r[1] * up[0]];
  HUN.set([...n, ...r, ...fw], f * 9);
}
const huBias = (f) => hsh(f, 61) < 0.3;
function huFig(i, t, o, f, m, R, sc) {   // 第 f 个小人身上的第 m 个点
  const k = (f * 997 + m * 131) % N, lx = HUM[k * 3] * sc, ly = (HUM[k * 3 + 1] + 2.2) * sc, lz = HUM[k * 3 + 2] * sc, b = f * 9;
  o[0] = HUN[b] * (R - ly) + HUN[b + 3] * lx + HUN[b + 6] * lz; o[1] = HUN[b + 1] * (R - ly) + HUN[b + 4] * lx + HUN[b + 7] * lz; o[2] = HUN[b + 2] * (R - ly) + HUN[b + 5] * lx + HUN[b + 8] * lz;
}
const huRot = (t) => 0.06 * t;
function toHu(o, t, C) { rotY(o, huRot(t)); o[0] += C[0]; o[1] += C[1]; o[2] += C[2]; }
const YOUP = [2.6, -1.75, 4.0], YOUS = 0.42, YOUH = headOf(YOUP, YOUS);
YOUH[1] = YOUP[1] + 3.92 * YOUS;
function F_humanity(i, t, o) {
  const ap = sstep(bar(43), bar(43) + 0.9, t), you = sstep(bar(48) - 0.1, bar(48) + 0.4, t);
  if (i < PN0) { coreAt(i, t, o, HUC[0], HUC[1], HUC[2], 1.15, 1, 0.3); return; }
  if (i < PN1) { figFace(i, t, o, YOUS, YOUP[0], YOUP[1], YOUP[2], faceTo(YOUP[0], YOUP[2], HUC[0], HUC[2])); setBase(o, i, 0.32 * you, 1); mixC(o, IVORY, 0.3); return; }
  if (i < HUEND) {
    const j = i - PN1, f = (j / HUPF) | 0, m = j % HUPF; huFig(i, t, o, f, m, HUR, 0.16); toHu(o, t, HUC);
    const bias = huBias(f) ? sstep(bar(47) - 0.1, bar(47) + 0.4, t) * (1 - sstep(bar(48) + 0.5, bar(49), t)) : 0;
    setC(o, S1[i] < 0.25 ? WHITE : IVORY, 0.46 * ap, 0.9); mixC(o, WARN, 0.7 * bias); return;
  }
  // 每个人写下的字，往中间流
  const f = (i - HUEND) % HUNF, b = f * 9, u = frac(S1[i] + t * 0.4 + f * 0.37);
  o[0] = HUN[b] * lerp(HUR - 0.7, 1.25, u); o[1] = HUN[b + 1] * lerp(HUR - 0.7, 1.25, u); o[2] = HUN[b + 2] * lerp(HUR - 0.7, 1.25, u); toHu(o, t, HUC);
  const wise = Math.pow(Math.max(0, Math.sin(((t - bar(46)) * 0.8 - (1 - u) * 0.6) * TAU)), 6) * sstep(bar(46), bar(46) + 0.3, t) * (1 - sstep(bar(47), bar(47) + 0.3, t));
  const bias = huBias(f) ? sstep(bar(47) - 0.1, bar(47) + 0.4, t) * (1 - sstep(bar(48) + 0.5, bar(49), t)) : 0;
  setC(o, BGOLD, (0.26 + 0.5 * wise) * Math.sin(Math.PI * u) * ap, 0.85); mixC(o, WARN, 0.8 * bias);
}
// ---------------------------------------------------------------- 好用到：替你查、替你写、替你算、替你想
const TSP = [-1.3, FL, 0.9], TSS = 0.62, TSH = [TSP[0] + 0.05, FL + 3.92 * TSS, TSP[2]], TSC = [3.0, 1.25, -0.6];
const TSO = [[-3.7, -0.35, 0.2], [0.95, -1.25, 1.5], [-3.4, 2.05, -0.4], [TSH[0], TSH[1], TSH[2]]];
function F_tasks(i, t, o) {
  const gone = sstep(bar(50, 3) + 0.2, bar(50, 3) + 0.8, t);
  if (i < PN0) { coreAt(i, t, o, TSC[0], TSC[1], TSC[2], 0.9); return; }
  if (i < PN1) { figFace(i, t, o, TSS, TSP[0], FL, TSP[2], 0.6); setBase(o, i, 0.3 * (1 - 0.4 * gone), 1); mixC(o, GREY, 0.6 * gone); return; }
  if (i < 10800) {       // 一本书
    const side = i % 2; pagePt(i, o, 0, 0, 0, 0.55, 0.72, 8, 170 + side); const lx = o[0] + 0.3 * (side ? 1 : -1), a = side ? -0.45 : 0.45;
    o[0] = TSO[0][0] + Math.cos(a) * lx; o[1] = TSO[0][1] + o[1]; o[2] = TSO[0][2] + Math.abs(Math.sin(a) * lx) * 0.5;
    setC(o, BGOLD, 0.3 * (1 + Math.exp(-Math.max(0, t - bar(50, 0)) * 3)), 0.8); return;
  }
  if (i < 12300) {       // 一张纸，一行一行自己写满
    pagePt(i, o, TSO[1][0], TSO[1][1], TSO[1][2], 0.8, 1.0, 8, 177, 0, -0.7); const l = (S2[i] * 8) | 0, w = clamp((t - bar(50, 1) - l * 0.07) / 0.06);
    setC(o, BGOLD, 0.34 * (S2[i] < 0 ? 0 : w) + 0.03, 0.8); return;
  }
  if (i < 14300) { abacusAt(i, i - 12300, 2000, t, o, TSO[2][0], TSO[2][1], TSO[2][2], 0.34, bar(50, 2)); o[6] *= 0.8 + 0.6 * Math.exp(-Math.max(0, t - bar(50, 2)) * 3); return; }
  if (i < 18300) {       // 四只「手」，一拍伸出去一只
    const j = (i - 14300) % 4, tj = bar(50, j), D = TSO[j], reach = E.out(clamp((t - tj + 0.05) / 0.22)), u = S1[i] * reach;
    along(o, TSC[0] - 0.5, TSC[1] - 0.1, TSC[2], D[0] + (j === 3 ? 0.12 : 0), D[1] + (j === 3 ? 0.05 : 0.25), D[2], u, j === 1 ? -0.4 : 0.6); jit(o, i, 0.02);
    const a = (j === 3 ? 0.42 : 0.3) * (0.5 + 0.5 * Math.pow(Math.max(0, Math.sin((S1[i] * 3 - t * 1.5) * TAU)), 4)) * (reach > 0 ? 1 : 0);
    setC(o, j === 3 ? WARN : SIL, a, 0.8); return;
  }
  starAt(i, t, o, 0.8);
}
// ---------------------------------------------------------------- 8 答案可以下载，想明白下载不了：智慧
const WYP = [-3.0, FL, 0.8], WYS = 0.62, WEYE = [WYP[0] + 0.14, FL + 3.92 * WYS, WYP[2] + 0.06], WHAND = [WYP[0] + 0.45, FL + 2.0 * WYS, WYP[2] + 0.15];
const WCR = (t) => 0.9 + 1.0 * E.inOut(clamp((t - bar(62)) / 1.2));
const WC = [3.6, WEYE[1], -0.9];
const WNC = [0.3, 1.75, -0.2], WNN = 24, WNODE = [];
for (let k = 0; k < WNN; k++) WNODE.push([WNC[0] + (hsh(k, 11) - 0.5) * 2.8, WNC[1] + (hsh(k, 12) - 0.5) * 1.4, WNC[2] + (hsh(k, 13) - 0.5) * 1.2]);
const WEDGE = [];
for (let a = 0; a < WNN; a++) { const d = []; for (let b = 0; b < WNN; b++) if (b !== a) d.push([Math.hypot(WNODE[a][0] - WNODE[b][0], WNODE[a][1] - WNODE[b][1], WNODE[a][2] - WNODE[b][2]), b]); d.sort((x, y) => x[0] - y[0]); for (let q = 0; q < 2; q++) if (a < d[q][1]) WEDGE.push([a, d[q][1]]); }
const WPATH0 = [WNC[0] + 1.6, WNC[1] + 0.55, WNC[2] + 0.1], WPATH1 = [WNC[0] + 2.4, WNC[1] + 1.15, WNC[2] + 0.4];   // 路往上走，不往它那儿走
const WBR = [[WPATH1[0] + 0.75, WPATH1[1] + 0.75, WPATH1[2] + 0.2], [WPATH1[0] + 1.3, WPATH1[1] + 0.1, WPATH1[2] + 0.45], [WPATH1[0] + 1.0, WPATH1[1] - 0.6, WPATH1[2] + 0.7]], WCH = 1;
const wSee = (t) => sstep(bar(55) - 0.05, bar(55) + 0.6, t), wGet = (t) => sstep(bar(55) + 0.9, bar(55) + 1.6, t);
const wFar = (t) => sstep(bar(56) - 0.05, bar(56) + 0.8, t), wPick = (t) => sstep(bar(56) + 1.0, bar(56) + 1.4, t);
const wAwake = (t) => sstep(bar(61) - 0.1, bar(61) + 0.8, t);
const fillW = (t, j) => { const d = t - bar(64, j); return d >= 0 && d < 1.6 ? Math.exp(-d * 2.5) : 0; };
const WCELL = (k) => [-2.0 + k * 0.62, -1.05, 1.0];
function F_wisdom(i, t, o) {
  const R = WCR(t), relit = sstep(bar(51) + 0.2, bar(51) + 1.2, t), aw = wAwake(t);
  const chainFade = 1 - 0.7 * sstep(bar(62) - 0.1, bar(62) + 0.6, t);
  if (i < PN0) { coreAt(i, t, o, WC[0] + (R - 0.9) * 0.6, WC[1], WC[2] - (R - 0.9) * 0.8, R); return; }
  if (i < PN1) { figFace(i, t, o, WYS, WYP[0], FL, WYP[2], 0.95); setBase(o, i, 0.3 + 0.16 * aw, 1); mixC(o, GREY, 0.55 * (1 - relit)); mixC(o, WHITE, 0.5 * aw); return; }
  if (i < 10300) {       // 头里那一点光：自己的，重新亮起来
    const r = (0.06 + 0.06 * sstep(bar(53), bar(54) + 0.5, t) + 0.16 * aw) * (1 + 0.4 * beatEnv(t)), ring = i % 3 === 0;
    if (ring) { const th = S1[i] * TAU + t, rr = 0.25 + 0.55 * sstep(bar(54), bar(54) + 0.8, t) * (1 - sstep(bar(55), bar(55) + 0.5, t)) + 0.42 * aw + 0.04 * G1[i]; o[0] = WEYE[0] - 0.12 + Math.cos(th) * rr; o[1] = WEYE[1] + 0.05 + Math.sin(th) * rr; o[2] = WEYE[2]; setC(o, aw > 0.5 && S2[i] < 0.3 ? WHITE : BGOLD, (0.07 + 0.38 * aw) * relit, 0.85); return; }
    o[0] = WEYE[0] - 0.12 + G1[i] * r; o[1] = WEYE[1] + 0.05 + G2[i] * r; o[2] = WEYE[2] + G3[i] * r; setC(o, WHITE, (0.55 + 0.3 * aw + 0.3 * fillW(t, 0)) * relit, 1.05); return;
  }
  if (i < 12300) {       // 看见的那些点；看懂了，连成一张图
    const k = (i - 10300) % WNN, P = WNODE[k], s = wSee(t), g = wGet(t), r = 0.05 + 0.03 * g;
    o[0] = P[0] + G1[i] * r; o[1] = P[1] + G2[i] * r; o[2] = P[2] + G3[i] * r;
    setC(o, g > 0.5 ? BGOLD : GOLD, (0.08 + 0.3 * s + 0.15 * g + 0.4 * fillW(t, 1)) * chainFade, 0.85); return;
  }
  if (i < 14300) {       // 往哪儿走：一条路，三个岔，拿主意
    const j = i - 12300, f = wFar(t), pk = wPick(t), u = S1[i];
    if (j < 700) { along(o, WPATH0[0], WPATH0[1], WPATH0[2], WPATH1[0], WPATH1[1], WPATH1[2], u * f, 0.1); jit(o, i, 0.012); setC(o, BGOLD, (0.3 + 0.4 * fillW(t, 2)) * (u <= 1 ? 1 : 0) * chainFade * (f > 0 ? 1 : 0), 0.8); return; }
    const b = j % 3, B = WBR[b], me = b === WCH; along(o, WPATH1[0], WPATH1[1], WPATH1[2], B[0], B[1], B[2], u * f, 0.05); jit(o, i, 0.012);
    if (j > 1800 && me) { o[0] = B[0] + G1[i] * 0.07; o[1] = B[1] + G2[i] * 0.07; o[2] = B[2] + G3[i] * 0.07; setC(o, WHITE, (0.6 * pk + 0.5 * fillW(t, 3)) * chainFade, 1); return; }
    setC(o, me ? BGOLD : GOLD, (me ? 0.2 + 0.4 * pk : 0.2 * (1 - 0.6 * pk)) * (f > 0 ? 1 : 0) * chainFade + (me ? 0.35 * fillW(t, 3) : 0), 0.8); return;
  }
  if (i < 15300) {       // 它递过来的答案；它想把那一点光拉走，拉不动
    const j = i - 14300;
    if (j < 400) {
      const u = E.inOut(clamp((t - bar(58) - 0.1) / 0.9)), vis = sstep(bar(58), bar(58) + 0.2, t) * (1 - sstep(bar(60) + 1.2, bar(61), t));
      const P = [lerp(WC[0] - 1.0, WHAND[0] + 0.25, u), lerp(WC[1] - 0.2, WHAND[1] - 0.1, u) + 0.6 * Math.sin(Math.PI * u), lerp(WC[2], WHAND[2] + 0.2, u)];
      if (S2[i] < 0.4) { rectPt(S1[i], P[0], P[1], 0.6, 0.44, o); o[2] = P[2]; } else glyphPt(950, i, o, P[0], P[1], P[2], 0.34);
      setC(o, SIL, 0.58 * vis, 0.9); return;
    }
    const pullT = j < 700 ? bar(59) + 0.1 : bar(60) + 0.1, ph = clamp((t - pullT - S1[i] * 0.08) / 1.3);
    const reach = ph < 0.55 ? ph / 0.55 : 1, back = ph < 0.55 ? 0 : (ph - 0.55) / 0.45;
    along(o, WC[0] - 0.9, WC[1], WC[2], WEYE[0] + 0.35, WEYE[1] + 0.1, WEYE[2], S2[i] * E.out(reach) * (1 - E.in2(back) * 0.9), j < 700 ? 0.35 : -0.25); jit(o, i, 0.02);
    o[0] += DIR[i * 3] * back * 0.6; o[1] += DIR[i * 3 + 1] * back * 0.6; o[2] += DIR[i * 3 + 2] * back * 0.4;
    setC(o, S3[i] < 0.3 ? WHITE : SIL, 0.6 * (ph > 0 && ph < 1 ? 1 : 0) * (1 - 0.7 * back), 0.9); return;
  }
  if (i < 18300) {       // 你，还在往下写：新的字一格一格出来
    const k = ((i - 15300) / 375) | 0, tk = k < 4 ? bar(63, k) + 0.12 : bar(64, k - 4) + 0.12, q = E.out(clamp((t - tk) / 0.3)), P = WCELL(k);
    glyphPt(1000 + k, i, o, lerp(WHAND[0] + 0.2, P[0], q), lerp(WHAND[1], P[1], q), lerp(WHAND[2], P[2], q), 0.5 * (0.5 + 0.5 * q));
    setC(o, k % 3 === 0 ? WHITE : BGOLD, 0.42 * q * (1 + 0.8 * Math.exp(-Math.max(0, t - tk) * 4)), 0.9); return;
  }
  if (i < 19300) {       // 一粒光把整段走一遍：眼 → 那张图 → 路 → 选定的那一岔
    const ph = clamp((t - bar(57) - 0.1 - S1[i] * 0.15) / 1.9), P = [WEYE, WNODE[5], WNODE[12], WPATH0, WPATH1, WBR[WCH]], s = ph * 5, k = Math.min(4, s | 0), w = s - k;
    along(o, P[k][0], P[k][1], P[k][2], P[k + 1][0], P[k + 1][1], P[k + 1][2], w, 0.1); jit(o, i, 0.03);
    setC(o, WHITE, 0.6 * (ph > 0 && ph < 1 ? 1 : 0), 0.9); return;
  }
  starAt(i, t, o, 0.8);
}
// ---------------------------------------------------------------- 9 收尾：它和全人类；你，写自己的那一句
const FNC = [0, 1.9, -3.2], FNP = [-2.7, FL, 2.0], FNS = 0.6, FNHAND = [FNP[0] + 0.45, FL + 2.0 * FNS, FNP[2] + 0.1];
const FCELL = (k) => [-1.75 + k * 0.6, -1.15 + 0.06 * Math.sin(k * 1.7), 2.1];
function F_final(i, t, o) {
  if (i < PN0) { coreAt(i, t, o, FNC[0], FNC[1], FNC[2], 1.0); return; }
  if (i < PN1) { figFace(i, t, o, FNS, FNP[0], FL, FNP[2], 0.55); setBase(o, i, 0.32, 1); mixC(o, IVORY, 0.3); return; }
  if (i < 17400) { const j = i - PN1, f = (j / HUPF) | 0, m = j % HUPF; huFig(i, t, o, f, m, 4.4, 0.13); toHu(o, t, FNC); setC(o, IVORY, 0.17, 0.8); return; }
  if (i < 19400) {
    const k = ((i - 17400) / 250) | 0, tk = bar(70, k) + 0.1, q = E.out(clamp((t - tk) / 0.3)), P = FCELL(k);
    glyphPt(1100 + k, i, o, lerp(FNHAND[0] + 0.2, P[0], q), lerp(FNHAND[1], P[1], q), lerp(FNHAND[2], P[2], q), 0.48 * (0.5 + 0.5 * q));
    setC(o, k === 7 ? WHITE : BGOLD, 0.45 * q * (1 + 0.8 * Math.exp(-Math.max(0, t - tk) * 4)), 0.9); return;
  }
  const f = (i - 19400) % HUNF, b = f * 9, u = frac(S1[i] + t * 0.35 + f * 0.37);
  o[0] = HUN[b] * lerp(4.0, 1.1, u); o[1] = HUN[b + 1] * lerp(4.0, 1.1, u); o[2] = HUN[b + 2] * lerp(4.0, 1.1, u); toHu(o, t, FNC);
  setC(o, BGOLD, 0.2 * Math.sin(Math.PI * u), 0.75);
}

function F_titleRing(i, t, o) {
  const th = S1[i] * TAU + 0.22 * (t - bar(3)), r = 3.9 + G1[i] * 0.16 + (S2[i] < 0.18 ? G2[i] * 0.55 : 0);
  o[0] = Math.cos(th) * r; o[1] = G3[i] * 0.05; o[2] = Math.sin(th) * r; rotX(o, -1.32); o[1] -= 0.15;
  setBase(o, i, 0.2 + 0.12 * Math.sin(th * 3 + t), 1);
}
function F_seed(i, t, o) {
  const h = heart(t);
  if (i < 700) { const r = 0.05 * (1 + 1.3 * h); o[0] = G1[i] * r; o[1] = G2[i] * r; o[2] = G3[i] * r; setC(o, i % 3 === 0 ? WHITE : BGOLD, 0.5 + 0.5 * h, 1); return; }
  if (i < 1100) { const r = 0.32 + 0.35 * S2[i] + 0.12 * h, a = S1[i] * TAU + t * (0.6 + S3[i]); o[0] = Math.cos(a) * r; o[1] = Math.sin(a) * r * 0.9; o[2] = G3[i] * 0.1; setC(o, GOLD, 0.16 + 0.25 * h, 0.8); return; }
  o[0] = G1[i] * 0.03; o[1] = G2[i] * 0.03; o[2] = G3[i] * 0.03; setC(o, GOLD, 0, 1);
}

const FORMS = [
  { t: 0, f: F_seed, md: 0 },
  { t: 0.75, f: F_hookA, md: 0.6, st: 0.2, ease: E.out },
  { t: bar(0), f: F_hookB, md: 1.0, st: 0.55, ease: E.inOut },
  { t: bar(1), f: F_hookC, md: 0.9, st: 0.35, ease: E.inOut },
  { t: bar(3), f: F_titleRing, md: 1.1, st: 0.45, ease: E.inOut },
  { t: bar(4), f: F_tool, md: 0.8, st: 0.3, ease: E.inOut },
  { t: bar(5), f: F_talk, md: 0.9, st: 0.3, ease: E.inOut },
  { t: bar(7), f: burstAt(bar(7)), md: 1.1, st: 0.12, ease: E.expo },
  { t: bar(8), f: F_corpus, md: 1.4, st: 0.5, ease: E.inOut },
  { t: bar(10), f: F_predict, md: 1.0, st: 0.35, ease: E.inOut },
  { t: bar(12), f: F_parallel, md: 1.1, st: 0.4, ease: E.inOut },
  { t: bar(14) - 0.75, f: F_extern, md: 0.55, st: 0.15, ease: E.inOut },
  { t: bar(17), f: F_room, md: 1.3, st: 0.45, ease: E.inOut },
  { t: bar(27) + 0.3, f: F_souls, md: 1.0, st: 0.3, ease: E.inOut },
  { t: bar(35), f: F_legend, md: 1.3, st: 0.45, ease: E.inOut },
  { t: bar(40), f: F_ask, md: 1.2, st: 0.4, ease: E.inOut },
  { t: bar(43), f: F_humanity, md: 0.9, st: 0.35, ease: E.out },
  { t: bar(49), f: F_tasks, md: 1.2, st: 0.4, ease: E.inOut },
  { t: bar(51), f: F_wisdom, md: 1.3, st: 0.45, ease: E.inOut },
  { t: bar(65), f: F_final, md: 1.4, st: 0.5, ease: E.inOut },
  { t: bar(72), f: F_seed, md: 1.5, st: 0.55, ease: E.inOut },
];

// ---------------------------------------------------------------- camera
// [t, pos, look, fov, ease-to-next]
const CAM = [
  [0.0, [0, 0, 7.2], [0, 0, 0], 38, 'sine'],
  [0.8, [-1.2, -0.5, 5.6], [-0.7, 1.1, -6], 46, 'sine'],
  [bar(0) - 0.1, [0.4, 1.2, 12.0], [0, 1.6, -6], 46, 'expo'],
  [bar(0) + 0.9, [0, 0.4, 9.8], [-0.4, 0.6, 0], 42, 'sine'],
  [bar(1) - 0.1, [0.2, 0.5, 9.4], [-0.4, 0.6, 0], 42, 'inOut'],
  [bar(1) + 0.9, [0, 0.6, 10.6], [0, 0.4, 0], 42, 'sine'],
  [bar(3) - 0.35, [0.3, 0.5, 10.0], [0, 0.3, 0], 42, 'expo'],
  [bar(3) + 0.7, [0, 0.1, 10.8], [0, 0, 0], 38, 'sine'],
  [bar(4) - 0.05, [0, 0.3, 9.6], [0, -0.3, 0], 38, 'inOut'],
  [bar(4) + 1.0, [-0.6, 0.9, 8.2], [0, 0.35, 0], 40, 'sine'],
  [bar(5) - 0.1, [0.5, 0.7, 7.6], [0, 0.35, 0], 40, 'inOut'],
  [bar(5) + 0.9, [0, 0.5, 9.2], [-0.4, 0.2, 0], 42, 'sine'],
  [bar(6) - 0.05, [0.2, 0.5, 8.8], [-0.2, 0.3, 0], 42, 'inOut'],
  [bar(6) + 1.0, [1.4, 0.8, 4.6], [1.9, 0.75, -0.4], 42, 'in'],
  [bar(7) - 0.06, [1.85, 0.78, 1.0], [1.9, 0.75, -0.4], 44, 'expo'],
  [bar(7) + 1.0, [0, 0.6, 13.5], [0, 0.6, 0], 48, 'sine'],
  [bar(8) + 0.6, [0, 1.0, 13.0], [0, 0.9, 0], 42, 'sine'],
  [bar(9) + 0.3, [0.8, 1.5, 14.0], [0, 1.0, -1], 44, 'inOut'],
  [bar(10) - 0.05, [0.6, 1.4, 14.2], [0, 1.0, -1], 44, 'inOut'],
  [bar(10) + 0.8, [0.6, 0.6, 8.6], [0.9, 0.4, 0], 42, 'sine'],
  [bar(12) - 0.1, [1.6, 0.5, 7.8], [1.3, 0.3, 0], 42, 'inOut'],
  [bar(12) + 0.9, [0, 0.9, 11.2], [0, 0.5, 0], 42, 'sine'],
  [bar(14) - 0.75, [0.2, 0.8, 11.0], [0, 0.4, 0], 42, 'inOut'],
  [bar(14) + 0.3, [-0.4, 0.5, 11.2], [-0.6, 0.1, 0], 42, 'sine'],
  [bar(15) - 0.1, [-0.2, 0.6, 11.4], [-0.3, 0.2, 0], 42, 'inOut'],
  [bar(15) + 1.2, [0.8, 1.0, 13.6], [0.4, 0.4, 0], 42, 'sine'],
  [bar(17) - 0.05, [0.6, 1.0, 13.0], [0.4, 0.4, 0], 42, 'inOut'],
  [bar(17) + 1.0, [0.2, 1.1, 10.6], [-0.4, -0.2, 0], 42, 'sine'],
  [bar(19), [-0.6, 0.8, 9.6], [-0.9, -0.3, 0], 42, 'sine'],
  [bar(20), [0.3, 0.6, 8.2], [-0.4, -0.6, -0.2], 42, 'sine'],
  [bar(21), [-1.2, 0.7, 8.8], [-1.3, -0.5, 0], 42, 'sine'],
  [bar(22) - 0.1, [-0.6, 0.9, 9.2], [-0.6, -0.4, 0], 42, 'inOut'],
  [bar(22) + 0.8, [0.6, 1.6, 8.6], [0.6, 0.9, 0], 42, 'sine'],
  [bar(23) + 0.8, [0.9, 1.5, 8.2], [0.8, 0.9, 0], 42, 'sine'],
  [bar(25) - 0.1, [1.0, 1.0, 7.4], [0.8, 0.0, 0], 42, 'inOut'],
  [bar(25) + 0.8, [1.8, 0.3, 5.6], [1.3, -0.6, 0], 42, 'sine'],
  [bar(27) + 0.2, [1.4, 0.4, 6.0], [1.1, -0.6, 0], 42, 'inOut'],
  [bar(27) + 1.6, [0, 0.3, 11.0], [0, 0.1, 0], 42, 'sine'],
  [bar(28) + 1.4, [0, 0.2, 10.6], [0, 0.0, 0], 42, 'sine'],
  [bar(29) + 0.6, [2.0, 0.3, 8.2], [2.8, -0.6, 0], 42, 'sine'],
  [bar(31) + 0.5, [2.2, 1.0, 8.0], [3.0, 0.4, 0], 42, 'sine'],
  [bar(33) - 0.1, [0.6, 1.3, 11.0], [0.2, 0.9, 0], 42, 'inOut'],
  [bar(33) + 1.0, [0, 1.6, 12.2], [0, 1.1, 0], 42, 'sine'],
  [bar(35) - 0.05, [0, 1.5, 12.0], [0, 1.1, 0], 42, 'inOut'],
  [bar(35) + 1.0, [0, 1.5, 12.2], [0, 1.5, 0], 42, 'sine'],
  [bar(37), [0.8, 0.6, 9.8], [0.0, 0.2, 0.5], 42, 'sine'],
  [bar(38) + 0.3, [0, 1.2, 11.4], [0, 1.0, 0], 42, 'sine'],
  [bar(39) + 0.4, [-0.5, 1.4, 12.0], [-0.5, 1.0, 0], 42, 'sine'],
  [bar(40) - 0.05, [-0.4, 1.3, 11.6], [-0.4, 1.0, 0], 42, 'inOut'],
  [bar(40) + 1.0, [0, 0.4, 10.4], [0, 0.9, -0.5], 42, 'sine'],
  [bar(41) + 0.5, [-1.0, 0.8, 11.8], [0, 1.6, -2.0], 42, 'sine'],
  [bar(42), [0.2, 1.4, 7.0], [0, 2.8, -1.5], 42, 'in'],
  [bar(43) - 0.06, [0, 3.6, 0.6], [0, 3.7, -1.5], 42, 'expo'],
  [bar(43) + 1.0, [0, 1.2, 16.0], [0, 0.6, -1], 46, 'sine'],
  [bar(45), [-1.6, 2.0, 15.0], [0, 0.6, -1], 44, 'sine'],
  [bar(47), [1.6, 0.6, 14.4], [0, 0.6, -1], 44, 'sine'],
  [bar(48) - 0.1, [2.0, 0.4, 13.0], [0.4, 0.5, -1], 44, 'inOut'],
  [bar(48) + 0.9, [3.6, 0.2, 9.8], [1.2, 0.3, -0.5], 44, 'sine'],
  [bar(49) - 0.05, [3.4, 0.2, 9.4], [1.2, 0.3, -0.5], 44, 'inOut'],
  [bar(49) + 1.1, [0.2, 0.6, 10.6], [-0.2, 0.3, 0], 42, 'sine'],
  [bar(51) - 0.05, [0.0, 0.6, 10.8], [-0.2, 0.3, 0], 42, 'inOut'],
  [bar(51) + 1.0, [1.0, 0.8, 11.4], [1.0, 0.4, 0], 42, 'sine'],
  [bar(53), [-1.2, 0.8, 8.4], [-1.6, 0.5, 0], 42, 'sine'],
  [bar(55) - 0.1, [-0.4, 1.0, 9.2], [0.2, 0.7, 0], 42, 'inOut'],
  [bar(56) + 1.6, [0.8, 0.8, 9.6], [1.0, 0.4, 0], 42, 'sine'],
  [bar(58), [0.2, 0.8, 10.6], [0.3, 0.4, 0], 42, 'sine'],
  [bar(60), [-0.6, 0.9, 9.6], [-0.4, 0.5, 0], 42, 'sine'],
  [bar(61) + 0.2, [-0.2, 0.7, 10.4], [0, 0.4, 0], 42, 'sine'],
  [bar(62) + 1.2, [0.4, 0.55, 12.0], [0.4, 0.55, 0], 42, 'sine'],
  [bar(63) - 0.05, [0.3, 0.5, 11.8], [0.3, 0.45, 0], 42, 'inOut'],
  [bar(63) + 1.0, [-0.4, 0.8, 11.0], [-0.3, 0.6, 0], 42, 'sine'],
  [bar(65) - 0.1, [-0.2, 0.8, 11.2], [-0.2, 0.6, 0], 42, 'inOut'],
  [bar(65) + 1.2, [0, 1.0, 13.0], [0, 1.2, -2], 42, 'sine'],
  [bar(66), [0, 2.6, 13.6], [0, 1.5, -2], 42, 'sine'],
  [bar(70) - 0.1, [0.4, 2.5, 13.2], [0, 1.4, -2], 42, 'inOut'],
  [bar(70) + 1.2, [1.0, 0.7, 9.6], [1.25, 0.3, 0.5], 42, 'sine'],
  [bar(72) - 0.1, [1.1, 0.6, 9.2], [1.35, 0.3, 0.5], 42, 'inOut'],
  [bar(73) - 0.1, [0, 0, 7.0], [0, 0, 0], 40, 'sine'],
  [DUR, [0, 0, 5.8], [0, 0, 0], 38, 'sine'],
];

// ---------------------------------------------------------------- 线：字墙、权重格子、人类那一圈、智慧那一串
const WSEG = [];
for (const far of [0, 1]) for (let p = 0; p < WCOL * WROW; p++) {
  const P = wallPage(p, far), yaw = Math.atan(0.07 * P[0] / (far ? 1.7 : 1)), c = Math.cos(yaw), s = Math.sin(yaw), k = far ? 1.7 : 1;
  for (let l = 0; l < PGNL; l++) {
    const lf = (l === PGNL - 1 || hsh(p, l) < 0.15) ? 0.55 : 1, y = P[1] + (PGH / 2 - (l + 0.5) * (PGH / PGNL)) * k;
    for (let w = 0; w < 5; w++) { const u0 = (w / 5) * lf, u1 = ((w + 0.62 + 0.3 * hsh(p + l, w)) / 5) * lf, x0 = (-PGW / 2 + u0 * PGW) * k, x1 = (-PGW / 2 + u1 * PGW) * k; WSEG.push(P[0] + x0 * c, y, P[2] - x0 * s, P[0] + x1 * c, y, P[2] - x1 * s, far); }
  }
}
function buildLines(t) {
  nseg = 0;
  const win = (s, e, fi = 0.4, fo = 0.4) => clamp((t - s) / fi) * (1 - clamp((t - (e - fo)) / fo));
  // 字墙
  let w = win(0.5, bar(0) + 0.7, 0.6, 0.8);
  if (w > 0.001) for (let k = 0; k < WSEG.length; k += 7) { const far = WSEG[k + 6]; seg(WSEG[k], WSEG[k + 1], WSEG[k + 2], WSEG[k + 3], WSEG[k + 4], WSEG[k + 5], BGOLD, (far ? 0.13 : 0.3) * w); }
  // 权重格子
  w = win(bar(28) + 0.3, bar(35) - 0.2, 0.8, 0.8) * (0.4 + 0.6 * sstep(bar(31), bar(31) + 0.4, t));
  if (w > 0.001) {
    const s = 0.56 / 3;
    for (let a = 0; a < LAT; a++) for (let b = 0; b < LAT; b++) for (let c = 0; c < LAT; c++) for (let d = 0; d < 3; d++) {
      const a2 = a + (d === 0), b2 = b + (d === 1), c2 = c + (d === 2); if (a2 >= LAT || b2 >= LAT || c2 >= LAT) continue;
      _a[0] = (a - 3) * s; _a[1] = (b - 3) * s; _a[2] = (c - 3) * s; _b[0] = (a2 - 3) * s; _b[1] = (b2 - 3) * s; _b[2] = (c2 - 3) * s;
      rotY(_a, t * 0.22); rotX(_a, 0.3); rotY(_b, t * 0.22); rotX(_b, 0.3);
      seg(_a[0] + AIX, _a[1] + FL + 1.75, _a[2] + AIZ, _b[0] + AIX, _b[1] + FL + 1.75, _b[2] + AIZ, BGOLD, 0.05 * w);
    }
  }
  // 全人类：每个人一根线，连到它；你一问，一圈一圈亮过去
  w = win(bar(43) + 0.3, bar(49) + 0.6, 1.0, 0.7);
  if (w > 0.001) {
    for (let f = 0; f < HUNF; f++) {
      const b = f * 9; _a[0] = HUN[b] * (HUR - 0.7); _a[1] = HUN[b + 1] * (HUR - 0.7); _a[2] = HUN[b + 2] * (HUR - 0.7); toHu(_a, t, HUC);
      _b[0] = HUN[b] * 1.3; _b[1] = HUN[b + 1] * 1.3; _b[2] = HUN[b + 2] * 1.3; toHu(_b, t, HUC);
      const d = t - bar(48) - 0.35 - 0.6 * (0.5 + 0.5 * HUN[b]), wave = d > 0 && d < 1.2 ? Math.exp(-d * 3) : 0;
      const bias = huBias(f) ? sstep(bar(47) - 0.1, bar(47) + 0.4, t) * (1 - sstep(bar(48) + 0.5, bar(49), t)) : 0;
      seg(_b[0], _b[1], _b[2], _a[0], _a[1], _a[2], bias > 0.3 ? WARN : BGOLD, (0.09 + 0.45 * wave + 0.08 * bias) * w);
    }
    const yq = win(bar(48) - 0.1, bar(49) + 0.2, 0.3, 0.4); if (yq > 0) seg(YOUH[0], YOUH[1], YOUH[2], HUC[0], HUC[1], HUC[2] + 1.0, BGOLD, 0.35 * yq * w, SIL, 0.2 * yq * w);
  }
  // 智慧：看见（眼睛到点），看懂（点连成图），平视（一条水平线）
  w = win(bar(55) - 0.05, bar(65) + 0.3, 0.3, 0.6);
  if (w > 0.001) {
    const s = wSee(t) * (1 - sstep(bar(55) + 1.2, bar(56) + 0.4, t)), g = wGet(t), cf = 1 - 0.7 * sstep(bar(62) - 0.1, bar(62) + 0.6, t);
    if (s > 0.01) for (let k = 0; k < WNN; k += 2) { const P = WNODE[k]; seg(WEYE[0], WEYE[1], WEYE[2], P[0], P[1], P[2], BGOLD, 0.16 * s * w, GOLD, 0.04 * s * w); }
    for (const [a, b] of WEDGE) { const ga = clamp(g * 1.6 - hsh(a + b, 3) * 0.6); if (ga > 0) seg(WNODE[a][0], WNODE[a][1], WNODE[a][2], WNODE[b][0], WNODE[b][1], WNODE[b][2], BGOLD, (0.3 * ga + 0.4 * fillW(t, 1)) * cf * w); }
    const lv = win(bar(62) + 0.4, bar(64) + 0.2, 0.6, 0.5); if (lv > 0) { const R = WCR(t); seg(WEYE[0] + 0.2, WEYE[1], WEYE[2], WC[0] + (R - 0.9) * 0.6 - R * 1.05, WC[1], WC[2] - (R - 0.9) * 0.8, WHITE, 0.75 * lv, BGOLD, 0.5 * lv); }
    if (fillW(t, 0) > 0.01) for (let k = 0; k < WNN; k += 2) { const P = WNODE[k]; seg(WEYE[0], WEYE[1], WEYE[2], P[0], P[1], P[2], BGOLD, 0.25 * fillW(t, 0)); }
  }
  lgeo.setDrawRange(0, nseg * 2); lgeo.attributes.position.needsUpdate = true; lgeo.attributes.color.needsUpdate = true;
}

const _v = new THREE.Vector3();
function project(x, y, z) { _v.set(x, y, z).project(camera); return [(_v.x + 1) * 960, (1 - _v.y) * 540, _v.z]; }
function anchor(name, t) {
  if (name === 'hum') return project(HUMP[0], FL + HEADY * HUS + 0.3, HUMP[2]);
  if (name === 'god') return project(GODHALO[0], GODHALO[1] + 0.62, GODHALO[2]);
  if (name.startsWith('ext')) { const j = +name.slice(3); return project(EXO[j][0], EXO[j][1] + 1.22, EXO[j][2]); }
  if (name.startsWith('soul')) {
    const j = +name.slice(4);
    if (j === 0) return project(SHP[0] - 0.42, FL + 2.45 * SHS, SHP[2]);
    if (j === 1) return project(SHP[0] - 0.85, FL + 0.05, SHP[2]);
    if (j === 2) return project(SHP[0] - 0.45, FL + CHESTY * SHS + 0.05, SHP[2]);
    return project(SHP[0] - 0.15, SHH + 2.0, SHP[2]);
  }
  if (name.startsWith('ai')) { const j = +name.slice(2); return project(AIX + [0.95, 0.85, 0.85][j], FL + [0.45, 1.75, 2.85][j], AIZ); }
  if (name.startsWith('task')) { const j = +name.slice(4), D = TSO[j]; return project(D[0] + [-0.45, 0.55, -0.6, 0.3][j], D[1] + [0, 0, 0, 0.1][j], D[2]); }
  if (name.startsWith('wis')) {
    const j = +name.slice(3);
    if (j === 0) return project(WEYE[0] - 0.35, WEYE[1] + 0.1, WEYE[2]);
    if (j === 1) return project(WNC[0], WNC[1] + 0.9, WNC[2]);
    if (j === 2) return project(WPATH1[0] + 0.15, WPATH1[1] - 0.25, WPATH1[2]);
    return project(WBR[WCH][0] + 0.2, WBR[WCH][1], WBR[WCH][2]);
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
    const mn = document.createElement('div'); mn.className = 'main'; el.appendChild(mn); it.spans = spanify(mn, 'AI');
    const en = document.createElement('div'); en.className = 'en'; en.textContent = 'Artificial Intelligence'; el.appendChild(en); it.en = en;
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
    const ALL = 'AIArtificial Intelligence' + TEXT.map((it) => [it.top, it.main, it.text, ...(it.lines || []).map((l) => l.text)].filter(Boolean).join('')).join('') + '0123456789.%';
    await Promise.all([
      document.fonts.load('300 100px "Noto Serif SC"', ALL), document.fonts.load('500 46px "Noto Serif SC"', ALL),
      document.fonts.load('400 100px EBG', '0123456789.%'), document.fonts.load('italic 400 40px EBG', 'Artificial Intelligence'),
    ]);
    await document.fonts.ready;
  } catch (e) { console.warn('font load', e); }
  renderAt(0);
  window.__ready = true;
  // live preview when opened in a browser without the renderer driving it
  if (!navigator.webdriver) { const t0 = performance.now(); const loop = () => { renderAt(((performance.now() - t0) / 1000) % DUR); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
})();
