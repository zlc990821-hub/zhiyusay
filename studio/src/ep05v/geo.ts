// 第 05 期 vibe 版的几何：手、胚胎的手板、半身像、侧面的脑。全部是确定的（固定种子），每帧只读不写。
import { rand } from "../brand/centrifuge";

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const ramp = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const sm = (x: number) => { const c = clamp(x); return c * c * (3 - 2 * c); };
export const eo3 = (x: number) => 1 - Math.pow(1 - clamp(x), 3);
export const eio = (x: number) => { const c = clamp(x); return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2; };
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
export const win = (t: number, s: number, e: number, fi = 0.3, fo = 0.3) => Math.min(sm(ramp(t, s, s + fi)), 1 - sm(ramp(t, e - fo, e)));
export { rand };

// 平滑噪声（一维）
export const nz = (x: number, seed = 1) => {
  const i = Math.floor(x), f = x - i;
  const a = rand(i, seed), b = rand(i + 1, seed);
  const u = f * f * (3 - 2 * f);
  return a + (b - a) * u - 0.5;
};

// ---------- 胶囊（线段加半径）----------
export type Seg = { ax: number; ay: number; bx: number; by: number; r0: number; r1: number };
export const segSD = (x: number, y: number, s: Seg) => {
  const dx = s.bx - s.ax, dy = s.by - s.ay;
  const u = clamp(((x - s.ax) * dx + (y - s.ay) * dy) / (dx * dx + dy * dy));
  const px = s.ax + u * dx, py = s.ay + u * dy;
  return Math.hypot(x - px, y - py) - lerp(s.r0, s.r1, u);
};

// ---------- 大人的手（掌心朝向观众，手指朝上）。原点在掌心，单位像素 ----------
export const FINGERS: Seg[] = [
  { ax: -100, ay: -95, bx: -132, by: -330, r0: 34, r1: 27 },
  { ax: -33, ay: -112, bx: -40, by: -386, r0: 35, r1: 28 },
  { ax: 35, ay: -106, bx: 56, by: -352, r0: 33, r1: 27 },
  { ax: 100, ay: -82, bx: 146, by: -282, r0: 29, r1: 23 },
  { ax: -118, ay: 70, bx: -276, by: -70, r0: 42, r1: 31 },
  { ax: 0, ay: 150, bx: 0, by: 380, r0: 118, r1: 112 },
];
export const handSD = (x: number, y: number) => {
  const px = Math.abs(x) / 150, py = Math.abs(y - 40) / 165;
  let d = (Math.pow(Math.pow(px, 3) + Math.pow(py, 3), 1 / 3) - 1) * 150;
  for (const f of FINGERS) d = Math.min(d, segSD(x, y, f));
  return d;
};

export type Cell = { x: number; y: number; r: number; e: number; r1: number; r2: number; r3: number; i: number };
const jitterCells = (x0: number, x1: number, y0: number, y1: number, step: number, sdf: (x: number, y: number) => number, salt: number, inset = -2) => {
  const out: Cell[] = [];
  let i = 0;
  for (let gy = y0; gy <= y1; gy += step) for (let gx = x0; gx <= x1; gx += step) {
    const k = i++;
    const x = gx + (rand(k, salt) - 0.5) * step * 0.62;
    const y = gy + (rand(k, salt + 1) - 0.5) * step * 0.62;
    const d = sdf(x, y);
    if (d < inset) out.push({ x, y, r: step * (0.34 + 0.14 * rand(k, salt + 2)), e: clamp(-d / 16), r1: rand(k, salt + 3), r2: rand(k, salt + 4), r3: rand(k, salt + 5), i: out.length });
  }
  return out;
};
export const HAND_CELLS: Cell[] = jitterCells(-330, 230, -420, 390, 12, handSD, 101);

// ---------- 胚胎的手板（发育约第 7 周）。原点在手板中心，R 是手板半径 ----------
export const ER = 200;
export const RAYS: Seg[] = [-1.22, -0.55, -0.12, 0.3, 0.72].map((a, k) => {
  const L = [0.98, 1.06, 1.1, 1.06, 1.0][k] * ER;
  return { ax: 0, ay: 0, bx: Math.sin(a) * L, by: -Math.cos(a) * L, r0: 0.16 * ER, r1: 0.12 * ER };
});
export const STALK: Seg = { ax: 0, ay: 0.6 * ER, bx: 0, by: 1.3 * ER, r0: 0.36 * ER, r1: 0.32 * ER };
export type ECell = Cell & { kind: 0 | 1 | 2; rn: number }; // 0 掌心和手腕 1 指芽 2 指缝（会死）
export const EMB_CELLS: ECell[] = (() => {
  const sdf = (x: number, y: number) => {
    let d = Math.hypot(x, y) - ER;
    for (const r of RAYS) d = Math.min(d, segSD(x, y, r));
    return Math.min(d, segSD(x, y, STALK));
  };
  return jitterCells(-260, 260, -270, 330, 11, sdf, 211).map((c) => {
    const rn = Math.hypot(c.x, c.y) / ER;
    let kind: 0 | 1 | 2 = 2;
    if (rn < 0.52 || segSD(c.x, c.y, STALK) < 0) kind = 0;
    else if (RAYS.some((r) => segSD(c.x, c.y, r) < 0)) kind = 1;
    return { ...c, kind, rn };
  });
})();

// ---------- 半身像（正面）。原点在胸口，头顶约 -402 ----------
export const HEAD = { x: 0, y: -300, rx: 80, ry: 102 };
export const bustPath = () => {
  const p = new Path2D();
  p.moveTo(-240, 330); p.lineTo(-246, 120);
  p.bezierCurveTo(-246, 40, -215, -60, -150, -88);
  p.bezierCurveTo(-110, -104, -62, -112, -42, -150);
  p.lineTo(-38, -215); p.lineTo(38, -215); p.lineTo(42, -150);
  p.bezierCurveTo(62, -112, 110, -104, 150, -88);
  p.bezierCurveTo(215, -60, 246, 40, 246, 120);
  p.lineTo(240, 330); p.closePath();
  p.ellipse(HEAD.x, HEAD.y, HEAD.rx, HEAD.ry, 0, 0, Math.PI * 2);
  return p;
};
// 只画轮廓用（头和身体分开描，避免脖子处的交叉线）
export const bustOutline = () => {
  const p = new Path2D();
  p.moveTo(-240, 330); p.lineTo(-246, 120);
  p.bezierCurveTo(-246, 40, -215, -60, -150, -88);
  p.bezierCurveTo(-110, -104, -62, -112, -42, -150);
  p.lineTo(-38, -205);
  p.ellipse(HEAD.x, HEAD.y, HEAD.rx, HEAD.ry, 0, Math.PI / 2 + 0.5, Math.PI / 2 - 0.5 + Math.PI * 2, false);
  p.lineTo(42, -150);
  p.bezierCurveTo(62, -112, 110, -104, 150, -88);
  p.bezierCurveTo(215, -60, 246, 40, 246, 120);
  p.lineTo(240, 330);
  return p;
};
let _bustPts: { x: number; y: number }[] | null = null;
export const bustPoints = (n: number) => {
  if (_bustPts && _bustPts.length >= n) return _bustPts;
  const c = document.createElement("canvas").getContext("2d")!;
  const p = bustPath();
  const pts: { x: number; y: number }[] = [];
  let k = 0;
  while (pts.length < n && k < n * 20) {
    const x = (rand(k, 307) - 0.5) * 500, y = -405 + rand(k, 311) * 700;
    k++;
    if (y > 260 && rand(k, 313) < (y - 260) / 70) continue;
    if (c.isPointInPath(p, x, y)) pts.push({ x, y });
  }
  _bustPts = pts;
  return pts;
};

// ---------- 侧面的脑（朝左）。归一化坐标，半宽 1 ----------
export const OUT: [number, number][] = [
  [-0.82, 0.18], [-0.97, -0.05], [-0.93, -0.35], [-0.72, -0.6], [-0.4, -0.76], [0.0, -0.8], [0.38, -0.72],
  [0.7, -0.52], [0.92, -0.22], [0.97, 0.08], [0.85, 0.28], [0.6, 0.34], [0.38, 0.33], [0.2, 0.42],
  [-0.05, 0.46], [-0.3, 0.42], [-0.55, 0.34], [-0.72, 0.3],
];
export const smoothClosed = (pts: [number, number][], s = 1, ox = 0, oy = 0) => {
  const p = new Path2D();
  const n = pts.length;
  const P = (i: number) => pts[(i + n) % n];
  p.moveTo(ox + P(0)[0] * s, oy + P(0)[1] * s);
  for (let i = 0; i < n; i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    p.bezierCurveTo(
      ox + (p1[0] + (p2[0] - p0[0]) / 6) * s, oy + (p1[1] + (p2[1] - p0[1]) / 6) * s,
      ox + (p2[0] - (p3[0] - p1[0]) / 6) * s, oy + (p2[1] - (p3[1] - p1[1]) / 6) * s,
      ox + p2[0] * s, oy + p2[1] * s);
  }
  p.closePath();
  return p;
};
export const brainPath = (s: number) => smoothClosed(OUT, s);
export const CEREBELLUM = { x: 0.62, y: 0.47, rx: 0.3, ry: 0.17, rot: -0.15 };
// 脑回：在轮廓里随机走的弯线（画的时候裁剪到轮廓内）
export const GYRI: [number, number][][] = (() => {
  const out: [number, number][][] = [];
  for (let k = 0; k < 70; k++) {
    let x = (rand(k, 401) - 0.5) * 1.8, y = (rand(k, 403) - 0.5) * 1.2 - 0.15;
    let h = rand(k, 405) * Math.PI * 2;
    const line: [number, number][] = [[x, y]];
    const n = 7 + Math.floor(rand(k, 407) * 8);
    for (let j = 0; j < n; j++) {
      h += (rand(k * 31 + j, 409) - 0.5) * 1.6;
      x += Math.cos(h) * 0.07; y += Math.sin(h) * 0.07;
      line.push([x, y]);
    }
    out.push(line);
  }
  return out;
})();

// ---------- 星空 ----------
export const STARS = Array.from({ length: 340 }, (_, i) => ({
  x: rand(i, 601) * 1920, y: rand(i, 603) * 1080, r: 0.5 + rand(i, 605) * 1.4, ph: rand(i, 607) * 6.28, b: 0.25 + 0.75 * Math.pow(rand(i, 609), 2),
}));
export const DUST = Array.from({ length: 34 }, (_, i) => ({
  x: rand(i, 701) * 1920, y: rand(i, 703) * 1080, r: 20 + rand(i, 705) * 70, vx: (rand(i, 707) - 0.5) * 9, vy: -2 - rand(i, 709) * 5, a: 0.02 + rand(i, 711) * 0.04,
}));
