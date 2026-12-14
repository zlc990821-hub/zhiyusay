// 全片共用的画法：光球、那一缕光、光幕（低一层的界面）、山河、台阶、大脑、念头泡、钟、文字。
// 颜色的意思和 light.ts 一致：金 = 画出来的世界（第 3 层）；月白 = 看的那一个（第 6 层）。
import {clamp, ease, hash, lerp, ramp} from '../engine/motion';
import {G, Fig, figurePaths, drawFigure, drawObserver} from './light';

export {figurePaths, drawFigure, drawObserver};
export type {G, Fig};

export const GOLDC = '232,190,114';
export const MOONC = '200,222,255';
export const IVORYC = '244,234,214';
export const DIMC = '169,159,140';
export const REDC = '207,92,70';

// 镜头：把世界坐标 (cx, cy) 放到屏幕中心，放大 z 倍
export const cam = (g: G, z: number, cx: number, cy: number) => g.setTransform(z, 0, 0, z, 960 - cx * z, 540 - cy * z);
export const screen = (g: G) => g.setTransform(1, 0, 0, 1, 0, 0);

// ---------- 文字 ----------
type TextOpt = {align?: CanvasTextAlign; weight?: number; font?: string; glow?: number; col?: string; base?: CanvasTextBaseline; spacing?: number};
export function text(g: G, s: string, x: number, y: number, size: number, a: number, o: TextOpt = {}) {
  if (a <= 0.004) return;
  g.save();
  g.textAlign = o.align ?? 'center';
  g.textBaseline = o.base ?? 'middle';
  g.font = `${o.weight ?? 700} ${size}px ${o.font ?? '"Noto Serif SC"'}`;
  if (o.spacing) (g as any).letterSpacing = `${o.spacing}px`;
  g.fillStyle = `rgba(${o.col ?? IVORYC},${a})`;
  if (o.glow) {
    g.shadowColor = `rgba(${o.col ?? GOLDC},${0.8 * a})`;
    g.shadowBlur = o.glow;
  }
  g.fillText(s, x, y);
  g.restore();
}

// 发光的线：一层宽的柔光 + 一层细的亮芯
export function glowStroke(g: G, path: Path2D, col: string, a: number, w = 2.4, blur = 14) {
  if (a <= 0.004) return;
  g.save();
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.strokeStyle = `rgba(${col},${0.22 * a})`;
  g.lineWidth = w * 4;
  g.stroke(path);
  g.strokeStyle = `rgba(${col},${0.95 * a})`;
  g.lineWidth = w;
  g.shadowColor = `rgba(${col},${0.9 * a})`;
  g.shadowBlur = blur;
  g.stroke(path);
  g.restore();
}

// 一条折线，按进度 prog 画出来（0–1）
export function polyPath(pts: [number, number][], prog = 1, smooth = false) {
  const p = new Path2D();
  if (pts.length < 2) return p;
  const segs = pts.length - 1;
  const lim = prog * segs;
  p.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < segs; i++) {
    if (i >= lim) break;
    const k = Math.min(1, lim - i);
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    const x = lerp(x0, x1, k);
    const y = lerp(y0, y1, k);
    if (smooth && k === 1 && i + 1 < segs) {
      const [x2, y2] = pts[i + 2];
      p.quadraticCurveTo(x1, y1, (x1 + x2) / 2, (y1 + y2) / 2);
    } else p.lineTo(x, y);
  }
  return p;
}

// 柔光点
export function dot(g: G, x: number, y: number, r: number, col: string, a: number) {
  if (a <= 0.004 || r <= 0) return;
  const rg = g.createRadialGradient(x, y, 0, x, y, r);
  rg.addColorStop(0, `rgba(${col},${a})`);
  rg.addColorStop(0.35, `rgba(${col},${0.4 * a})`);
  rg.addColorStop(1, `rgba(${col},0)`);
  g.fillStyle = rg;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
}

// ---------- 光球（更高处那颗球）----------
// vib：激荡程度 0–1；glow：向外发光 0–1
export function drawSphere(g: G, x: number, y: number, r: number, t: number, a = 1, vib = 0, glow = 0) {
  if (a <= 0.004 || r < 1) return;
  const rr = r * (1 + 0.022 * vib * Math.sin(t * 97));
  g.save();
  // 光晕
  const R = rr * (2.4 + glow * 2.2);
  const halo = g.createRadialGradient(x, y, rr * 0.6, x, y, R);
  halo.addColorStop(0, `rgba(${MOONC},${(0.28 + 0.32 * glow) * a})`);
  halo.addColorStop(1, `rgba(${MOONC},0)`);
  g.fillStyle = halo;
  g.beginPath();
  g.arc(x, y, R, 0, Math.PI * 2);
  g.fill();
  // 球体：左上亮、右下暗
  const body = g.createRadialGradient(x - rr * 0.35, y - rr * 0.4, rr * 0.05, x, y, rr);
  body.addColorStop(0, `rgba(245,250,255,${0.95 * a})`);
  body.addColorStop(0.45, `rgba(170,200,245,${0.55 * a})`);
  body.addColorStop(1, `rgba(60,90,150,${0.35 * a})`);
  g.fillStyle = body;
  g.beginPath();
  g.arc(x, y, rr, 0, Math.PI * 2);
  g.fill();
  // 经纬线
  g.save();
  g.beginPath();
  g.arc(x, y, rr, 0, Math.PI * 2);
  g.clip();
  g.lineWidth = Math.max(1, rr / 110);
  for (let i = -3; i <= 3; i++) {
    const phi = (i / 4) * (Math.PI / 2);
    const cy = y + Math.sin(phi) * rr;
    const rx = Math.cos(phi) * rr;
    g.strokeStyle = `rgba(235,245,255,${0.35 * a})`;
    g.beginPath();
    g.ellipse(x, cy, rx, rx * 0.22, 0, 0, Math.PI * 2);
    g.stroke();
  }
  for (let i = 0; i < 6; i++) {
    const th = (i / 6) * Math.PI + t * 0.35;
    const rx = Math.abs(Math.cos(th)) * rr;
    g.strokeStyle = `rgba(235,245,255,${(0.18 + 0.22 * Math.abs(Math.sin(th))) * a})`;
    g.beginPath();
    g.ellipse(x, y, rx, rr, 0, 0, Math.PI * 2);
    g.stroke();
  }
  g.restore();
  // 激荡时的重影
  if (vib > 0.01) {
    for (let k = 0; k < 4; k++) {
      const dx = Math.sin(t * 53 + k * 2.1) * vib * rr * 0.07;
      const dy = Math.cos(t * 47 + k * 1.3) * vib * rr * 0.07;
      g.strokeStyle = `rgba(${MOONC},${0.35 * vib * a})`;
      g.lineWidth = 2;
      g.beginPath();
      g.arc(x + dx, y + dy, rr * (1 + 0.03 * vib * Math.sin(t * 71 + k)), 0, Math.PI * 2);
      g.stroke();
    }
  }
  // 边缘
  g.strokeStyle = `rgba(230,242,255,${0.9 * a})`;
  g.lineWidth = 2.4;
  g.shadowColor = `rgba(${MOONC},0.9)`;
  g.shadowBlur = 22;
  g.beginPath();
  g.arc(x, y, rr, 0, Math.PI * 2);
  g.stroke();
  g.restore();
}

// 球往外甩的一圈圈光：每 period 秒一圈，从 t0 开始
export function drawEmit(g: G, x: number, y: number, r: number, t: number, t0: number, a: number, period = 0.53, reach = 520, col = MOONC) {
  if (a <= 0.004 || t < t0) return;
  const n = 4;
  for (let k = 0; k < n; k++) {
    const p = ((t - t0) / period / n + k / n) % 1;
    if (t - p * period * n < t0) continue; // 这一圈还没发出来
    const rad = r + p * reach;
    g.save();
    g.strokeStyle = `rgba(${col},${0.55 * (1 - p) ** 1.5 * a})`;
    g.lineWidth = 3 * (1 - p) + 1;
    g.shadowColor = `rgba(${col},0.8)`;
    g.shadowBlur = 16;
    g.beginPath();
    g.arc(x, y, rad, 0, Math.PI * 2);
    g.stroke();
    g.restore();
  }
}

// ---------- 那一缕光（月白）----------
// 从 (x1,y1) 往 (x2,y2) 画，prog 是画到哪；上面有亮点往下流
export function drawStrand(g: G, x1: number, y1: number, x2: number, y2: number, a: number, t: number, prog = 1, w = 2) {
  if (a <= 0.004 || prog <= 0) return;
  const xe = lerp(x1, x2, prog);
  const ye = lerp(y1, y2, prog);
  g.save();
  g.lineCap = 'round';
  g.strokeStyle = `rgba(${MOONC},${0.18 * a})`;
  g.lineWidth = w * 6;
  g.beginPath();
  g.moveTo(x1, y1);
  g.lineTo(xe, ye);
  g.stroke();
  g.strokeStyle = `rgba(228,240,255,${0.95 * a})`;
  g.lineWidth = w;
  g.shadowColor = `rgba(${MOONC},0.95)`;
  g.shadowBlur = 16;
  g.beginPath();
  g.moveTo(x1, y1);
  g.lineTo(xe, ye);
  g.stroke();
  g.restore();
  for (let k = 0; k < 7; k++) {
    const p = ((t * 0.45 + k / 7) % 1) * prog;
    dot(g, lerp(x1, x2, p), lerp(y1, y2, p), 9 + 3 * w, '235,245,255', 0.8 * a * Math.sin(Math.PI * (p / Math.max(prog, 0.01))));
  }
  dot(g, xe, ye, 14 + 4 * w, '235,245,255', 0.9 * a * (prog < 1 ? 1 : 0));
}

// ---------- 光幕：低一层的界面，透视的平面 ----------
export type Plane = {cx: number; yn: number; yf: number; wn: number; wf: number};
// u：左右 -1..1；v：远近 0（近）..1（远）。返回屏幕坐标和这里的缩放 s
export function pp(P: Plane, u: number, v: number): [number, number, number] {
  const sf = P.wf / P.wn;
  const s = 1 / (1 + v * (1 / sf - 1));
  const y = P.yf + ((P.yn - P.yf) * (s - sf)) / (1 - sf);
  return [P.cx + u * P.wn * s, y, s];
}
export function drawPlane(g: G, P: Plane, a: number, t: number, grid = 12, col = GOLDC) {
  if (a <= 0.004) return;
  g.save();
  const c = [pp(P, -1, 0), pp(P, 1, 0), pp(P, 1, 1), pp(P, -1, 1)];
  const lg = g.createLinearGradient(0, P.yn, 0, P.yf);
  lg.addColorStop(0, `rgba(${col},${0.1 * a})`);
  lg.addColorStop(1, `rgba(${col},0.0)`);
  g.fillStyle = lg;
  g.beginPath();
  c.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.fill();
  g.lineWidth = 1.2;
  for (let i = 0; i <= grid; i++) {
    const u = -1 + (2 * i) / grid;
    const [x0, y0] = pp(P, u, 0);
    const [x1, y1] = pp(P, u, 1);
    const lg2 = g.createLinearGradient(x0, y0, x1, y1);
    lg2.addColorStop(0, `rgba(${col},${0.32 * a})`);
    lg2.addColorStop(1, `rgba(${col},0)`);
    g.strokeStyle = lg2;
    g.beginPath();
    g.moveTo(x0, y0);
    g.lineTo(x1, y1);
    g.stroke();
  }
  // 横线往远处流：时间往前走
  for (let j = 0; j < 9; j++) {
    const v = ((j + t * 0.25) % 9) / 9;
    const [x0, y0] = pp(P, -1, v);
    const [x1] = pp(P, 1, v);
    g.strokeStyle = `rgba(${col},${0.3 * (1 - v) * a})`;
    g.beginPath();
    g.moveTo(x0, y0);
    g.lineTo(x1, y0);
    g.stroke();
  }
  // 近边一条亮线
  const [nx0, ny] = pp(P, -1, 0);
  const [nx1] = pp(P, 1, 0);
  const edge = new Path2D();
  edge.moveTo(nx0, ny);
  edge.lineTo(nx1, ny);
  glowStroke(g, edge, col, 0.55 * a, 1.6, 10);
  g.restore();
}

// 光幕上立起来的山：pts 是 [u, 高度 0–1]，站在远近 v 处
export function ridgePts(P: Plane, v: number, pts: [number, number][], H: number): [number, number][] {
  return pts.map(([u, h]) => {
    const [x, y, s] = pp(P, u, v);
    return [x, y - h * H * s];
  });
}
export function drawRidge(g: G, pts: [number, number][], a: number, prog = 1, col = GOLDC, w = 2.4) {
  if (a <= 0.004 || prog <= 0) return;
  // 山体：从山脊往下淡出的填充
  if (prog >= 1) {
    let top = 1e9;
    let bot = -1e9;
    pts.forEach(([, y]) => {
      top = Math.min(top, y);
      bot = Math.max(bot, y);
    });
    const fill = new Path2D();
    fill.moveTo(pts[0][0], bot);
    pts.forEach(([x, y]) => fill.lineTo(x, y));
    fill.lineTo(pts[pts.length - 1][0], bot);
    fill.closePath();
    const lg = g.createLinearGradient(0, top, 0, bot);
    lg.addColorStop(0, `rgba(${col},${0.16 * a})`);
    lg.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = lg;
    g.fill(fill);
  }
  glowStroke(g, polyPath(pts, prog), col, a, w, 12);
}
// 一条河：在光幕上的一串 [u, v]，水流的亮点沿着走
export function drawRiver(g: G, P: Plane, pts: [number, number][], a: number, t: number, prog = 1, col = GOLDC) {
  if (a <= 0.004 || prog <= 0) return;
  const sp = pts.map(([u, v]) => pp(P, u, v));
  const path = polyPath(sp.map(([x, y]) => [x, y] as [number, number]), prog, true);
  g.save();
  g.lineCap = 'round';
  g.strokeStyle = `rgba(${col},${0.12 * a})`;
  g.lineWidth = 22;
  g.stroke(path);
  g.restore();
  glowStroke(g, path, col, 0.8 * a, 1.8, 10);
  for (let k = 0; k < 10; k++) {
    const p = ((t * 0.12 + k / 10) % 1) * prog * (sp.length - 1);
    const i = Math.floor(p);
    if (i >= sp.length - 1) continue;
    const f = p - i;
    dot(g, lerp(sp[i][0], sp[i + 1][0], f), lerp(sp[i][1], sp[i + 1][1], f), 10 * sp[i][2], '255,236,190', 0.8 * a);
  }
}

// 光幕上一个世界：远山、近山、一条河（不同场景复用）
export const MOUNTAINS: [number, number][] = [
  [-1, 0.05], [-0.86, 0.3], [-0.74, 0.18], [-0.6, 0.62], [-0.48, 0.34], [-0.36, 0.5], [-0.22, 0.2], [-0.1, 0.28],
  [0.06, 0.12], [0.2, 0.42], [0.32, 0.86], [0.44, 0.48], [0.56, 0.66], [0.7, 0.3], [0.84, 0.44], [1, 0.08],
];
export const HILLS: [number, number][] = [
  [-1, 0.02], [-0.8, 0.22], [-0.62, 0.1], [-0.4, 0.3], [-0.2, 0.08], [0.25, 0.06], [0.45, 0.26], [0.66, 0.12], [0.85, 0.32], [1, 0.05],
];
export const RIVER: [number, number][] = [
  [-0.15, 0], [-0.05, 0.12], [-0.22, 0.25], [-0.05, 0.4], [0.12, 0.52], [0.02, 0.66], [0.15, 0.8],
];
export function drawWorld(g: G, P: Plane, a: number, t: number, prog = 1, H = 260) {
  drawRidge(g, ridgePts(P, 0.92, MOUNTAINS, H), 0.75 * a, prog, GOLDC, 2);
  drawRidge(g, ridgePts(P, 0.55, HILLS, H * 0.8), 0.9 * a, clamp(prog * 1.3 - 0.15), GOLDC, 2.2);
  drawRiver(g, P, RIVER, a, t, clamp(prog * 1.4 - 0.2));
}

// ---------- 光做的小人（便宜的画法，用在小尺寸和人群里）----------
export function drawFigureLite(g: G, fig: Fig, a: number, col = GOLDC, fill = 0.18) {
  if (a <= 0.004) return;
  g.save();
  g.fillStyle = `rgba(${col},${fill * a})`;
  g.fill(fig.both);
  g.strokeStyle = `rgba(${col},${0.9 * a})`;
  g.lineWidth = Math.max(1, 2.2 * Math.min(1, fig.s * 2));
  g.shadowColor = `rgba(${col},${0.8 * a})`;
  g.shadowBlur = 8;
  g.stroke(fig.both);
  g.restore();
}
// 人的眼睛后面（「看」的那一点）
export const eyeOf = (fig: Fig): [number, number] => [fig.cx, fig.headY - 6 * fig.s];

// ---------- 台阶 ----------
export type Step = {x: number; y: number; w: number; n: string};
export function drawSlab(g: G, s: Step, a: number, lit = 0, col = GOLDC, labelSize = 64) {
  if (a <= 0.004) return;
  const {x, y, w} = s;
  const d = w * 0.16; // 台面往后的深度
  const h = 26; // 前面的厚度
  const top = new Path2D();
  top.moveTo(x - w / 2, y);
  top.lineTo(x + w / 2, y);
  top.lineTo(x + w / 2 - d * 0.5, y - d);
  top.lineTo(x - w / 2 + d * 0.5, y - d);
  top.closePath();
  const front = new Path2D();
  front.rect(x - w / 2, y, w, h);
  g.save();
  const lg = g.createLinearGradient(0, y - d, 0, y);
  lg.addColorStop(0, `rgba(${col},${(0.05 + 0.25 * lit) * a})`);
  lg.addColorStop(1, `rgba(${col},${(0.14 + 0.35 * lit) * a})`);
  g.fillStyle = lg;
  g.fill(top);
  g.fillStyle = `rgba(${col},${(0.07 + 0.2 * lit) * a})`;
  g.fill(front);
  g.restore();
  glowStroke(g, top, col, (0.55 + 0.45 * lit) * a, 1.8, 10 + 14 * lit);
  glowStroke(g, front, col, (0.35 + 0.4 * lit) * a, 1.4, 8);
  if (lit > 0.01) {
    // 台面上一层光
    g.save();
    const rg = g.createRadialGradient(x, y - d / 2, 0, x, y - d / 2, w * 0.7);
    rg.addColorStop(0, `rgba(${col},${0.35 * lit * a})`);
    rg.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = rg;
    g.fillRect(x - w, y - d - w * 0.5, 2 * w, w);
    g.restore();
  }
  if (s.n) text(g, s.n, x, y + h + labelSize * 0.62, labelSize, (0.75 + 0.25 * lit) * a, {col: col === GOLDC ? '246,226,186' : '226,238,255', weight: 900, glow: 10 + 20 * lit});
}

// ---------- 几何：三角、六角、九点网 ----------
export function triPts(x: number, y: number, r: number, rot = 0): [number, number][] {
  return [0, 1, 2].map((i) => {
    const th = -Math.PI / 2 + rot + (i * 2 * Math.PI) / 3;
    return [x + Math.cos(th) * r, y + Math.sin(th) * r];
  });
}
export function closedPath(pts: [number, number][], prog = 1) {
  return polyPath([...pts, pts[0]], prog);
}

// ---------- 大脑（侧面，朝右）----------
const BRAIN: [number, number][] = [
  [-1.0, 0.08], [-0.96, -0.32], [-0.74, -0.66], [-0.36, -0.88], [0.1, -0.92], [0.52, -0.8], [0.84, -0.52], [1.0, -0.16],
  [0.96, 0.2], [0.76, 0.38], [0.5, 0.4], [0.36, 0.52], [0.1, 0.6], [-0.2, 0.54], [-0.46, 0.6], [-0.78, 0.5], [-0.96, 0.34],
];
function smoothClosed(P: [number, number][]) {
  const path = new Path2D();
  const n = P.length;
  path.moveTo(P[0][0], P[0][1]);
  for (let i = 0; i < n; i++) {
    const p0 = P[(i - 1 + n) % n];
    const p1 = P[i];
    const p2 = P[(i + 1) % n];
    const p3 = P[(i + 2) % n];
    path.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
  }
  path.closePath();
  return path;
}
export const DMN: [number, number][] = [
  [0.74, -0.2], // 内侧前额叶
  [-0.42, -0.38], // 后扣带 / 楔前叶
  [-0.62, 0.04], // 角回
  [0.02, 0.3], // 内侧颞叶
  [0.4, 0.18], // 颞叶外侧
];
// 画一个大脑线稿：中心 (x,y)，半宽 s；a 亮度；prog 轮廓画出的进度
export function drawBrain(g: G, x: number, y: number, s: number, a: number, t: number, prog = 1, col = GOLDC) {
  if (a <= 0.004) return;
  const P = BRAIN.map(([u, v]) => [x + u * s, y + v * s] as [number, number]);
  const outline = smoothClosed(P);
  g.save();
  // 体积
  const rg = g.createRadialGradient(x - s * 0.2, y - s * 0.3, 0, x, y, s * 1.1);
  rg.addColorStop(0, `rgba(${col},${0.2 * a * prog})`);
  rg.addColorStop(1, `rgba(${col},${0.03 * a * prog})`);
  g.fillStyle = rg;
  g.fill(outline);
  // 沟回：裁在轮廓里的波浪线
  g.save();
  g.clip(outline);
  g.lineWidth = 1.4;
  for (let k = 0; k < 7; k++) {
    const yy = y + (-0.75 + k * 0.2) * s;
    g.strokeStyle = `rgba(${col},${0.38 * a * prog})`;
    g.beginPath();
    for (let i = 0; i <= 60; i++) {
      const u = -1 + i / 30;
      const xx = x + u * s;
      const w = Math.sin(u * 9 + k * 1.7) * 0.06 * s + Math.sin(u * 23 + k) * 0.025 * s;
      if (i === 0) g.moveTo(xx, yy + w);
      else g.lineTo(xx, yy + w);
    }
    g.stroke();
  }
  // 外侧裂
  g.strokeStyle = `rgba(${col},${0.6 * a * prog})`;
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(x + 0.45 * s, y + 0.12 * s);
  g.bezierCurveTo(x + 0.1 * s, y - 0.05 * s, x - 0.2 * s, y - 0.05 * s, x - 0.45 * s, y - 0.25 * s);
  g.stroke();
  g.restore();
  // 小脑和脑干
  const cb = new Path2D();
  cb.ellipse(x - 0.6 * s, y + 0.62 * s, 0.3 * s, 0.16 * s, -0.15, 0, Math.PI * 2);
  g.fillStyle = `rgba(${col},${0.08 * a * prog})`;
  g.fill(cb);
  g.restore();
  glowStroke(g, cb, col, 0.6 * a * prog, 1.6, 8);
  const stem = new Path2D();
  stem.moveTo(x - 0.1 * s, y + 0.56 * s);
  stem.quadraticCurveTo(x - 0.12 * s, y + 0.85 * s, x - 0.2 * s, y + 1.1 * s);
  stem.moveTo(x - 0.3 * s, y + 0.56 * s);
  stem.quadraticCurveTo(x - 0.3 * s, y + 0.85 * s, x - 0.36 * s, y + 1.1 * s);
  glowStroke(g, stem, col, 0.6 * a * prog, 1.6, 8);
  g.save();
  g.setLineDash(prog < 1 ? [3000 * prog, 6000] : []);
  glowStroke(g, outline, col, a, 2.6, 16);
  g.restore();
  // 细细的神经元闪光
  for (let i = 0; i < 26; i++) {
    const u = hash(i * 3.1) * 1.8 - 0.9;
    const v = hash(i * 7.7) * 1.2 - 0.75;
    const tw = 0.5 + 0.5 * Math.sin(t * 3 + i * 1.9);
    dot(g, x + u * s, y + v * s, 7, '255,232,180', 0.5 * tw * a * prog);
  }
}
// 默认模式网络的星图：k 亮度（0–1），每个节点可以单独暗下去（off 是一个函数）
export function drawDMN(g: G, x: number, y: number, s: number, k: number, t: number, off: (i: number) => number = () => 1) {
  if (k <= 0.004) return;
  const N = DMN.map(([u, v]) => [x + u * s, y + v * s] as [number, number]);
  const pairs = [[0, 1], [1, 2], [0, 3], [3, 1], [0, 4], [4, 2], [3, 4]];
  pairs.forEach(([i, j]) => {
    const p = new Path2D();
    p.moveTo(N[i][0], N[i][1]);
    p.lineTo(N[j][0], N[j][1]);
    glowStroke(g, p, '255,226,160', 0.7 * k * Math.min(off(i), off(j)), 1.6, 10);
  });
  N.forEach(([nx, ny], i) => {
    const o = off(i) * k;
    dot(g, nx, ny, 40, '255,220,150', 0.7 * o * (0.85 + 0.15 * Math.sin(t * 5 + i)));
    dot(g, nx, ny, 9, '255,250,230', o);
  });
}

// ---------- 念头泡 ----------
export function drawBubble(g: G, x: number, y: number, r: number, a: number, s = '', col = GOLDC, size = 30) {
  if (a <= 0.004 || r <= 0.5) return;
  const p = new Path2D();
  p.arc(x, y, r, 0, Math.PI * 2);
  g.save();
  g.fillStyle = `rgba(${col},${0.1 * a})`;
  g.fill(p);
  g.restore();
  glowStroke(g, p, col, 0.85 * a, 1.8, 10);
  // 高光
  dot(g, x - r * 0.35, y - r * 0.4, r * 0.35, '255,245,220', 0.35 * a);
  if (s) text(g, s, x, y + 1, size, a, {col: '250,236,206', weight: 700});
}

// ---------- 钟 ----------
export function drawClock(g: G, x: number, y: number, time: string, label: string, a: number) {
  if (a <= 0.004) return;
  text(g, time, x, y, 58, 0.92 * a, {align: 'left', weight: 500});
  text(g, label, x + 2, y + 58, 34, 0.95 * a, {align: 'left', weight: 500, col: DIMC});
}

// ---------- 眼睛（纸外那只）----------
export function drawEye(g: G, x: number, y: number, w: number, a: number, t: number, open = 1) {
  if (a <= 0.004) return;
  const h = w * 0.42 * open;
  const p = new Path2D();
  p.moveTo(x - w, y);
  p.quadraticCurveTo(x, y - h * 1.6, x + w, y);
  p.quadraticCurveTo(x, y + h * 1.6, x - w, y);
  p.closePath();
  g.save();
  g.fillStyle = `rgba(${MOONC},${0.12 * a})`;
  g.fill(p);
  g.save();
  g.clip(p);
  dot(g, x, y, w * 0.9, '220,236,255', 0.6 * a);
  const ir = new Path2D();
  ir.arc(x, y, w * 0.34, 0, Math.PI * 2);
  glowStroke(g, ir, MOONC, a, 2.2, 14);
  dot(g, x, y, w * 0.16, '255,255,255', a);
  g.restore();
  g.restore();
  glowStroke(g, p, MOONC, a, 2.6, 18);
  // 睫毛般的光芒
  for (let i = 0; i < 9; i++) {
    const th = Math.PI + (i / 8) * Math.PI;
    const r0 = w * 1.08;
    const r1 = w * (1.2 + 0.06 * Math.sin(t * 2 + i));
    const q = new Path2D();
    q.moveTo(x + Math.cos(th) * r0, y + Math.sin(th) * r0 * 0.6);
    q.lineTo(x + Math.cos(th) * r1, y + Math.sin(th) * r1 * 0.6);
    glowStroke(g, q, MOONC, 0.5 * a * open, 1.4, 8);
  }
}

// ---------- 原文卡：一行古文，金色大字 ----------
export function drawQuote(g: G, s: string, x: number, y: number, size: number, a: number, k = 1) {
  if (a <= 0.004) return;
  g.save();
  g.font = `900 ${size}px "Noto Serif SC"`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const w = g.measureText(s).width;
  const lg = g.createLinearGradient(0, y - size / 2, 0, y + size / 2);
  lg.addColorStop(0, `rgba(255,246,228,${a})`);
  lg.addColorStop(0.55, `rgba(242,211,154,${a})`);
  lg.addColorStop(1, `rgba(201,148,78,${a})`);
  g.fillStyle = lg;
  g.shadowColor = `rgba(232,180,96,${0.55 * a})`;
  g.shadowBlur = 26;
  // 从左往右显出来
  g.beginPath();
  g.rect(x - w / 2 - 20, y - size, (w + 40) * clamp(k), size * 2);
  g.clip();
  g.fillText(s, x, y);
  g.restore();
  // 上下两条细线
  const lw = (w / 2 + 60) * ease.out3(clamp(k));
  for (const dy of [-size * 0.95, size * 0.95]) {
    const p = new Path2D();
    p.moveTo(x - lw, y + dy);
    p.lineTo(x + lw, y + dy);
    glowStroke(g, p, GOLDC, 0.45 * a, 1.2, 6);
  }
}

// 场景里的小工具：一段时间里淡入、到另一段时间淡出（秒）
export const win = (t: number, a: number, b: number, c = 1e9, d = 1e9, e = ease.out3) => Math.min(ramp(t, a, b, e), 1 - ramp(t, c, d, ease.in2));

// 光尘：飘在空中的金色或月白粒子
export function drawDust(g: G, t: number, a: number, n = 50, col = GOLDC, seed = 1, box: [number, number, number, number] = [0, 0, 1920, 1080]) {
  if (a <= 0.004) return;
  const [x0, y0, w, h] = box;
  for (let i = 0; i < n; i++) {
    const life = (t * 0.06 + hash(i * 5.3 + seed)) % 1;
    const x = x0 + hash(i * 1.7 + seed) * w + Math.sin(t * 0.5 + i) * 14;
    const y = y0 + h * (1 - life) - 30;
    const r = 2 + hash(i * 2.9 + seed) * 4;
    dot(g, x, y, r * 3, col, 0.5 * a * Math.sin(Math.PI * life));
  }
}

// 整体淡入淡出地画一个光做的人（drawFigure 的 b 是「睡着变暗」，不是透明度）
export function figure(g: G, fig: Fig, a: number, t: number, b = 1, dust = 0.3) {
  if (a <= 0.004) return;
  g.save();
  g.globalAlpha = Math.min(1, a);
  drawFigure(g, fig, b, t, dust);
  g.restore();
}

// 一个人站在台面上：脚踩在 (x, y)，身高 h 像素
export const standing = (x: number, y: number, h: number) => figurePaths(Math.round(x * 10) / 10, Math.round((y - h) * 10) / 10, Math.round((h / 962) * 1000) / 1000);
