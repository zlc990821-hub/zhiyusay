// 《生命》 — deterministic particle film. window.renderAt(t) draws the frame at time t (seconds).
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
const rnd = mulberry32(20261019);
const gauss = () => { let u = 0; while (u === 0) u = rnd(); const v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v); };

// ---------------------------------------------------------------- palette (sRGB 0..1)
const GOLD = [0.902, 0.784, 0.549], BGOLD = [0.953, 0.882, 0.714], DGOLD = [0.541, 0.416, 0.235];
const IVORY = [0.933, 0.906, 0.855], WHITE = [1.0, 0.965, 0.9], AMBER = [0.86, 0.62, 0.34], WARN = [0.878, 0.392, 0.298];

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

// ---------------------------------------------------------------- atoms (centres + orbital planes)
function makeAtoms(K, sx, sy, sz) {
  const C = new Float32Array(K * 3), ORB = new Float32Array(K * 3 * 6);
  for (let a = 0; a < K; a++) {
    C[a * 3] = (rnd() * 2 - 1) * sx; C[a * 3 + 1] = (rnd() * 2 - 1) * sy; C[a * 3 + 2] = (rnd() * 2 - 1) * sz;
    for (let m = 0; m < 3; m++) {
      const th = rnd() * Math.PI, ph = rnd() * TAU;
      const nx = Math.sin(th) * Math.cos(ph), ny = Math.cos(th), nz = Math.sin(th) * Math.sin(ph);
      // u = normalize(cross(n, (0.3,1,0.2))) ; v = cross(n,u)
      let ux = ny * 0.2 - nz * 1, uy = nz * 0.3 - nx * 0.2, uz = nx * 1 - ny * 0.3; const ul = Math.hypot(ux, uy, uz) || 1; ux /= ul; uy /= ul; uz /= ul;
      const vx = ny * uz - nz * uy, vy = nz * ux - nx * uz, vz = nx * uy - ny * ux;
      ORB.set([ux, uy, uz, vx, vy, vz], (a * 3 + m) * 6);
    }
  }
  return { K, C, ORB };
}
const ATOMS = makeAtoms(400, 7.5, 4.2, 3.0);
const HATOMS = makeAtoms(520, 0, 0, 0);

// ---------------------------------------------------------------- precomputed structures
// fibonacci sphere
function fib(n) { const P = new Float32Array(n * 3); const g = Math.PI * (3 - Math.sqrt(5)); for (let k = 0; k < n; k++) { const y = 1 - (2 * (k + 0.5)) / n; const r = Math.sqrt(1 - y * y); P[k * 3] = Math.cos(g * k) * r; P[k * 3 + 1] = y; P[k * 3 + 2] = Math.sin(g * k) * r; } return P; }
const NC = 600, CITY = fib(NC);
const NA = 170, ARCS = new Int32Array(NA * 2);
for (let e = 0; e < NA; e++) { const a = (rnd() * NC) | 0; let b = (rnd() * NC) | 0; if (b === a) b = (a + 7) % NC; ARCS[e * 2] = a; ARCS[e * 2 + 1] = b; }
// neural network nodes/edges
const NN = 150, NODE = new Float32Array(NN * 3);
for (let k = 0; k < NN; k++) {
  if (k < 5) { NODE[k * 3] = -4.8 + 2.4 * k; NODE[k * 3 + 1] = 0.35; NODE[k * 3 + 2] = 0; continue; }
  let x, y, z; do { x = rnd() * 2 - 1; y = rnd() * 2 - 1; z = rnd() * 2 - 1; } while (x * x + y * y + z * z > 1);
  NODE[k * 3] = x * 5.2; NODE[k * 3 + 1] = y * 2.5 + 0.2; NODE[k * 3 + 2] = z * 2.0;
}
const EDGES = [];
for (let k = 0; k < NN; k++) {
  const d = []; for (let j = 0; j < NN; j++) if (j !== k) d.push([Math.hypot(NODE[k * 3] - NODE[j * 3], NODE[k * 3 + 1] - NODE[j * 3 + 1], NODE[k * 3 + 2] - NODE[j * 3 + 2]), j]);
  d.sort((a, b) => a[0] - b[0]);
  for (let q = 0; q < 3; q++) { const j = d[q][1]; if (k < j) EDGES.push(k, j); else if (!EDGES.some((v, ix) => ix % 2 === 0 && v === j && EDGES[ix + 1] === k)) EDGES.push(j, k); }
}
const NE = EDGES.length / 2;
// node reveal order: BFS-ish by distance from chain centre
const NODE_ORDER = new Float32Array(NN);
{ const idx = [...Array(NN).keys()].sort((a, b) => Math.hypot(NODE[a * 3], NODE[a * 3 + 1] - 0.35, NODE[a * 3 + 2]) - Math.hypot(NODE[b * 3], NODE[b * 3 + 1] - 0.35, NODE[b * 3 + 2]));
  idx.forEach((k, r) => { NODE_ORDER[k] = k < 5 ? 0 : (r + 1) / NN; }); }
// remember-light order
const REM = 24, REM_OFF = new Float32Array(REM); { const o = [...Array(REM).keys()].sort(() => rnd() - 0.5); o.forEach((k, r) => (REM_OFF[k] = r)); }

// high-dim ball: integrated phase table
const PH_T0 = 10.2, PH_DT = 0.001, PH_N = Math.ceil((17.6 - PH_T0) / PH_DT) + 2, PHT = new Float32Array(PH_N);
const omega = (t) => 1.3 + 46 * E.in(clamp((t - bar(4)) / (bar(7) - bar(4))));
for (let k = 1; k < PH_N; k++) PHT[k] = PHT[k - 1] + omega(PH_T0 + k * PH_DT) * PH_DT;
const PHI = (t) => { if (t <= PH_T0) return omega(PH_T0) * (t - PH_T0); const x = (t - PH_T0) / PH_DT; const k = Math.min(PH_N - 2, x | 0); return lerp(PHT[k], PHT[k + 1], x - k); };

// ---------------------------------------------------------------- beat helpers
const HEART = [];
for (let n = 0; beat(n) < bar(4); n++) HEART.push([beat(n), (n % 4 === 1) ? 1 : 0.45]);
for (let n = 0; bar(73, n) < DUR; n++) HEART.push([bar(73, n), n % 2 === 0 ? 1 : 0.6]);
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
const SOFTFLASH = [bar(0), bar(3), bar(9), bar(11), bar(13), bar(15), bar(23), bar(29), bar(33), bar(35), bar(51), bar(53), bar(54), bar(56), bar(57), bar(65), bar(67), bar(73)];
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

function atomPos(A, i, t, o, drift, nucR, orbR, orbS) {
  const a = i % A.K, j = (i / A.K) | 0;
  let cx = A.C[a * 3], cy = A.C[a * 3 + 1], cz = A.C[a * 3 + 2];
  cx += drift * Math.sin(t * 0.43 + a * 1.7); cy += drift * Math.sin(t * 0.37 + a * 2.3); cz += drift * Math.cos(t * 0.31 + a * 0.9);
  if (j < 6) { o[0] = cx + G1[i] * nucR; o[1] = cy + G2[i] * nucR; o[2] = cz + G3[i] * nucR; return 0; }
  const m = j % 3, r = orbR * (1 + 0.45 * m), ang = (orbS + 0.9 * m) * t + j * 2.39996 + a;
  const b = (a * 3 + m) * 6, c = Math.cos(ang) * r, s = Math.sin(ang) * r;
  o[0] = cx + A.ORB[b] * c + A.ORB[b + 3] * s; o[1] = cy + A.ORB[b + 1] * c + A.ORB[b + 4] * s; o[2] = cz + A.ORB[b + 2] * c + A.ORB[b + 5] * s;
  return 1;
}
function humanAt(i, t, o, k = i) {
  const sw = 0.13 * Math.sin(t * 0.33), br = 1 + 0.012 * Math.sin(t * 2.1);
  o[0] = HUM[k * 3] * br; o[1] = HUM[k * 3 + 1]; o[2] = HUM[k * 3 + 2] * br; rotY(o, sw);
  o[0] += 0.006 * Math.sin(t * 3 + S1[i] * 40); o[1] += 0.006 * Math.cos(t * 2.7 + S2[i] * 40);
}

// ---------------------------------------------------------------- formations: f(i, t, o) -> o = [x,y,z, r,g,b, a, size]
function F_seed(i, t, o) {
  const h = heart(t);
  if (i < 700) { const r = 0.05 * (1 + 1.3 * h); o[0] = G1[i] * r; o[1] = G2[i] * r; o[2] = G3[i] * r; setC(o, i % 3 === 0 ? WHITE : BGOLD, 0.5 + 0.5 * h, 1); return; }
  if (i < 1100) { const r = 0.32 + 0.35 * S2[i] + 0.12 * h, a = S1[i] * TAU + t * (0.6 + S3[i]); o[0] = Math.cos(a) * r; o[1] = Math.sin(a) * r * 0.9; o[2] = G3[i] * 0.1; setC(o, GOLD, 0.16 + 0.25 * h, 0.8); return; }
  o[0] = G1[i] * 0.03; o[1] = G2[i] * 0.03; o[2] = G3[i] * 0.03; setC(o, GOLD, 0, 1);
}
function F_human(i, t, o) {
  humanAt(i, t, o);
  setBase(o, i, 0.27 * (0.78 + 0.22 * Math.sin(t * 2 + S3[i] * 30)), 1);
}
function F_humanAtoms(i, t, o) {
  const a = i % HATOMS.K, j = (i / HATOMS.K) | 0, k = (a * 37) % N;
  humanAt(k, t, o, k);
  const cx = o[0], cy = o[1], cz = o[2];
  if (j < 5) { o[0] = cx + G1[i] * 0.012; o[1] = cy + G2[i] * 0.012; o[2] = cz + G3[i] * 0.012; setC(o, BGOLD, 0.5, 0.7); return; }
  const m = j % 3, r = 0.04 * (1 + 0.5 * m), ang = (3.2 + m) * t + j * 2.39996 + a, b = (a * 3 + m) * 6;
  const c = Math.cos(ang) * r, s = Math.sin(ang) * r;
  o[0] = cx + HATOMS.ORB[b] * c + HATOMS.ORB[b + 3] * s; o[1] = cy + HATOMS.ORB[b + 1] * c + HATOMS.ORB[b + 4] * s; o[2] = cz + HATOMS.ORB[b + 2] * c + HATOMS.ORB[b + 5] * s;
  setC(o, GOLD, 0.3, 0.55);
}
function F_titleRing(i, t, o) {
  const th = S1[i] * TAU + 0.22 * (t - bar(3)), r = 3.9 + G1[i] * 0.16 + (S2[i] < 0.18 ? G2[i] * 0.55 : 0);
  o[0] = Math.cos(th) * r; o[1] = G3[i] * 0.05; o[2] = Math.sin(th) * r; rotX(o, -1.32); o[1] -= 0.15;
  setBase(o, i, 0.2 + 0.12 * Math.sin(th * 3 + t), 1);
}
function F_hdball(i, t, o) {
  const spread = 1.45 * E.inOut(clamp((t - bar(5)) / (bar(6, 2) - bar(5))));
  const Ttr = 0.07 + 0.33 * E.in2(clamp((t - bar(4)) / (bar(7) - bar(4))));
  const age = S1[i] * Ttr, tau = t - age, lon = PHI(tau);
  const lat = (S2[i] * 2 - 1) * spread;
  const R = 1.75 * (1 - 0.3 * E.in(clamp((t - (bar(7) - 0.55)) / 0.55)));
  const vib = 1 + 0.03 * Math.sin(tau * 31 + S3[i]) * clamp((t - bar(5)) / 4);
  const ball = 0.11 * (1 - spread / 1.45 * 0.85);
  o[0] = R * vib * Math.cos(lat) * Math.cos(lon) + G1[i] * ball; o[1] = R * vib * Math.sin(lat) + G2[i] * ball; o[2] = R * vib * Math.cos(lat) * Math.sin(lon) + G3[i] * ball;
  rotZ(o, 0.38); rotX(o, 0.22 + 0.1 * Math.sin(t * 0.5));
  const fade = Math.pow(1 - S1[i], 1.6), grow = sstep(bar(4), bar(6, 2), t);
  const vis = S3[i] < 0.05 + 0.95 * grow * grow ? 1 : 0;
  setC(o, S1[i] < 0.04 ? WHITE : BGOLD, vis * (0.3 + 0.7 * grow * grow) * (1 - 0.35 * sstep(bar(7) - 0.5, bar(7) + 0.1, t)) * (0.12 + 0.5 * fade) * (0.75 + 0.25 * Math.sin(lon * 0.5 + S4[i] * 9)), 0.9);
}
function F_burst(i, t, o) {
  const r = (1.6 + 11.5 * Math.pow(S4[i], 0.75)) * (1 + 0.035 * (t - bar(7)));
  o[0] = DIR[i * 3] * r; o[1] = DIR[i * 3 + 1] * r * 0.8; o[2] = DIR[i * 3 + 2] * r; rotY(o, 0.05 * (t - bar(7)));
  const hot = Math.exp(-(t - bar(7)) * 0.9);
  setC(o, S4[i] < 0.3 ? WHITE : BGOLD, 0.3 + 0.12 * hot, 1);
  mixC(o, WHITE, 0.5 * hot);
}
function F_atoms(i, t, o) {
  const k = atomPos(ATOMS, i, t, o, 0.3, 0.035, 0.17, 2.4);
  setC(o, k ? GOLD : BGOLD, k ? 0.36 : 0.55, k ? 0.75 : 1);
}
// S3 diagram: A = i<3000 (outline), B = 3000..5999 (interior), C = outside atoms
const TRI = [[0, 2, 0], [-1.732, -1, 0], [1.732, -1, 0]];
function outsideAtom(i, t, o, jit) {
  atomPos(ATOMS, i, t, o, 0.3 + jit, 0.035, 0.17, 2.4);
  const d = Math.hypot(o[0], o[1]) || 1e-3, nd = 3.1 + d * 0.85; o[0] *= nd / d; o[1] *= nd / d; o[2] *= 0.8;
  setC(o, GOLD, 0.2, 0.75);
}
function triPerim(u, o) { const e = Math.min(2, (u * 3) | 0), s = u * 3 - e, A = TRI[e], B = TRI[(e + 1) % 3]; o[0] = lerp(A[0], B[0], s); o[1] = lerp(A[1], B[1], s); o[2] = 0; }
function F_zero(i, t, o) {
  if (i < 3000) { const p = 1 + 0.6 * beatEnv(t); o[0] = G1[i] * 0.045 * p; o[1] = G2[i] * 0.045 * p; o[2] = G3[i] * 0.03; setC(o, i % 4 ? BGOLD : WHITE, 0.07, 1); return; }
  outsideAtom(i, t, o, 0);
}
function F_tri(i, t, o) {
  const t0 = bar(12);
  if (i < 450) { // vertex clusters fly out from centre
    const v = i % 3, p = E.back(clamp((t - t0 - v * 0.12) / 0.5)); const V = TRI[v];
    o[0] = V[0] * p + G1[i] * 0.05; o[1] = V[1] * p + G2[i] * 0.05; o[2] = G3[i] * 0.04; setC(o, BGOLD, 0.35, 1.1); return;
  }
  if (i < 3000) {
    const u = S1[i], e = Math.min(2, (u * 3) | 0), s = u * 3 - e;
    const pe = E.inOut(clamp((t - (t0 + PER * (1 + e))) / (PER * 0.9)));
    const A = TRI[e], B = TRI[(e + 1) % 3], ss = Math.min(s, pe);
    o[0] = lerp(A[0], B[0], ss) + G1[i] * 0.012; o[1] = lerp(A[1], B[1], ss) + G2[i] * 0.012; o[2] = G3[i] * 0.012;
    const head = pe > 0 && pe < 1 && s >= pe ? 1 : 0;
    setC(o, head ? WHITE : GOLD, pe <= 0 ? 0 : head ? 0.06 : 0.3, 0.9); return;
  }
  outsideAtom(i, t, o, 0);
}
function F_cell(i, t, o) {
  const pulse = 1 + 0.015 * Math.sin(t * 2.2) + 0.05 * hitEnv(t) * (t > bar(14) - 0.1 ? 1 : 0);
  if (i < 3000) {
    const ang = Math.PI / 2 + S1[i] * TAU, r = (2.0 + (S2[i] < 0.5 ? -0.045 : 0.045) + G1[i] * 0.006) * pulse;
    o[0] = Math.cos(ang) * r; o[1] = Math.sin(ang) * r; o[2] = G3[i] * 0.02; setC(o, S2[i] < 0.5 ? BGOLD : GOLD, 0.3, 0.9); return;
  }
  if (i < 6000) {
    if (S4[i] < 0.22) { o[0] = G1[i] * 0.2; o[1] = G2[i] * 0.2; o[2] = G3[i] * 0.12; setC(o, BGOLD, 0.3, 0.9); return; }
    const q = (S3[i] * 5) | 0, r = (0.42 + q * 0.27) * pulse, ang = S1[i] * TAU + (0.55 - 0.07 * q) * t * (q % 2 ? 1 : -1);
    o[0] = Math.cos(ang) * r + G1[i] * 0.02; o[1] = Math.sin(ang) * r + G2[i] * 0.02; o[2] = G3[i] * 0.06; setC(o, GOLD, 0.26, 0.8); return;
  }
  outsideAtom(i, t, o, 0.35);
  o[6] = 0.17;
}
const turnover = (t) => 0.22 * t + 0.85 * clamp(t - bar(18), 0, bar(20) - bar(18)) + 0.15 * clamp(t - bar(20), 0, 99);
function torusAt(u, v, rr, o) { const R = 2.3; o[0] = (R + rr * Math.cos(v)) * Math.cos(u); o[2] = (R + rr * Math.cos(v)) * Math.sin(u); o[1] = rr * Math.sin(v); }
function F_vortex(i, t, o) {
  const L = turnover(t), life = frac(S4[i] * 13.1 + L);
  const fast = clamp((t - bar(18)) / 0.3) * (1 - clamp((t - bar(20)) / 0.6));
  if (i % 7 === 0) { // flow-through stream
    const s = frac(S1[i] + 0.07 * t), w = sstep(0.3, 0.42, s) * (1 - sstep(0.58, 0.7, s));
    const lx = lerp(-10, 10, s), ly = G2[i] * 0.5 + 0.4, lz = G3[i] * 0.5;
    torusAt(S2[i] * TAU + s * 3, s * 18 + S3[i] * TAU, 0.85, o);
    o[0] = lerp(lx, o[0], w); o[1] = lerp(ly, o[1], w); o[2] = lerp(lz, o[2], w);
    rotX(o, 0.32);
    setC(o, BGOLD, 0.3 * (1 - Math.pow(Math.abs(s - 0.5) * 2, 6)), 0.9); return;
  }
  const u = S1[i] * TAU + 0.12 * t, v = S2[i] * TAU + 1.05 * t * (0.75 + 0.5 * S3[i]);
  torusAt(u, v, 0.85 * (0.88 + 0.24 * S4[i]), o);
  rotX(o, 0.32);
  const birth = life < 0.07 ? 1 - life / 0.07 : 0;
  setC(o, birth > 0 ? WHITE : GOLD, (0.3 * Math.pow(Math.sin(Math.PI * life), 0.6) + 0.35 * birth * (0.4 + fast)), 0.85);
  if (birth === 0) setBase(o, i, o[6], 0.85);
}
// DNA with replication 1 -> 2 -> 4 -> 8
const DNA_L = 13, DNA_P = 3.0, NR = 46;
const LV_SP = [0, 2.6, 1.55, 0.86], LV_SC = [1, 0.85, 0.6, 0.38];
function helixPt(i, x, lvl, c, rot, o) {
  const sc = LV_SC[lvl], yo = (c - ((1 << lvl) - 1) / 2) * LV_SP[lvl], R = 0.75 * sc;
  const role = S3[i];
  if (role < 0.76) { const ang = (TAU * x) / DNA_P + rot + (role < 0.38 ? 0 : Math.PI) + c * 0.7; o[0] = x; o[1] = yo + Math.cos(ang) * R + G1[i] * 0.02 * sc; o[2] = Math.sin(ang) * R + G2[i] * 0.02; return; }
  const ang = (TAU * x) / DNA_P + rot + c * 0.7, s = S2[i];
  const ax = Math.cos(ang) * R, az = Math.sin(ang) * R;
  o[0] = x; o[1] = yo + lerp(ax, -ax, s); o[2] = lerp(az, -az, s);
}
function F_dna(i, t, o) {
  const role = S3[i];
  const x = role < 0.76 ? -DNA_L / 2 + S1[i] * DNA_L : -DNA_L / 2 + (((S1[i] * NR) | 0) + 0.5) * (DNA_L / NR);
  const rot = 0.6 * t, cp = i % 8, xf = (x + DNA_L / 2) / DNA_L;
  const T1 = bar(27) + 0.15 + xf * 1.5, T2 = bar(28) + xf * 0.25, T3 = bar(28, 2) + xf * 0.25;
  let lvl = 0, p = 0;
  if (t >= T3) { lvl = 3; p = E.expo(clamp((t - T3) / 0.4)); } else if (t >= T2) { lvl = 2; p = E.expo(clamp((t - T2) / 0.4)); } else if (t >= T1) { lvl = 1; p = E.inOut(clamp((t - T1) / 0.6)); }
  helixPt(i, x, lvl, cp >> (3 - lvl), rot, o);
  if (lvl > 0 && p < 1) { const x0 = o[0], y0 = o[1], z0 = o[2]; helixPt(i, x, lvl - 1, cp >> (4 - lvl), rot, o); o[0] = lerp(o[0], x0, p); o[1] = lerp(o[1], y0, p); o[2] = lerp(o[2], z0, p); }
  if (role < 0.76) setC(o, role < 0.38 ? GOLD : BGOLD, 0.34, 0.85);
  else { const k = ((S1[i] * NR) | 0) % 4; setC(o, [BGOLD, IVORY, GOLD, AMBER][k], 0.24, 0.75); }
  if (lvl === 1 && p < 1 && p > 0) { o[6] *= 1 + 1.5 * Math.sin(Math.PI * p); mixC(o, WHITE, 0.6 * Math.sin(Math.PI * p)); }
}
const RING_R = 2.6, RING_TILT = -0.55;
function F_ring(i, t, o) {
  const g = S3[i];
  if (g < 0.55) { const th = S1[i] * TAU + 0.7 * t, r = RING_R + G1[i] * 0.05; o[0] = Math.cos(th) * r; o[1] = Math.sin(th) * r; o[2] = G2[i] * 0.05; rotX(o, RING_TILT); setBase(o, i, 0.32, 0.85); return; }
  if (g < 0.67) {
    const n = (S1[i] * 3) | 0, th = Math.PI / 2 + (n * TAU) / 3, on = clamp((t - (bar(29, n) + 0.2)) / 0.3);
    const pu = 1 + 0.5 * beatEnv(t);
    o[0] = Math.cos(th) * RING_R + G1[i] * 0.1 * pu * on; o[1] = Math.sin(th) * RING_R + G2[i] * 0.1 * pu * on; o[2] = G3[i] * 0.08 * on; rotX(o, RING_TILT);
    setC(o, BGOLD, 0.45 * on, 1); return;
  }
  const life = frac(S2[i] + 0.2 * t + S4[i] * 3), ph = S1[i] * TAU + 0.25 * Math.sin(t * 0.7 + S4[i] * 9);
  const r = lerp(7.8, RING_R + 0.15, E.out(life));
  o[0] = Math.cos(ph) * r; o[1] = Math.sin(ph) * r; o[2] = G2[i] * 1.4 * (1 - life); rotX(o, RING_TILT);
  setC(o, DGOLD, 0.34 * Math.sin(Math.PI * Math.min(1, life * 1.1)) * (1 - sstep(0.8, 1, life)), 0.8);
  mixC(o, GOLD, life);
}
const lidY = (x, W, h) => (Math.abs(x) >= W ? 0 : h * (1 - (x / W) * (x / W)));
function eyeAt(i, t, o, sc, open, alpha) {
  const W = 4.3 * sc, h = 2.25 * sc * open, g = S3[i], pd = 1 + 0.06 * beatEnv(t);
  const rin = 0.78 * sc * pd, rout = 2.05 * sc;
  if (g < 0.58) {
    const th = (((S1[i] * 170) | 0) / 170) * TAU + G1[i] * 0.004 + 0.04 * t, r = lerp(rin, rout, S2[i]);
    const th2 = th + 0.05 * Math.sin((r / sc) * 9 + t);
    o[0] = Math.cos(th2) * r; o[1] = Math.sin(th2) * r; o[2] = -0.04 * sc;
    const hide = Math.abs(o[1]) > lidY(o[0], W, h) ? 0 : 1;
    setC(o, BGOLD, 0.34 * hide * alpha, 0.85); mixC(o, DGOLD, (r - rin) / (rout - rin)); return;
  }
  if (g < 0.66) { const th = S1[i] * TAU, r = rin * 0.95 + G1[i] * 0.012 * sc; o[0] = Math.cos(th) * r; o[1] = Math.sin(th) * r; o[2] = 0; const hide = Math.abs(o[1]) > lidY(o[0], W, h) ? 0 : 1; setC(o, WHITE, 0.4 * hide * alpha, 0.9); return; }
  if (g < 0.9) { const x = (S1[i] * 2 - 1) * W, y = lidY(x, W, h) * (S2[i] < 0.5 ? 1 : -1); o[0] = x; o[1] = y + G1[i] * 0.012 * sc; o[2] = G2[i] * 0.02; setC(o, IVORY, 0.3 * alpha, 0.85); return; }
  o[0] = (S1[i] * 2 - 1) * 7.5 * sc; o[1] = (S2[i] * 2 - 1) * 4.2 * sc; o[2] = G1[i] * 2 * sc; setC(o, DGOLD, 0.13 * alpha, 0.8);
}
function F_eye(i, t, o) { eyeAt(i, t, o, 1, E.out(clamp((t - bar(33) - 0.2) / (PER * 2.5))), 1); }
// three hun / seven po
const PO_Y = [-0.4, -0.05, 0.3, 0.65, 1.0, 1.42, 1.86];
const SKY_Y = 6.2, SKY_R = 0.42;
function F_soul(i, t, o) {
  const T40 = bar(40);
  if (i < 11000) {
    humanAt(i, t, o);
    setBase(o, i, 0.19, 0.9);
    if (t > T40) { const d = E.in2(clamp((t - (T40 + S1[i] * 1.1)) / 2.2)); o[0] += DIR[i * 3] * d * 0.9; o[1] += (DIR[i * 3 + 1] * 0.5 - 0.7) * d; o[2] += DIR[i * 3 + 2] * d * 0.9; o[6] *= 1 - d; }
    return;
  }
  if (i < 12400) {
    const k = ((i - 11000) / 200) | 0, on = clamp((t - (bar(36) + (k * PER) / 2)) / 0.15), off = clamp((t - (T40 + (6 - k) * 0.27)) / 0.25);
    const pu = 1 + 0.6 * heartbeatSoft(t);
    o[0] = G1[i] * 0.065 * pu; o[1] = PO_Y[k] + G2[i] * 0.065 * pu; o[2] = 0.05 + G3[i] * 0.05; rotY(o, 0.13 * Math.sin(t * 0.33));
    setC(o, BGOLD, (0.04 + 0.5 * on) * (1 - off), 1); return;
  }
  if (i < 14800) {
    const on = E.out(clamp((t - bar(37)) / 0.6)), fade = 1 - sstep(bar(42) + 1.0, bar(43) - 0.15, t);
    if (S2[i] < 0.68) { const th = S1[i] * TAU + 0.15 * t, r = 1.55 * on + G1[i] * 0.03; o[0] = Math.cos(th) * r; o[1] = -2.15 + G2[i] * 0.02; o[2] = Math.sin(th) * r; setC(o, GOLD, 0.34 * on * fade, 0.9); return; }
    const h = frac(S3[i] + 0.12 * t), th = S1[i] * TAU, r = 1.55 * on * (1 - 0.25 * h);
    o[0] = Math.cos(th) * r; o[1] = -2.15 + h * 1.4; o[2] = Math.sin(th) * r; setC(o, BGOLD, 0.25 * on * fade * (1 - h), 0.8); return;
  }
  if (i < 15800) {
    const on = E.out(clamp((t - bar(38)) / 0.4)), pu = 1 + 0.4 * beatEnv(t);
    let y = 1.0; const rise = E.inOut(clamp((t - (T40 + 0.2 + S1[i] * 0.5)) / 2.0)); y = lerp(1.0, SKY_Y, rise);
    o[0] = G1[i] * 0.1 * pu * (1 - rise * 0.6); o[1] = y + G2[i] * 0.1 * pu; o[2] = 0.12 + G3[i] * 0.08; if (rise === 0) rotY(o, 0.13 * Math.sin(t * 0.33));
    const gone = 1 - sstep(bar(41) + 0.6, bar(41) + 1.6, t);
    setC(o, i % 3 ? BGOLD : WHITE, 0.5 * on * gone, 1); return;
  }
  if (i < 17800) {
    const on = clamp((t - bar(39)) / (PER * 1.2)), gone = 1 - sstep(bar(41) + 0.6, bar(41) + 1.7, t);
    if (S2[i] < 0.4) { const y = 2.25 + S1[i] * (SKY_Y - SKY_R - 2.25); const vis = (y - 2.25) / (SKY_Y - SKY_R - 2.25) <= on ? 1 : 0; o[0] = 0.02 * Math.sin(y * 3 + t) + G1[i] * 0.01; o[1] = y; o[2] = G2[i] * 0.01; setC(o, BGOLD, 0.3 * vis * gone, 0.8); return; }
    const so = sstep(0.85, 1, on); o[0] = DIR[i * 3] * SKY_R; o[1] = SKY_Y + DIR[i * 3 + 1] * SKY_R; o[2] = DIR[i * 3 + 2] * SKY_R; rotY(o, 0.4 * t);
    setC(o, BGOLD, 0.32 * so * gone, 0.9); return;
  }
  // remember lights
  const c = (i - 17800) % REM, ang = (c / REM) * TAU + 0.3, on = clamp((t - (bar(41) + c * 0.05)) / 0.3), off = clamp((t - (bar(42) + REM_OFF[c] * 0.065)) / 0.25);
  const cx = Math.cos(ang) * 4.6, cz = Math.sin(ang) * 4.6, cy = -1.55 + 0.25 * Math.sin(c * 2.1);
  o[0] = cx + G1[i] * 0.06; o[1] = cy + G2[i] * 0.06; o[2] = cz + G3[i] * 0.06; setC(o, BGOLD, 0.5 * on * (1 - off), 0.9);
}
function heartbeatSoft(t) { const d = t - beat(Math.floor((t - B0) / PER)); return Math.exp(-d * 9) + 0.5 * Math.exp(-Math.max(0, d - 0.19) * 10) * (d > 0.19 ? 1 : 0); }
// self triangle in the flood
const TRI2 = [[0, 1.8, 0], [-1.516, -0.825, 0], [1.516, -0.825, 0]], CYL = 2.35;
const floodSpeedInt = (t) => { // integral of speed factor (1 until bar51, ramps to .22 by bar53)
  const a = bar(43), b = bar(51), c = bar(53);
  if (t < b) return t - a; const d = Math.min(t, c) - b, k = (c - b); let s = b - a + d - (0.78 * d * d) / (2 * k);
  if (t > c) s += (t - c) * 0.22; return s;
};
function streamY(x, y0) {
  const a2 = CYL * CYL, sg = y0 < 0 ? -1 : 1, Y0 = Math.max(0.1, Math.abs(y0));
  let lo = Math.max(Y0, Math.sqrt(Math.max(0, a2 - x * x))), hi = Y0 + CYL;
  for (let k = 0; k < 14; k++) { const m = (lo + hi) / 2; const g = m - (a2 * m) / (x * x + m * m); if (g < Y0) lo = m; else hi = m; }
  return sg * (lo + hi) / 2;
}
function floodPos(i, t, o, dt = 0) {
  const v = 6.5 + 7 * S2[i], X = -11 + frac(S1[i] + (v * floodSpeedInt(t - dt)) / 22) * 22;
  const y0 = G1[i] * 1.9;
  o[0] = X; o[1] = streamY(X, y0) + 0.05; o[2] = G2[i] * 1.5;
}
function triFlash(t) { let v = 0; for (let j = 0; j < 4; j++) { const d = t - bar(50, j); if (d >= 0 && d < 0.5) v = Math.max(v, Math.exp(-d * 7)); } return v; }
function F_flood(i, t, o) {
  const press = 1 - sstep(bar(51), bar(53), t);
  if (i < 3200) {
    const fl = triFlash(t), jit = 0.025 * press;
    if (i < 2600) { const u = S1[i], e = Math.min(2, (u * 3) | 0), s = u * 3 - e, A = TRI2[e], B = TRI2[(e + 1) % 3]; o[0] = lerp(A[0], B[0], s); o[1] = lerp(A[1], B[1], s); o[2] = 0; setC(o, BGOLD, 0.34 + 0.4 * fl, 0.9); }
    else { const v = (i - 2600) % 3, V = TRI2[v], on = clamp((t - bar(47, v)) / 0.25), pu = 1 + 0.4 * beatEnv(t); o[0] = V[0] + G1[i] * 0.07 * pu; o[1] = V[1] + G2[i] * 0.07 * pu; o[2] = G3[i] * 0.05; setC(o, WHITE, 0.25 + 0.35 * on + 0.3 * fl, 1.1); }
    o[0] += G2[i] * 0.004 + jit * Math.sin(t * 23 + S2[i] * 30); o[1] += jit * Math.cos(t * 19 + S3[i] * 30);
    return;
  }
  floodPos(i, t, o);
  const edge = clamp(1 - Math.abs(o[0]) / 11);
  setC(o, S2[i] > 0.75 ? BGOLD : GOLD, (0.15 + 0.2 * S2[i]) * Math.pow(edge, 0.3) * (0.45 + 0.55 * press), 0.85);
}
const CHAIN_X = (k) => -4.8 + 2.4 * k, CHAIN_Y = 0.35;
function F_chain(i, t, o) {
  if (i < 6000) {
    const k = i % 5, on = clamp((t - bar(54, k)) / 0.35), p = E.back(on);
    o[0] = CHAIN_X(k) + G1[i] * 0.12 * p; o[1] = CHAIN_Y + G2[i] * 0.12 * p; o[2] = G3[i] * 0.1 * p; setC(o, i % 5 ? BGOLD : WHITE, 0.07 * on * (1 + 0.5 * beatEnv(t)), 1); return;
  }
  if (i < 12000) {
    const k = i % 4, on = clamp((t - bar(54, k + 1)) / 0.45), s = frac(S1[i] + 0.55 * t) * on;
    o[0] = lerp(CHAIN_X(k), CHAIN_X(k + 1), s); o[1] = CHAIN_Y + G1[i] * 0.03 + 0.12 * Math.sin(s * Math.PI) * (S2[i] - 0.5); o[2] = G2[i] * 0.03;
    setC(o, GOLD, on > 0 ? 0.3 : 0, 0.8); return;
  }
  floodPos(i, t, o); setC(o, DGOLD, 0.07, 0.8);
}
function F_neural(i, t, o) {
  const grow = E.out(clamp((t - bar(56)) / 1.3));
  if (i < 7000) {
    const k = i % NN, on = NODE_ORDER[k] <= grow ? 1 : 0;
    o[0] = NODE[k * 3] + G1[i] * 0.07; o[1] = NODE[k * 3 + 1] + G2[i] * 0.07; o[2] = NODE[k * 3 + 2] + G3[i] * 0.07; rotY(o, 0.12 * (t - bar(56)));
    setC(o, BGOLD, 0.3 * on, 0.95); return;
  }
  const e = i % NE, a = EDGES[e * 2], b = EDGES[e * 2 + 1], on = Math.max(NODE_ORDER[a], NODE_ORDER[b]) <= grow ? 1 : 0, s = frac(S1[i] + (0.35 + 0.6 * S2[i]) * t);
  o[0] = lerp(NODE[a * 3], NODE[b * 3], s); o[1] = lerp(NODE[a * 3 + 1], NODE[b * 3 + 1], s); o[2] = lerp(NODE[a * 3 + 2], NODE[b * 3 + 2], s); rotY(o, 0.12 * (t - bar(56)));
  setC(o, GOLD, 0.2 * on, 0.75);
}
const GC = [-2.1, 0, 0], GR = 2.7, LCN = 6, LSP = 0.5, LC = [3.5, 0, 0];
const globeRot = (t) => 0.16 * (t - bar(57));
function globeXform(o, t) { const pu = 1 + 0.045 * hitEnv(t) * (t > bar(64) - 0.1 ? 1 : 0); o[0] *= pu; o[1] *= pu; o[2] *= pu; rotY(o, globeRot(t)); rotX(o, 0.25); o[0] += GC[0]; o[1] += GC[1]; o[2] += GC[2]; }
function latticePt(p, t, o) {
  const a = p % LCN, b = ((p / LCN) | 0) % LCN, c = (p / (LCN * LCN)) | 0, h = ((LCN - 1) * LSP) / 2;
  o[0] = a * LSP - h; o[1] = b * LSP - h; o[2] = c * LSP - h; rotY(o, 0.6 + 0.2 * (t - bar(59))); rotX(o, 0.42); rotZ(o, 0.18);
  o[0] += LC[0]; o[1] += LC[1]; o[2] += LC[2];
}
const latGrow = (t) => 2.8 * E.out(clamp((t - bar(59)) / (PER * 6)));
function latDist(p) { const a = p % LCN, b = ((p / LCN) | 0) % LCN, c = (p / (LCN * LCN)) | 0, h = (LCN - 1) / 2; return Math.hypot(a - h, b - h, c - h) * LSP; }
function arcPt(e, s, o) {
  const a = ARCS[e * 2], b = ARCS[e * 2 + 1];
  const ax = CITY[a * 3], ay = CITY[a * 3 + 1], az = CITY[a * 3 + 2], bx = CITY[b * 3], by = CITY[b * 3 + 1], bz = CITY[b * 3 + 2];
  let x = lerp(ax, bx, s), y = lerp(ay, by, s), z = lerp(az, bz, s); const l = Math.hypot(x, y, z) || 1, lift = GR * (1 + 0.16 * Math.sin(Math.PI * s));
  o[0] = (x / l) * lift; o[1] = (y / l) * lift; o[2] = (z / l) * lift;
}
function F_globe(i, t, o) {
  if (i < 5000) { const c = i % NC; o[0] = CITY[c * 3] * GR + G1[i] * 0.02; o[1] = CITY[c * 3 + 1] * GR + G2[i] * 0.02; o[2] = CITY[c * 3 + 2] * GR + G3[i] * 0.02; globeXform(o, t); setC(o, BGOLD, 0.3, 0.8); return; }
  if (i < 12500 || (i >= 14500 && latDist((i - 14500) % (LCN ** 3)) > latGrow(t))) { const e = i % NA; arcPt(e, frac(S1[i] + 0.3 * t + S2[i] * 0.1), o); globeXform(o, t); setC(o, GOLD, 0.22, 0.75); return; }
  if (i < 14500) { o[0] = DIR[i * 3] * GR * 1.06; o[1] = DIR[i * 3 + 1] * GR * 1.06; o[2] = DIR[i * 3 + 2] * GR * 1.06; globeXform(o, t); setC(o, DGOLD, 0.09, 0.8); return; }
  const p = (i - 14500) % (LCN ** 3), on = clamp((latGrow(t) - latDist(p)) / 0.3);
  latticePt(p, t, o); o[0] += G1[i] * 0.018; o[1] += G2[i] * 0.018; o[2] += G3[i] * 0.018;
  setC(o, IVORY, 0.32 * on * (1 + 0.6 * beatEnv(t)), 0.85);
}
const MEM_R = 2.8;
function F_human2(i, t, o) {
  const k = (i * 2) % N;
  humanAt(k, t, o, k);
  setBase(o, k, 0.3, 0.9);
  // "light" sweep
  const sw = lerp(-2.6, 2.6, clamp((t - bar(68)) / 1.3)), w = t > bar(68) && t < bar(68) + 2 ? Math.exp(-((o[1] - sw) ** 2) / 0.12) : 0;
  mixC(o, WHITE, w); o[6] *= 1 + 1.2 * w;
  if (i >= 9000 && i < 12000) {
    const p = E.inOut(clamp((t - (bar(69) + S1[i] * 0.5)) / 1.0)); if (p > 0) {
      const ang = Math.PI / 2 + S1[i] * TAU, r = MEM_R + (S2[i] < 0.5 ? -0.05 : 0.05);
      o[0] = lerp(o[0], Math.cos(ang) * r, p); o[1] = lerp(o[1], Math.sin(ang) * r, p); o[2] = lerp(o[2], 0, p); o[6] = lerp(o[6], 0.3, p);
    }
  }
  if (i >= 12000) {
    const p = E.inOut(clamp((t - (bar(70) + S4[i] * 0.6)) / 1.2)); if (p > 0) {
      const x0 = o[0], y0 = o[1], z0 = o[2], a0 = o[6];
      eyeAt(i, t, o, 4.4, E.out(clamp((t - bar(70) - 0.3) / 1.4)), 1.1);
      o[0] = lerp(x0, o[0], p); o[1] = lerp(y0, o[1], p); o[2] = lerp(z0, o[2], p); o[6] = lerp(a0, o[6], p);
    }
  }
}
const FORMS = [
  { t: 0, f: F_seed, md: 0 },
  { t: bar(0), f: F_human, md: 1.1, st: 0.35, ease: E.expo },
  { t: bar(2), f: F_humanAtoms, md: 1.4, st: 0.5, ease: E.inOut },
  { t: bar(3), f: F_titleRing, md: 1.1, st: 0.45, ease: E.inOut },
  { t: bar(4), f: F_hdball, md: 1.3, st: 0.45, ease: E.inOut },
  { t: bar(7), f: F_burst, md: 1.1, st: 0.12, ease: E.expo },
  { t: bar(9), f: F_atoms, md: 2.0, st: 0.6, ease: E.inOut },
  { t: bar(11), f: F_zero, md: 1.0, st: 0.4, ease: E.inOut },
  { t: bar(12), f: F_tri, md: 0.25, st: 0.05, ease: E.out },
  { t: bar(13), f: F_cell, md: 1.0, st: 0.3, ease: E.inOut },
  { t: bar(15), f: F_vortex, md: 1.6, st: 0.6, ease: E.inOut },
  { t: bar(23), f: F_dna, md: 1.8, st: 0.6, ease: E.inOut },
  { t: bar(29), f: F_ring, md: 1.6, st: 0.5, ease: E.inOut },
  { t: bar(33), f: F_eye, md: 1.3, st: 0.4, ease: E.inOut },
  { t: bar(35), f: F_soul, md: 1.4, st: 0.5, ease: E.inOut },
  { t: bar(43), f: F_flood, md: 0.9, st: 0.15, ease: E.expo },
  { t: bar(54), f: F_chain, md: 1.0, st: 0.3, ease: E.inOut },
  { t: bar(56), f: F_neural, md: 1.2, st: 0.4, ease: E.inOut },
  { t: bar(57), f: F_globe, md: 1.8, st: 0.5, ease: E.inOut },
  { t: bar(65), f: F_human2, md: 1.6, st: 0.5, ease: E.inOut },
  { t: bar(72), f: F_seed, md: 1.5, st: 0.55, ease: E.inOut },
];

// ---------------------------------------------------------------- camera
// [t, pos, look, fov, ease-to-next]
const CAM = [
  [0.0, [0, 0, 7.2], [0, 0, 0], 38, 'sine'],
  [bar(0) - 0.08, [0, 0, 5.6], [0, 0, 0], 38, 'expo'],
  [bar(0) + 1.1, [0, 0.15, 9.4], [0, 0.05, 0], 40, 'sine'],
  [bar(1) + 0.6, [0.7, 0.35, 8.3], [0, 0.3, 0], 40, 'inOut'],
  [bar(3) - 0.35, [0.12, 0.95, 1.6], [0, 0.92, -1], 46, 'expo'],
  [bar(3) + 0.7, [0, 0.1, 10.8], [0, 0, 0], 38, 'sine'],
  [bar(4) - 0.05, [0, 0.3, 9.8], [0, 0, 0], 38, 'inOut'],
  [bar(4) + 1.2, [0, 0.4, 7.4], [0, 0, 0], 40, 'sine'],
  [bar(7) - 0.1, [0, 0.2, 6.0], [0, 0, 0], 42, 'expo'],
  [bar(7) + 1.0, [0, 0, 13.5], [0, 0, 0], 48, 'sine'],
  [bar(9), [1.6, 0.6, 11.2], [0, 0, 0], 46, 'inOut'],
  [bar(11) - 0.2, [-0.6, 0.2, 7.0], [0, 0, 0], 42, 'inOut'],
  [bar(11) + 0.8, [0, 0, 8.4], [0, 0, 0], 40, 'sine'],
  [bar(15) - 0.1, [0, 0, 7.9], [0, 0, 0], 40, 'inOut'],
  [bar(15) + 1.6, [0, 3.0, 8.2], [0, 0, 0], 40, 'sine'],
  [bar(19), [3.2, 2.2, 7.4], [0, 0, 0], 40, 'sine'],
  [bar(22), [-1.8, 1.4, 8.4], [0, 0, 0], 40, 'inOut'],
  [bar(23) + 1.4, [0, 0.4, 10.8], [0, 0, 0], 40, 'sine'],
  [bar(26), [-3.2, 1.3, 8.6], [1, 0, 0], 40, 'inOut'],
  [bar(27) + 1.0, [0, 0, 11.4], [0, 0, 0], 40, 'sine'],
  [bar(29) - 0.1, [0, 0, 11.8], [0, 0, 0], 40, 'inOut'],
  [bar(29) + 1.4, [0, -1.4, 9.4], [0, 0, 0], 40, 'sine'],
  [bar(33) - 0.2, [0, 0.9, 9.0], [0, 0, 0], 40, 'inOut'],
  [bar(33) + 1.0, [0, 0, 8.6], [0, 0, 0], 40, 'sine'],
  [bar(34) + 1.3, [0, 0, 5.2], [0, 0, 0], 40, 'in'],
  [bar(35) - 0.04, [0, 0, 0.9], [0, 0, -1], 52, 'expo'],
  [bar(35) + 0.9, [0, 0.2, 10.6], [0, -0.35, 0], 40, 'sine'],
  [bar(37), [1.3, -0.1, 9.8], [0, -0.4, 0], 40, 'sine'],
  [bar(39) - 0.1, [0.4, 1.2, 11.2], [0, 1.4, 0], 40, 'inOut'],
  [bar(39) + 1.2, [0, 2.6, 12.4], [0, 2.7, 0], 40, 'inOut'],
  [bar(41) - 0.2, [0, 3.4, 11.6], [0, -1.5, 0], 40, 'sine'],
  [bar(43) - 0.2, [0, 0.1, 10.5], [0, 0, 0], 40, 'expo'],
  [bar(43) + 0.8, [0, 0, 9.6], [0, 0, 0], 42, 'sine'],
  [bar(46), [-1.2, 0.6, 8.8], [0, 0, 0], 42, 'sine'],
  [bar(49), [1.0, -0.4, 8.6], [0, 0, 0], 42, 'inOut'],
  [bar(51), [0, 0, 9.0], [0, 0, 0], 40, 'sine'],
  [bar(54) - 0.2, [0, 0, 9.6], [0, 0, 0], 40, 'inOut'],
  [bar(54) + 0.8, [0, 0.2, 10.4], [0, 0.2, 0], 40, 'sine'],
  [bar(56), [0, 0.2, 9.4], [0, 0.2, 0], 40, 'inOut'],
  [bar(57), [0.6, 0.5, 9.4], [0, 0.1, 0], 40, 'inOut'],
  [bar(58) + 0.6, [-1.6, 0.6, 9.2], [-2.1, 0, 0], 40, 'inOut'],
  [bar(60), [0.6, 0.7, 12.0], [0.6, 0, 0], 40, 'sine'],
  [bar(63), [0.3, 0.4, 12.9], [0.6, 0, 0], 40, 'inOut'],
  [bar(65) - 0.1, [0, 0.2, 13.4], [0, 0, 0], 40, 'inOut'],
  [bar(65) + 1.4, [0, 0.2, 9.6], [0, 0.1, 0], 40, 'sine'],
  [bar(68), [3.3, 0.3, 10.4], [2.9, 0.1, 0], 40, 'sine'],
  [bar(70) - 0.1, [3.1, 0.1, 11.0], [2.9, 0, 0], 40, 'inOut'],
  [bar(71) - 0.2, [0, 0, 33.0], [0, 0, 0], 40, 'inOut'],
  [bar(72) - 0.1, [0, 0, 22.0], [0, 0, 0], 40, 'inOut'],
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
  // S3: triangle drawing, then membrane
  let w = win(bar(12), bar(14) + 0.6, 0.2, 0.6);
  if (w > 0) for (let e = 0; e < 3; e++) {
    const pe = E.inOut(clamp((t - (bar(12) + PER * (1 + e))) / (PER * 0.9))); if (pe <= 0) continue;
    const A = TRI[e], B = TRI[(e + 1) % 3]; const k = 1 - sstep(bar(13), bar(13) + 1.0, t);
    seg(A[0], A[1], 0, lerp(A[0], B[0], pe), lerp(A[1], B[1], pe), 0, GOLD, 0.75 * w * k);
  }
  w = win(bar(13), bar(15) + 0.8, 0.2, 0.9);
  if (w > 0) { const pr = E.inOut(clamp((t - bar(13)) / 1.0)), pu = 1 + 0.015 * Math.sin(t * 2.2) + 0.05 * hitEnv(t) * (t > bar(14) - 0.1 ? 1 : 0); circle(0, 0, 0, 2.0 * pu, 128, BGOLD, 0.6 * w * (1 + hitEnv(t)), 'xy', pr); }
  // S6: ring guide
  w = win(bar(29) + 0.6, bar(33) + 0.3, 0.8, 0.6);
  if (w > 0) circle(0, 0, 0, RING_R, 160, GOLD, 0.22 * w, 'xy', 1, 0, RING_TILT);
  // S8: soul lines
  w = win(bar(37), bar(43) - 0.1, 0.5, 1.0); if (w > 0) circle(0, -2.15, 0, 1.55 * E.out(clamp((t - bar(37)) / 0.6)), 120, GOLD, 0.35 * w, 'xz');
  w = win(bar(39), bar(41) + 1.7, 0.2, 1.0);
  if (w > 0) { const on = clamp((t - bar(39)) / (PER * 1.2)); seg(0, 2.25, 0, 0, lerp(2.25, SKY_Y - SKY_R, on), 0, BGOLD, 0.6 * w, BGOLD, 0.25 * w); if (on > 0.85) circle(0, SKY_Y, 0, SKY_R * 1.25, 64, GOLD, 0.35 * w * sstep(0.85, 1, on), 'xz'); }
  for (let c = 0; c < REM; c++) {
    const on = clamp((t - (bar(41) + c * 0.05 + 0.15)) / 0.3), off = clamp((t - (bar(42) + REM_OFF[c] * 0.065)) / 0.2); const a = 0.3 * on * (1 - off); if (a <= 0) continue;
    const ang = (c / REM) * TAU + 0.3; seg(Math.cos(ang) * 4.6, -1.55 + 0.25 * Math.sin(c * 2.1), Math.sin(ang) * 4.6, Math.cos(ang) * 1.55, -2.15, Math.sin(ang) * 1.55, BGOLD, a, GOLD, a * 0.3);
  }
  // S10: self triangle + flood streaks
  w = win(bar(43) + 0.2, bar(54) + 0.3, 0.6, 0.6);
  if (w > 0) {
    const fl = triFlash(t);
    for (let e = 0; e < 3; e++) { const A = TRI2[e], B = TRI2[(e + 1) % 3]; seg(A[0], A[1], 0, B[0], B[1], 0, BGOLD, (0.55 + 0.6 * fl) * w); }
    const press = 1 - sstep(bar(51), bar(53), t);
    if (press > 0.02 && t < bar(54) + 0.3) for (let i = 3200; i < N; i += 9) {
      floodPos(i, t, _a); floodPos(i, t, _b, 0.07); if (_b[0] > _a[0]) continue;
      seg(_a[0], _a[1], _a[2], _b[0], _b[1], _b[2], BGOLD, 0.22 * press * w * (0.3 + S2[i]), GOLD, 0);
    }
  }
  // chain links
  w = win(bar(54), bar(56) + 1.0, 0.2, 0.8);
  if (w > 0) for (let k = 0; k < 4; k++) { const on = E.inOut(clamp((t - bar(54, k + 1)) / 0.45)); if (on > 0) seg(CHAIN_X(k), CHAIN_Y, 0, lerp(CHAIN_X(k), CHAIN_X(k + 1), on), CHAIN_Y, 0, GOLD, 0.55 * w); }
  // neural edges
  w = win(bar(56), bar(57) + 1.2, 0.3, 1.0);
  if (w > 0) { const grow = E.out(clamp((t - bar(56)) / 1.3)), ry = 0.12 * (t - bar(56));
    for (let e = 0; e < NE; e++) { const a = EDGES[e * 2], b = EDGES[e * 2 + 1]; if (Math.max(NODE_ORDER[a], NODE_ORDER[b]) > grow) continue;
      _a[0] = NODE[a * 3]; _a[1] = NODE[a * 3 + 1]; _a[2] = NODE[a * 3 + 2]; rotY(_a, ry); _b[0] = NODE[b * 3]; _b[1] = NODE[b * 3 + 1]; _b[2] = NODE[b * 3 + 2]; rotY(_b, ry);
      seg(_a[0], _a[1], _a[2], _b[0], _b[1], _b[2], GOLD, 0.2 * w); } }
  // globe arcs + lattice + bridges
  w = win(bar(57) + 0.4, bar(65) + 0.8, 1.2, 1.0);
  if (w > 0) {
    for (let e = 0; e < NA; e += 2) for (let q = 0; q < 10; q++) { arcPt(e, q / 10, _a); globeXform(_a, t); arcPt(e, (q + 1) / 10, _b); globeXform(_b, t); seg(_a[0], _a[1], _a[2], _b[0], _b[1], _b[2], GOLD, 0.12 * w); }
    const g = latGrow(t);
    if (g > 0) for (let p = 0; p < LCN ** 3; p++) { const a = p % LCN, b = ((p / LCN) | 0) % LCN, c = (p / (LCN * LCN)) | 0; if (latDist(p) > g) continue; latticePt(p, t, _a);
      if (a < LCN - 1 && latDist(p + 1) <= g) { latticePt(p + 1, t, _b); seg(_a[0], _a[1], _a[2], _b[0], _b[1], _b[2], IVORY, 0.16 * w); }
      if (b < LCN - 1 && latDist(p + LCN) <= g) { latticePt(p + LCN, t, _b); seg(_a[0], _a[1], _a[2], _b[0], _b[1], _b[2], IVORY, 0.16 * w); }
      if (c < LCN - 1 && latDist(p + LCN * LCN) <= g) { latticePt(p + LCN * LCN, t, _b); seg(_a[0], _a[1], _a[2], _b[0], _b[1], _b[2], IVORY, 0.16 * w); } }
    const br = clamp((t - bar(62)) / (PER * 3));
    if (br > 0) for (let q = 0; q < 14; q++) { const c = (q * 41) % NC; _a[0] = CITY[c * 3] * GR; _a[1] = CITY[c * 3 + 1] * GR; _a[2] = CITY[c * 3 + 2] * GR; globeXform(_a, t); latticePt((q * 53) % 216, t, _b);
      const pr = clamp(br * 1.6 - q * 0.04); if (pr <= 0) continue; seg(_a[0], _a[1], _a[2], lerp(_a[0], _b[0], pr), lerp(_a[1], _b[1], pr), lerp(_a[2], _b[2], pr), BGOLD, 0.35 * w, IVORY, 0.35 * w); }
  }
  // finale membrane + cosmic eye lids
  w = win(bar(69), bar(72) + 0.4, 0.3, 0.8);
  if (w > 0) circle(0, 0, 0, MEM_R, 140, BGOLD, 0.5 * w, 'xy', E.inOut(clamp((t - bar(69)) / 1.0)));
  w = win(bar(70) + 0.4, bar(72) + 0.6, 0.8, 0.8);
  if (w > 0) { const sc = 4.4, W = 4.3 * sc, h = 2.25 * sc * E.out(clamp((t - bar(70) - 0.3) / 1.4)); for (let q = 0; q < 80; q++) { const x0 = lerp(-W, W, q / 80), x1 = lerp(-W, W, (q + 1) / 80); seg(x0, lidY(x0, W, h), 0, x1, lidY(x1, W, h), 0, IVORY, 0.3 * w); seg(x0, -lidY(x0, W, h), 0, x1, -lidY(x1, W, h), 0, IVORY, 0.3 * w); } }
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
    const mn = document.createElement('div'); mn.className = 'main'; el.appendChild(mn); it.spans = spanify(mn, '生命');
    const en = document.createElement('div'); en.className = 'en'; en.textContent = 'What is Life'; el.appendChild(en); it.en = en;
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
    el.className = 'ov'; it.lineEls = it.lines.map((ln, j) => { const d = document.createElement('div'); d.className = 'stack'; d.style.top = (390 + j * 100) + 'px'; d.textContent = ln.text; d.style.opacity = 0; el.appendChild(d); return d; });
  } else if (it.type === 'final') {
    el.className = 'final'; it.spans = spanify(el, it.text);
  }
}
const _v = new THREE.Vector3();
function project(x, y, z) { _v.set(x, y, z).project(camera); return [(_v.x + 1) * 960, (1 - _v.y) * 540, _v.z]; }
function anchor(name, t) {
  const o = _a;
  switch (name) {
    case 'cellIn': return project(0, 0, 0);
    case 'cellOut': return project(3.3, 1.55, 0);
    case 'ring0': case 'ring1': case 'ring2': { const n = +name[4], th = Math.PI / 2 + (n * TAU) / 3; o[0] = Math.cos(th) * RING_R * 1.32; o[1] = Math.sin(th) * RING_R * 1.32; o[2] = 0; rotX(o, RING_TILT); return project(o[0], o[1], o[2]); }
    case 'po': return project(0.35, PO_Y[3], 0);
    case 'earth': return project(1.7, -2.15, 0);
    case 'core': return project(-0.35, 1.0, 0.12);
    case 'sky': return project(SKY_R * 1.5, SKY_Y, 0);
    case 'triA': return project(TRI2[0][0], TRI2[0][1] + 0.25, 0);
    case 'triB': return project(TRI2[1][0] - 0.25, TRI2[1][1], 0);
    case 'triC': return project(TRI2[2][0] + 0.25, TRI2[2][1], 0);
    default: if (name.startsWith('chain')) { const k = +name.slice(5); return project(CHAIN_X(k), CHAIN_Y - 0.55, 0); }
  }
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
        it.num.textContent = Math.round(v).toLocaleString('en-US');
        break;
      }
      case 'chap': { const fi = clamp((t - it.s) / 0.35); el.style.opacity = fi * fo; el.style.transform = `translateX(${(-18 * (1 - E.out(fi))).toFixed(1)}px)`; break; }
      case 'label': {
        const fi = clamp((t - it.s) / 0.3), [x, y] = anchor(it.anchor, t), side = it.side || 'c';
        const m = side === 'u' ? [0, -14] : side === 'd' ? [0, 14] : side === 'l' ? [-18, 0] : side === 'r' ? [18, 0] : [0, 0];
        el.style.left = (x + m[0]).toFixed(1) + 'px'; el.style.top = (y + m[1]).toFixed(1) + 'px';
        const zone = (1 - sstep(840, 880, y)) * sstep(40, 90, y) * sstep(40, 120, x) * (1 - sstep(1800, 1880, x));
        el.style.transform = SIDE[side]; el.style.opacity = fi * fo * zone; el.style.filter = fi < 1 ? `blur(${(6 * (1 - fi)).toFixed(1)}px)` : 'none';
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
    await Promise.all([
      document.fonts.load('300 100px "Noto Serif CJK SC"', '生命光'), document.fonts.load('500 46px "Noto Serif CJK SC"', '生命光'),
      document.fonts.load('400 100px EBG', '0123456789'), document.fonts.load('italic 400 40px EBG', 'What is Life'),
    ]);
    await document.fonts.ready;
  } catch (e) { console.warn('font load', e); }
  renderAt(0);
  window.__ready = true;
  // live preview when opened in a browser without the renderer driving it
  if (!navigator.webdriver) { const t0 = performance.now(); const loop = () => { renderAt(((performance.now() - t0) / 1000) % DUR); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
})();
