// EP04 particle states. Every state writes world-space positions (perspective camera at z = CAM_Z,
// screen pixels map to the z = 0 plane), brightness and colour for all N particles.
// Shapes follow real processes where possible: elastic collision, Zel'dovich clustering, sand displaced by a foot.
import { clamp, easeInOut, easeOut, rng } from "../components/anim";
import { FONT_SERIF } from "../components/theme";
import { loadSilhouettes } from "../stylec/sampler";
import { T, T_END } from "./timing";

export const W = 1920, H = 1080;
export const N = 60000;
export const FOV = 34, CAM_Z = 6;
export const HALF_H = CAM_Z * Math.tan((FOV * Math.PI) / 360), HALF_W = HALF_H * (W / H);
export const wx = (x: number) => ((x - W / 2) / (H / 2)) * HALF_H;
export const wy = (y: number) => (-(y - H / 2) / (H / 2)) * HALF_H;
const PXW = (H / 2) / HALF_H; // pixels per world unit at z = 0

export const hash = (n: number) => { const s = Math.sin(n * 12.9898) * 43758.5453; return s - Math.floor(s); };
const gauss = (i: number, k: number) => (hash(i * 1.13 + k) + hash(i * 2.71 + k * 3.1) + hash(i * 3.97 + k * 7.3) - 1.5) * 1.15;

type Out = { P: Float32Array; B: Float32Array; C: Float32Array };
export type State = (t: number, o: Out) => void;

const GOLD = [1.0, 0.70, 0.30];
const setGold = (C: Float32Array, i: number, j = 0) => { C[i * 3] = GOLD[0]; C[i * 3 + 1] = GOLD[1] * (0.9 + 0.2 * j); C[i * 3 + 2] = GOLD[2] * (0.8 + 0.5 * j); };

// ───────── text → mask (canvas, after fonts are loaded) ─────────
const textSamples = (txt: string, n: number, cx: number, cy: number, size: number, seed: number) => {
  const px = 512;
  const c = document.createElement("canvas"); c.width = px; c.height = px;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.font = `700 ${px * 0.82}px ${FONT_SERIF}`;
  ctx.fillText(txt, px / 2, px / 2 + px * 0.03);
  const a = ctx.getImageData(0, 0, px, px).data;
  const ins: number[] = [], edge: number[] = [];
  const on = (x: number, y: number) => a[(y * px + x) * 4 + 3] > 128;
  for (let y = 1; y < px - 1; y++) for (let x = 1; x < px - 1; x++) if (on(x, y)) { ins.push(y * px + x); if (!on(x + 1, y) || !on(x - 1, y) || !on(x, y + 1) || !on(x, y - 1)) edge.push(y * px + x); }
  const r = rng(seed), out = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const src = r() < 0.35 && edge.length ? edge : ins.length ? ins : [px * px / 2];
    const k = src[Math.floor(r() * src.length)];
    out[i * 2] = cx + ((k % px) + r() - 0.5 - px / 2) / px * size;
    out[i * 2 + 1] = cy + (Math.floor(k / px) + r() - 0.5 - px / 2) / px * size;
  }
  return out;
};

// ───────── billiards: an oblique elastic collision of equal masses (exact, analytic) ─────────
export const BALL_R = 37, CLIP = 2.6, TC = 1.3;
const VA = [200, -20], VB = [-180, 25], CA = [-35, 12], CB = [35, -12];
const nrm = (() => { const dx = CB[0] - CA[0], dy = CB[1] - CA[1], l = Math.hypot(dx, dy); return [dx / l, dy / l]; })();
const rel = (VA[0] - VB[0]) * nrm[0] + (VA[1] - VB[1]) * nrm[1];
const VA2 = [VA[0] - rel * nrm[0], VA[1] - rel * nrm[1]], VB2 = [VB[0] + rel * nrm[0], VB[1] + rel * nrm[1]];
/** ball position (panel px, centred) at clip time k ∈ [0, CLIP] */
export const ballAt = (b: 0 | 1, k: number): [number, number] => {
  const c = b ? CB : CA, v0 = b ? VB : VA, v1 = b ? VB2 : VA2;
  const d = k - TC, v = d < 0 ? v0 : v1;
  return [c[0] + v[0] * d, c[1] + v[1] * d];
};
/** clip time shown in panel p (0 = the panel that is "正放" in the split) at film time t */
export const clipK = (t: number, p: 0 | 1) => {
  const split = T.cantTell - 0.4;
  if (t < split + 0.8) {
    if (t < T.hit) return 0;
    if (t < T.back) return Math.min(CLIP, t - T.hit);
    return Math.max(0, CLIP - (t - T.back));
  }
  const loop = CLIP + 0.5, u = Math.min(CLIP, (t - split - 0.8) % loop);
  return p === 0 ? CLIP - u : u; // left panel plays backwards, right plays forwards
};
export const PANEL = { cy: 470, hw: 430, hh: 230 };
export const panelOf = (t: number, p: 0 | 1) => {
  const split = T.cantTell - 0.4;
  const e = easeInOut(clamp((t - split) / 0.8));
  const cx = 960 + (p === 0 ? -440 : 440) * e, s = 1 - 0.07 * e;
  return { cx, cy: PANEL.cy, s, a: p === 0 ? 1 : e };
};

// ───────── footprints ─────────
export const FS = 1.6;
export const PRINTS = Array.from({ length: 6 }, (_, k) => ({ x: 330 + k * 210, y: 540 + (k % 2 ? 70 : -70), ang: -0.05 + (k % 2 ? 0.06 : -0.06), at: T.beach + 0.15 + k * 0.5 }));
const footIn = (u: number, v: number) => { // u along the walking direction, v sideways (px, print-local); <1 inside
  const heel = ((u + 48) / 30) ** 2 + (v / 25) ** 2;
  const arch = ((u + 5) / 40) ** 2 + ((v + 4) / 20) ** 2;
  const ball = ((u - 30) / 30) ** 2 + ((v - 2) / 30) ** 2;
  let m = Math.min(heel, arch, ball);
  for (let k = 0; k < 5; k++) { const tu = 70 - Math.abs(k - 1) * 5 - k * 2, tv = -22 + k * 11.5, tr = k === 0 ? 10 : 7 - k * 0.6; m = Math.min(m, ((u - tu) ** 2 + (v - tv) ** 2) / (tr * tr)); }
  return m;
};
export const FOOT_ZOOM = { k: 5, t0: T.stepIn - 0.7, t1: T.stepIn + 0.3, t2: T.record + 0.2, t3: T.record + 1.6, z: 3.2 };
export const footZoom = (t: number) => {
  const f = FOOT_ZOOM;
  const e = t < f.t2 ? easeInOut(clamp((t - f.t0) / (f.t1 - f.t0))) : 1 - easeInOut(clamp((t - f.t2) / (f.t3 - f.t2)));
  return { z: 1 + (f.z - 1) * e, cx: PRINTS[f.k].x, cy: PRINTS[f.k].y, e };
};

// ───────── the river (title, Confucius, Sengzhao) ─────────
type RiverOpt = { y: number | ((t: number) => number); slope: (t: number) => number; speed: number; freeze?: number; thick: number; b: number; ox?: number; oy?: number; release?: [number, number] };
const river = (o: RiverOpt): State => (t, { P, B, C }) => {
  const tf = o.freeze !== undefined ? Math.min(t, o.freeze) : t;
  const sl = o.slope(t);
  void 0;
  for (let i = 0; i < N; i++) {
    const s = hash(i * 0.37 + 0.5), u = hash(i * 0.917 + 3.1);
    const xr = -HALF_W * 1.6 + HALF_W * 3.2 * ((u + tf * 0.05 * o.speed + s * 0.03) % 1);
    const gy = gauss(i, 1) * 0.7, gz = gauss(i, 2);
    const yb = wy(typeof o.y === "number" ? o.y : o.y(t)) + sl * xr;
    const yr = yb + 0.11 * Math.sin(xr * 0.9 + tf * 1.1) + gy * 0.07 * o.thick * (1 + 0.6 * Math.sin(xr * 1.7 + 1)) + 0.03 * Math.sin(xr * 3.1 - tf * 2.0 + s * 6);
    let x = xr, y = yr, z = gz * 0.36;
    let e = 1;
    if (o.release) { // the thread grows outward from a point
      const r = clamp((t - o.release[0]) / o.release[1]);
      e = easeInOut(clamp(r * 2.2 - (Math.abs(xr) / (HALF_W * 1.6)) * 1.2 - s * 0.15));
      const sx = wx(o.ox ?? 960) + gauss(i, 4) * 0.06, sy = wy(o.oy ?? 540) + gy * 0.08;
      x = sx + (x - sx) * e; y = sy + (y - sy) * e; z = z * e;
    }
    P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z;
    B[i] = o.b * (o.release ? clamp(e * 3) : 1);
    if (hash(i * 9.1) < 0.08) { C[i * 3] = 0.55; C[i * 3 + 1] = 0.72; C[i * 3 + 2] = 1.0; } else setGold(C, i, hash(i * 5.5));
  }
};

export const MOUTH = [1700, 640 + 0.28 * wx(1700) * PXW];

// ───────── build all states (async: fonts + silhouettes) ─────────
export const buildStates = async (): Promise<Record<string, State>> => {
  const S: Record<string, State> = {};
  const m = await loadSilhouettes();

  // drifting dust through a deep volume
  const dust = (b: number): State => (t, { P, B, C }) => {
    for (let i = 0; i < N; i++) {
      const s = hash(i * 0.731), s2 = hash(i * 3.3), s3 = hash(i * 7.7);
      P[i * 3] = (s - 0.5) * 2.4 * HALF_W * 1.4 + 0.1 * Math.sin(t * 0.2 + s * 40);
      P[i * 3 + 1] = (((s2 + t * 0.006 * (0.5 + s3)) % 1) - 0.5) * 2.4 * HALF_H;
      P[i * 3 + 2] = -4 + s3 * 4.5;
      B[i] = b * (0.4 + hash(i * 5.1));
      setGold(C, i, s3);
    }
  };
  S.off = dust(0);
  S.dust = dust(0.007);

  // a point (the drop / the start of everything)
  const point = (x: number, y: number, b = 0.012, r = 5): State => (t, { P, B, C }) => {
    for (let i = 0; i < N; i++) {
      P[i * 3] = wx(x) + gauss(i, 7) * r / PXW; P[i * 3 + 1] = wy(y) + gauss(i, 8) * r / PXW; P[i * 3 + 2] = gauss(i, 9) * 0.02;
      B[i] = b; C[i * 3] = 1; C[i * 3 + 1] = 0.85; C[i * 3 + 2] = 0.6;
    }
  };
  S.pointC = point(960, 540);
  S.pointDeck = point(960, 500, 0.01, 8);

  // the river of time (title): released from the small ink cloud in the centre
  S.riverTitle = river({ y: 680, slope: () => 0, speed: 1, thick: 1, b: 0.26, release: [T.same + 0.1, 2.2], ox: 960, oy: 625 });

  // billiards
  const BALL_N = 2500, TRAIL_N = 1200, PER = BALL_N + TRAIL_N;
  S.balls = (t, { P, B, C }) => {
    for (let i = 0; i < N; i++) {
      const slot = Math.floor(i / PER);
      if (slot >= 4) { // the rest: faint dust
        const s = hash(i * 0.731), s3 = hash(i * 7.7);
        P[i * 3] = (s - 0.5) * 3.4 * HALF_W; P[i * 3 + 1] = (hash(i * 3.3) - 0.5) * 2.4 * HALF_H; P[i * 3 + 2] = -4 + s3 * 4.5;
        B[i] = 0.004; setGold(C, i, s3); continue;
      }
      const p = (slot >> 1) as 0 | 1, b = (slot & 1) as 0 | 1, j = i % PER;
      const pan = panelOf(t, p);
      const trail = j >= BALL_N;
      const lag = trail ? hash(i * 2.2) ** 1.5 * 0.45 : 0;
      const k = clipK(t, p);
      // trails point backwards along the motion actually shown on screen
      const dir = t > T.back && t < T.cantTell - 0.4 ? -1 : t >= T.cantTell + 0.4 && p === 0 ? -1 : 1;
      const kk = clamp(k - dir * lag, 0, CLIP);
      const [bx, by] = ballAt(b, kk);
      let ux: number, uy: number, uz: number;
      if (!trail) { // a lit sphere: particles on the visible hemisphere
        const a = hash(i * 1.7) * Math.PI * 2, r = Math.sqrt(hash(i * 2.9));
        ux = Math.cos(a) * r; uy = Math.sin(a) * r; uz = Math.sqrt(Math.max(0, 1 - r * r));
      } else { const a = hash(i * 1.7) * Math.PI * 2, r = Math.sqrt(hash(i * 2.9)) * 0.55; ux = Math.cos(a) * r; uy = Math.sin(a) * r; uz = 0; }
      const X = pan.cx + (bx + ux * BALL_R) * pan.s, Y = pan.cy + (by + uy * BALL_R) * pan.s;
      P[i * 3] = wx(X); P[i * 3 + 1] = wy(Y); P[i * 3 + 2] = uz * BALL_R / PXW * 0.6;
      const moving = (t > T.hit && t < T.hit + CLIP) || (t > T.back && t < T.back + CLIP) || t > T.cantTell + 0.4;
      if (!trail) {
        const lam = Math.max(0, -0.42 * ux - 0.5 * uy + 0.76 * uz), spec = Math.pow(Math.max(0, -0.3 * ux - 0.4 * uy + 0.87 * uz), 24);
        B[i] = (0.05 + 0.20 * lam + 0.9 * spec + 0.10 * (1 - uz) ** 3) * pan.a;
      } else B[i] = moving ? 0.05 * (1 - lag / 0.45) * pan.a : 0;
      if (b === 0) setGold(C, i, 0.5); else { C[i * 3] = 0.75; C[i * 3 + 1] = 0.86; C[i * 3 + 2] = 1.0; }
    }
  };

  // card-shaped outline (the deck)
  const deckRect = (cx: number, cy: number, w: number, h: number, b: number): State => (t, { P, B, C }) => {
    for (let i = 0; i < N; i++) {
      const per = 2 * (w + h), q = hash(i * 0.53) * per;
      let x: number, y: number;
      if (hash(i * 4.4) < 0.75) {
        if (q < w) { x = q; y = 0; } else if (q < w + h) { x = w; y = q - w; } else if (q < 2 * w + h) { x = 2 * w + h - q; y = h; } else { x = 0; y = per - q; }
        x += gauss(i, 3) * 2; y += gauss(i, 5) * 2;
      } else { x = hash(i * 6.1) * w; y = hash(i * 7.3) * h; }
      P[i * 3] = wx(cx - w / 2 + x); P[i * 3 + 1] = wy(cy - h / 2 + y); P[i * 3 + 2] = gauss(i, 6) * 0.02;
      B[i] = b * (hash(i * 4.4) < 0.75 ? 1 : 0.25); setGold(C, i, hash(i * 5.5));
    }
  };
  S.deck = deckRect(960, 500, 300, 420, 0.03);
  S.deck2 = deckRect(960, 520, 260, 370, 0.03);

  // one tidy path vs. countless messy paths
  const FAN_O = [960, 540];
  S.fan = (t, { P, B, C }) => {
    const gl = easeOut(clamp((t - T.onePath) / 1.4)), gr = easeOut(clamp((t - T.many) / 1.8));
    for (let i = 0; i < N; i++) {
      const left = i < 3000;
      const s = (hash(i * 0.77) + t * 0.12) % 1;
      let x: number, y: number, b: number;
      if (left) {
        const ss = s * gl;
        x = FAN_O[0] - ss * 700; y = FAN_O[1] - Math.sin(ss * Math.PI) * 30 + gauss(i, 1) * 1.2;
        b = 0.05 * (gl > 0 ? 1 : 0);
      } else {
        const path = Math.floor(hash(i * 0.29) * 4000);
        const ang = (hash(path * 1.31) - 0.5) * 1.9, curl = (hash(path * 2.7) - 0.5) * 1.6;
        const ss = s * gr, r = ss * 760;
        const a = ang + curl * ss * ss;
        x = FAN_O[0] + Math.cos(a) * r; y = FAN_O[1] + Math.sin(a) * r * 0.62 + Math.sin(ss * 9 + path) * 8 * ss;
        b = gr > 0 ? 0.03 : 0;
      }
      P[i * 3] = wx(x); P[i * 3 + 1] = wy(y); P[i * 3 + 2] = gauss(i, 2) * 0.05;
      B[i] = b; setGold(C, i, hash(i * 5.5));
    }
  };

  // the ink cloud as particles (handover between the fluid and particles)
  const inkBlob = (cx: number, cy: number, sx: number, sy: number, b: number): State => (t, { P, B, C }) => {
    for (let i = 0; i < N; i++) {
      const rr = Math.sqrt(-2 * Math.log(1 - 0.999 * hash(i * 1.37 + 11))), aa = hash(i * 2.11 + 3) * Math.PI * 2;
      P[i * 3] = wx(cx + rr * Math.cos(aa) * sx * 0.8); P[i * 3 + 1] = wy(cy + rr * Math.sin(aa) * sy * 0.8); P[i * 3 + 2] = gauss(i, 14) * 0.1;
      B[i] = b; setGold(C, i, hash(i * 5.5));
    }
  };
  S.inkBlobB = inkBlob(960, 480, 170, 175, 0.02);
  S.inkBlobEnd = inkBlob(960, 545, 105, 125, 0.02);

  // 熵
  const shang = textSamples("熵", N, 960, 470, 460, 77);
  S.shang = (t, { P, B, C }) => {
    for (let i = 0; i < N; i++) {
      const wob = 0.6 * Math.sin(t * 1.3 + i);
      P[i * 3] = wx(shang[i * 2] + wob); P[i * 3 + 1] = wy(shang[i * 2 + 1]); P[i * 3 + 2] = gauss(i, 3) * 0.03;
      B[i] = 0.05; setGold(C, i, hash(i * 5.5));
    }
  };

  // the dying sun
  const SUN = [1480, 280];
  S.sun = (t, { P, B, C }) => {
    const life = 1 - clamp((t - (T.sun + 0.5)) / 2.6);
    const red = clamp((t - (T.sun + 0.2)) / 2.0);
    const rad = 105 * (1 + 0.45 * red) * (0.35 + 0.65 * life + 0.0);
    for (let i = 0; i < N; i++) {
      if (i >= 24000) {
        const s = hash(i * 0.731), s3 = hash(i * 7.7);
        P[i * 3] = (s - 0.5) * 3.4 * HALF_W; P[i * 3 + 1] = (hash(i * 3.3) - 0.5) * 2.4 * HALF_H; P[i * 3 + 2] = -4 + s3 * 4.5;
        B[i] = 0.005; setGold(C, i, s3); continue;
      }
      const a = hash(i * 1.7) * Math.PI * 2, corona = hash(i * 8.8) < 0.25;
      const r = corona ? 1 + hash(i * 2.9) ** 2 * 0.8 : Math.sqrt(hash(i * 2.9));
      const fl = corona ? 1 + 0.08 * Math.sin(t * 3 + a * 7) : 1;
      P[i * 3] = wx(SUN[0] + Math.cos(a) * r * rad * fl); P[i * 3 + 1] = wy(SUN[1] + Math.sin(a) * r * rad * fl); P[i * 3 + 2] = -0.5;
      B[i] = (corona ? 0.02 : 0.05) * life * life;
      C[i * 3] = 1; C[i * 3 + 1] = 0.78 - 0.5 * red; C[i * 3 + 2] = 0.42 - 0.35 * red;
    }
  };

  // the early universe: an almost perfectly even sea, then Zel'dovich clustering into a cosmic web
  const GW = 330, GH = Math.ceil(N / GW);
  const modes = Array.from({ length: 48 }, (_, k) => {
    const r = rng(500 + k), lam = 140 + 520 * r() ** 1.5, a = r() * Math.PI * 2;
    return { kx: Math.cos(a) * 2 * Math.PI / lam, ky: Math.sin(a) * 2 * Math.PI / lam, ph: r() * Math.PI * 2, amp: lam ** 1.2 };
  });
  const ampSum = modes.reduce((s, q) => s + q.amp, 0);
  const seaX = new Float32Array(N), seaY = new Float32Array(N), dX = new Float32Array(N), dY = new Float32Array(N), dens0 = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const gx = i % GW, gy = Math.floor(i / GW);
    const x = -80 + (gx + 0.5 + (hash(i * 3.1) - 0.5) * 0.3) / GW * 2080, y = -60 + (gy + 0.5 + (hash(i * 4.7) - 0.5) * 0.3) / GH * 1200;
    seaX[i] = x; seaY[i] = y;
    let ddx = 0, ddy = 0, d = 0;
    for (const q of modes) { const ph = q.kx * x + q.ky * y + q.ph; const c = Math.cos(ph) * q.amp; ddx -= q.kx * -Math.sin(ph) * q.amp; ddy -= q.ky * -Math.sin(ph) * q.amp; d += c * (q.kx * q.kx + q.ky * q.ky); }
    dX[i] = ddx / ampSum; dY[i] = ddy / ampSum; dens0[i] = d / ampSum;
  }
  let dmax = 0, dmaxD = 0;
  for (let i = 0; i < N; i++) { dmax = Math.max(dmax, Math.abs(dX[i]), Math.abs(dY[i])); dmaxD = Math.max(dmaxD, Math.abs(dens0[i])); }
  const GROW = 220 / (dmax || 1);
  const cosmos = (growth: (t: number) => number, b: number): State => (t, { P, B, C }) => {
    const D = growth(t);
    const burst = clamp((t - T.light) / 2.5);
    for (let i = 0; i < N; i++) {
      let x = seaX[i] + dX[i] * GROW * D, y = seaY[i] + dY[i] * GROW * D;
      const ripple = 1 + 0.25 * dens0[i] / (dmaxD || 1) * (1 - D);
      let bb = b * ripple;
      if (D > 0.5 && hash(i * 6.6) < 0.025) bb *= 1 + 6 * clamp((t - T.gal) / 1.5) * (0.6 + 0.4 * Math.sin(t * 5 + i)); // stars ignite
      if (burst > 0 && hash(i * 7.9) < 0.06) { const a = hash(i * 8.3) * Math.PI * 2, r = burst * (300 + 500 * hash(i * 9.4)); x += Math.cos(a) * r; y += Math.sin(a) * r; bb = 0.05 * (1 - burst); }
      P[i * 3] = wx(x); P[i * 3 + 1] = wy(y); P[i * 3 + 2] = (hash(i * 2.2) - 0.5) * 0.6;
      B[i] = bb;
      const warm = clamp(D * 1.2);
      C[i * 3] = 1; C[i * 3 + 1] = 0.86 - 0.16 * warm; C[i * 3 + 2] = 0.72 - 0.4 * warm;
    }
  };
  S.sea = cosmos(() => 0, 0.022);
  S.cosmos = cosmos((t) => easeInOut(clamp((t - T.since) / 5.2)) * 1.0, 0.022);
  S.pointU = point(960, 540, 0.008, 6);

  // Confucius: the river on paper (particles render as ink), tilting to show the "drop"
  const tilt = (t: number) => -0.28 * easeInOut(clamp((t - T.why2 - 0.3) / 1.8));
  S.riverP = river({ y: (t) => 820 - 180 * easeInOut(clamp((t - T.why2 - 0.3) / 1.8)), slope: tilt, speed: 1.6, thick: 1.6, b: 0.34 });
  S.pointR = point(MOUTH[0], MOUTH[1], 0.012, 6);

  // the beach (top view): grains displaced by footprints
  const SG = 330;
  const sandX = new Float32Array(N), sandY = new Float32Array(N);
  for (let i = 0; i < N; i++) { const gx = i % SG, gy = Math.floor(i / SG); sandX[i] = -60 + (gx + hash(i * 3.3)) / SG * 2040; sandY[i] = -40 + (gy + hash(i * 5.7)) / (N / SG) * 1160; }
  S.sand = (t, { P, B, C }) => {
    const fz = footZoom(t);
    const restamp = t > T.stepIn - 0.1 && t < T.stepIn + 0.6 ? 1 - clamp((t - T.stepIn + 0.1) / 0.3) : 0; // last print smoothed out, then pressed again
    const press6 = t >= T.stepIn + 0.2 ? easeOut(clamp((t - T.stepIn - 0.2) / 0.7)) : 1;
    for (let i = 0; i < N; i++) {
      let x = sandX[i], y = sandY[i], b = 0.045 * (0.7 + 0.6 * hash(i * 4.1));
      // wind ripples: orderly stripes that a footprint destroys
      let rip = 0.55 + 0.9 * (0.5 + 0.5 * Math.sin((x * 0.85 + y * 0.35) / 16 + Math.sin(y / 110 + x / 400) * 2.2)) ** 2;
      for (let k = 0; k < PRINTS.length; k++) {
        const pr = PRINTS[k];
        const dx = x - pr.x, dy = y - pr.y;
        if (Math.abs(dx) > 180 || Math.abs(dy) > 120) continue;
        let p = easeOut(clamp((t - pr.at) / 0.35));
        if (k === FOOT_ZOOM.k && t > T.stepIn - 0.1) p = restamp > 0 ? restamp * p : press6;
        if (p <= 0) continue;
        const ca = Math.cos(pr.ang), sa = Math.sin(pr.ang);
        const u = dx * ca + dy * sa, v = -dx * sa + dy * ca;
        const f = footIn(u / FS, v / FS);
        if (f < 1) { // pushed out towards the rim, with a random jostle ("挤乱")
          const push = (1 - f) * 26 * p, ang = Math.atan2(v, u + 16);
          const jx = (hash(i * 1.9 + k) - 0.5) * 14 * p, jy = (hash(i * 2.3 + k) - 0.5) * 14 * p;
          x += (Math.cos(ang) * ca - Math.sin(ang) * sa) * push + jx; y += (Math.cos(ang) * sa + Math.sin(ang) * ca) * push + jy;
          b *= 1 - 0.8 * p; rip = 1;
        } else if (f < 1.7) { b *= 1 + 1.8 * p * (1.7 - f) / 0.7; rip = 1; } // the raised rim catches the light
      }
      const X = fz.cx + (x - fz.cx) * fz.z + (960 - fz.cx) * fz.e, Y = fz.cy + (y - fz.cy) * fz.z + (520 - fz.cy) * fz.e;
      P[i * 3] = wx(X); P[i * 3 + 1] = wy(Y); P[i * 3 + 2] = (hash(i * 6.2) - 0.5) * 0.04;
      B[i] = b * rip;
      C[i * 3] = 0.95; C[i * 3 + 1] = 0.78; C[i * 3 + 2] = 0.52;
    }
  };

  // memory: footprints inside the brain
  const brainPts = (() => { // sample the brain silhouette mask
    const mk = m.brain, r = rng(91), out = new Float32Array(N * 2);
    for (let i = 0; i < N; i++) {
      const src = r() < 0.35 && mk.edge.length ? mk.edge : mk.inside;
      const k = src[Math.floor(r() * src.length)];
      out[i * 2] = 960 + ((k % mk.px) + r() - 0.5 - mk.px / 2) / mk.px * 700;
      out[i * 2 + 1] = 500 + (Math.floor(k / mk.px) + r() - 0.5 - mk.px / 2) / mk.px * 700;
    }
    return out;
  })();
  S.brain = (t, { P, B, C }) => {
    const flowing = t < T.flow ? t : T.flow; // "可时间，真的在流吗？" — the flow stops
    for (let i = 0; i < N; i++) {
      const x = brainPts[i * 2], y = brainPts[i * 2 + 1];
      P[i * 3] = wx(x); P[i * 3 + 1] = wy(y); P[i * 3 + 2] = gauss(i, 3) * 0.05;
      const wave = Math.max(0, Math.sin((x - 600) / 90 - flowing * 3.2)) ** 6;
      const flowOn = clamp((t - T.feel) / 0.8);
      B[i] = 0.035 * (1 + 2.5 * wave * flowOn);
      C[i * 3] = 1; C[i * 3 + 1] = 0.74; C[i * 3 + 2] = 0.55;
    }
  };

  // stars
  S.stars = (t, { P, B, C }) => {
    for (let i = 0; i < N; i++) {
      const s = hash(i * 0.731), s2 = hash(i * 3.3), s3 = hash(i * 7.7);
      P[i * 3] = (s - 0.5) * 2.6 * HALF_W * 1.4; P[i * 3 + 1] = (s2 - 0.5) * 2.6 * HALF_H * 1.2; P[i * 3 + 2] = -5 + s3 * 5.6;
      const bright = hash(i * 4.2) < 0.02;
      B[i] = (bright ? 0.12 : 0.016) * (0.7 + 0.3 * Math.sin(t * (1 + s * 2) + i));
      if (hash(i * 9.1) < 0.3) { C[i * 3] = 0.6; C[i * 3 + 1] = 0.75; C[i * 3 + 2] = 1; } else setGold(C, i, s3);
    }
  };
  S.starsDim = (t, o) => { S.stars(t, o); for (let i = 0; i < N; i++) o.B[i] *= 0.45; };

  // Sengzhao: the river rushes — then nothing moves
  S.riverS = river({ y: 600, slope: () => 0, speed: 5, freeze: T.noDrop + 0.5, thick: 2.0, b: 0.32 });
  S.pointS = point(960, 324, 0.012, 5);

  void T_END;
  return S;
};

// ───────── the sequence: [time, state, morph seconds] ─────────
export const SEQ: [number, string, number][] = [
  [0, "off", 0],
  [T.same + 0.05, "riverTitle", 0.01],
  [T.balls - 0.1, "balls", 1.7],
  [T.laws + 0.3, "dust", 1.6],
  [T.where - 0.1, "deck", 1.4],
  [T.fresh - 0.3, "off", 0.9],
  [T.onePath - 0.2, "fan", 0.4],
  [T.ink - 0.5, "pointC", 0.8],
  [T.ink + 0.6, "off", 0.3],
  [T.name - 0.1, "inkBlobB", 0.6],
  [T.name + 0.6, "shang", 2.6],
  [T.boltz - 0.2, "dust", 1.8],
  [T.sun - 0.2, "sun", 1.0],
  [T.tail - 0.4, "pointDeck", 2.2],
  [T.shuffle - 0.4, "off", 0.6],
  [T.uni - 0.6, "deck2", 0.8],
  [T.uni + 0.3, "sea", 2.6],
  [T.since - 0.1, "cosmos", 0.2],
  [T.who + 0.2, "pointU", 2.6],
  [T.conf - 0.3, "off", 0.8],
  [T.river - 0.4, "riverP", 1.6],
  [T.today + 2.6, "pointR", 1.2],
  [T.more + 0.4, "sand", 2.0],
  [T.memory - 0.2, "brain", 1.6],
  [T.flow + 1.4, "stars", 2.0],
  [T.rel, "starsDim", 1.0],
  [T.seng - 0.6, "off", 0.8],
  [T.rush - 0.6, "riverS", 1.0],
  [T.argue + 2.6, "pointS", 1.2],
  [T.backInk + 0.3, "off", 0.2],
  [T.late - 0.3, "inkBlobEnd", 0.6],
  [T.late + 0.4, "stars", 2.8],
  [T.dunno - 0.3, "stars", 0.01],
];
