// 「光」的画法：这期全片的画风。
// 世界由光组成，但光有三种样子：线（发光的轮廓和光轨，负责看清）、体（柔和的辉光和明暗，负责好看）、
// 粒（只在散开、凝聚、流动时用，颗粒大而少）。
// 颜色各有一个意思：金色 = 画（世界、身体、万物）；月白蓝 = 看的那一个（意识）。全片只有它是冷色。
import {hash} from '../engine/motion';

export const GOLD = '#E8BE72';
export const IVORY = '#F4EAD6';
export const MOON = '#BFD9FF';
export type G = CanvasRenderingContext2D;

// ---------- 人形（正面），右半边轮廓，左半边镜像 ----------
// 7.5 头身：头高 128，全身 962。肩宽约两个头宽，腰窄、胯略宽；手臂微微离开身体，腋下和手臂之间留缝，
// 中指尖到大腿中部；膝盖在 5.5 头左右。轮廓点用 Catmull-Rom 样条连成平滑曲线。
const HALF: [number, number][] = [
  [17, 124], [18, 137], [46, 151], [84, 164], [103, 180], [110, 206], [112, 258], [115, 318], [118, 380],
  [124, 448], [128, 516], [132, 556], [131, 604], [124, 636], [113, 634], [106, 600], [102, 530], [97, 460],
  [91, 386], [87, 322], [82, 268], [80, 292], [74, 342], [64, 388], [70, 432], [83, 476], [83, 520], [76, 600],
  [64, 700], [62, 760], [55, 830], [42, 914], [49, 944], [44, 962], [14, 962], [12, 930], [16, 860], [14, 790],
  [16, 700], [12, 600], [8, 520], [0, 490],
];
const BODY: [number, number][] = [...HALF, ...HALF.slice(0, -1).reverse().map(([x, y]) => [-x, y] as [number, number])];
export const FIG_H = 962; // 人从头顶到脚底的原始高度
const HEAD = {y: 64, rx: 45, ry: 63};

export type Fig = {body: Path2D; head: Path2D; both: Path2D; cx: number; top: number; s: number; headY: number; feetY: number; len: number};
const figCache = new Map<string, Fig>();
export function figurePaths(cx: number, top: number, s: number): Fig {
  const key = `${cx}|${top}|${s}`;
  const hit = figCache.get(key);
  if (hit) return hit;
  const P = BODY.map(([x, y]) => [cx + x * s, top + y * s]);
  const n = P.length;
  const body = new Path2D();
  let len = 0;
  let last = P[0];
  body.moveTo(P[0][0], P[0][1]);
  for (let i = 0; i < n; i++) {
    const p0 = P[(i - 1 + n) % n];
    const p1 = P[i];
    const p2 = P[(i + 1) % n];
    const p3 = P[(i + 2) % n];
    // Catmull-Rom → 三次贝塞尔
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    body.bezierCurveTo(c1[0], c1[1], c2[0], c2[1], p2[0], p2[1]);
    len += Math.hypot(p2[0] - last[0], p2[1] - last[1]);
    last = p2;
  }
  body.closePath();
  const headY = top + HEAD.y * s;
  const head = new Path2D();
  // 头：上面圆、下巴收窄一点
  const hx = HEAD.rx * s;
  const hy = HEAD.ry * s;
  head.moveTo(cx, headY - hy);
  head.bezierCurveTo(cx + hx * 1.05, headY - hy, cx + hx * 1.08, headY + hy * 0.2, cx + hx * 0.72, headY + hy * 0.72);
  head.bezierCurveTo(cx + hx * 0.45, headY + hy * 1.02, cx - hx * 0.45, headY + hy * 1.02, cx - hx * 0.72, headY + hy * 0.72);
  head.bezierCurveTo(cx - hx * 1.08, headY + hy * 0.2, cx - hx * 1.05, headY - hy, cx, headY - hy);
  head.closePath();
  len += 2 * Math.PI * Math.sqrt((hx * hx + hy * hy) / 2);
  const both = new Path2D();
  both.addPath(body);
  both.addPath(head);
  const fig = {body, head, both, cx, top, s, headY, feetY: top + FIG_H * s, len};
  figCache.set(key, fig);
  return fig;
}

// 一个光做的人。b：亮度 0–1（睡着时暗下去）；t：秒（光流和粒子按它走）；dust：飘散的粒子多少
// draw：轮廓线画出来的进度 0–1（开场时人被光一笔画出来）
export function drawFigure(g: G, fig: Fig, b: number, t: number, dust = 1, draw = 1) {
  const {cx, top, s, both, headY} = fig;
  const W = 300 * s;
  // 1 外辉光
  g.save();
  g.filter = 'blur(26px)';
  g.fillStyle = `rgba(232,180,96,${0.34 * b})`;
  g.fill(both);
  g.restore();
  // 2 体积：中间亮、两侧暗
  g.save();
  g.clip(both);
  const lg = g.createLinearGradient(cx - 125 * s, 0, cx + 125 * s, 0);
  lg.addColorStop(0, `rgba(120,80,40,${0.55 * b + 0.05})`);
  lg.addColorStop(0.35, `rgba(210,160,90,${0.3 * b + 0.02})`);
  lg.addColorStop(0.5, `rgba(250,215,150,${0.38 * b + 0.02})`);
  lg.addColorStop(0.65, `rgba(210,160,90,${0.3 * b + 0.02})`);
  lg.addColorStop(1, `rgba(110,72,36,${0.6 * b + 0.05})`);
  g.fillStyle = lg;
  g.fillRect(cx - W, top - 120 * s, 2 * W, (FIG_H + 240) * s);
  const rg = g.createRadialGradient(cx, top + 270 * s, 0, cx, top + 270 * s, 240 * s);
  rg.addColorStop(0, `rgba(255,235,190,${0.35 * b})`);
  rg.addColorStop(1, 'rgba(255,235,190,0)');
  g.fillStyle = rg;
  g.fillRect(cx - W, top - 120 * s, 2 * W, (FIG_H + 240) * s);
  // 3 身体里往上走的细光流
  g.lineCap = 'round';
  for (let k = 0; k < 16; k++) {
    const x0 = (k / 15 - 0.5) * 230 * s;
    const ph = k * 1.7;
    g.beginPath();
    for (let y = 0; y <= FIG_H; y += 12) {
      const x = cx + x0 * (0.55 + 0.45 * Math.sin(y / 300)) + Math.sin(y / 70 + ph + t * 1.6) * 8 * s;
      const yy = top + y * s;
      if (y === 0) g.moveTo(x, yy);
      else g.lineTo(x, yy);
    }
    g.strokeStyle = `rgba(255,222,160,${(0.1 + (k % 3 === 0 ? 0.14 : 0)) * b})`;
    g.lineWidth = 1.6;
    g.stroke();
  }
  // 光流上跑着的亮点：从脚往头走
  for (let k = 0; k < 10; k++) {
    const x0 = ((k * 0.37) % 1 - 0.5) * 200 * s;
    const y = FIG_H * (1 - ((t * 0.12 + hash(k * 9.1)) % 1));
    const x = cx + x0 * (0.55 + 0.45 * Math.sin(y / 300)) + Math.sin(y / 70 + k * 1.7 * 1.3 + t * 1.6) * 8 * s;
    const yy = top + y * s;
    const r = 9 * s;
    const pg = g.createRadialGradient(x, yy, 0, x, yy, r);
    pg.addColorStop(0, `rgba(255,240,205,${0.55 * b})`);
    pg.addColorStop(1, 'rgba(255,240,205,0)');
    g.fillStyle = pg;
    g.beginPath();
    g.arc(x, yy, r, 0, Math.PI * 2);
    g.fill();
  }
  // 脊柱那一束
  const sp = g.createLinearGradient(0, headY, 0, top + 470 * s);
  sp.addColorStop(0, `rgba(255,240,210,${0.9 * b})`);
  sp.addColorStop(1, 'rgba(255,240,210,0)');
  g.strokeStyle = sp;
  g.lineWidth = 3;
  g.shadowColor = '#FFD9A0';
  g.shadowBlur = 14 * b;
  g.beginPath();
  g.moveTo(cx, headY);
  g.lineTo(cx, top + 470 * s);
  g.stroke();
  g.restore();
  // 4 轮廓线：手机上一眼看清靠它
  const dash = draw < 1 ? [fig.len * draw, fig.len * 2] : [];
  g.save();
  g.setLineDash(dash);
  g.strokeStyle = `rgba(255,214,150,${0.35 * b + 0.04})`;
  g.lineWidth = 9;
  g.filter = 'blur(4px)';
  g.stroke(both);
  g.restore();
  g.save();
  g.setLineDash(dash);
  g.strokeStyle = `rgba(246,217,162,${0.92 * b + 0.12})`;
  g.lineWidth = 2.6;
  g.shadowColor = '#E8B866';
  g.shadowBlur = 16 * b;
  g.stroke(both);
  g.restore();
  // 5 少量粒子，从肩头往上飘散
  if (dust > 0) {
    for (let i = 0; i < 40; i++) {
      const side = hash(i * 3.3) < 0.5 ? -1 : 1;
      const life = (t * 0.22 + hash(i * 7.7)) % 1;
      const x = cx + side * (96 + life * 220 + hash(i * 1.9) * 40) * s + Math.sin(t * 0.8 + i) * 6;
      const y = top + (250 - life * 380 + hash(i * 5.1) * 70) * s;
      const rr = (2 + hash(i * 2.3) * 4) * (1 - life * 0.5);
      const a = Math.sin(Math.PI * life) * 0.85 * b * dust;
      const pg = g.createRadialGradient(x, y, 0, x, y, rr * 3);
      pg.addColorStop(0, `rgba(255,228,170,${a})`);
      pg.addColorStop(1, 'rgba(255,228,170,0)');
      g.fillStyle = pg;
      g.beginPath();
      g.arc(x, y, rr * 3, 0, Math.PI * 2);
      g.fill();
    }
  }
  // 6 脚下的光
  g.save();
  const fy = fig.feetY;
  const fl = g.createRadialGradient(cx, fy, 0, cx, fy, 200 * s);
  fl.addColorStop(0, `rgba(255,220,150,${0.45 * b})`);
  fl.addColorStop(1, 'rgba(255,220,150,0)');
  g.translate(cx, fy);
  g.scale(1, 0.16);
  g.translate(-cx, -fy);
  g.fillStyle = fl;
  g.beginPath();
  g.arc(cx, fy, 200 * s, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

// 「看」的那一点：月白蓝的光核 + 一道横向的星芒
export function drawObserver(g: G, x: number, y: number, k: number, R = 110) {
  if (k <= 0.001) return;
  g.save();
  const rg = g.createRadialGradient(x, y, 0, x, y, R * k);
  rg.addColorStop(0, 'rgba(235,245,255,1)');
  rg.addColorStop(0.08, 'rgba(200,225,255,0.95)');
  rg.addColorStop(0.3, 'rgba(150,190,255,0.30)');
  rg.addColorStop(1, 'rgba(150,190,255,0)');
  g.fillStyle = rg;
  g.beginPath();
  g.arc(x, y, R * k, 0, Math.PI * 2);
  g.fill();
  g.globalCompositeOperation = 'lighter';
  for (const [w, h, a] of [
    [170, 2.2, 0.55],
    [3, 70, 0.35],
  ]) {
    const lg = g.createRadialGradient(x, y, 0, x, y, Math.max(w, h) * k);
    lg.addColorStop(0, `rgba(210,230,255,${a * Math.min(1, k)})`);
    lg.addColorStop(1, 'rgba(210,230,255,0)');
    g.fillStyle = lg;
    g.fillRect(x - w * k, y - h * Math.min(1, k), 2 * w * k, 2 * h * Math.min(1, k));
  }
  g.globalCompositeOperation = 'source-over';
  g.fillStyle = `rgba(255,255,255,${Math.min(1, k)})`;
  g.beginPath();
  g.arc(x, y, 6 * Math.min(1.3, k), 0, Math.PI * 2);
  g.fill();
  g.restore();
}

// 一道光环：一圈淡的，上面跑着一段亮的弧
export function drawRing(g: G, x: number, y: number, r: number, a: number, spin: number, col = '200,222,255', lw = 4) {
  if (a <= 0.001 || r < 2) return;
  g.save();
  g.lineCap = 'round';
  g.strokeStyle = `rgba(${col},${0.22 * a})`;
  g.lineWidth = 1.5;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.stroke();
  const cg = g.createConicGradient(spin, x, y);
  cg.addColorStop(0, `rgba(${col},0)`);
  cg.addColorStop(0.22, `rgba(${col},${0.95 * a})`);
  cg.addColorStop(0.23, `rgba(${col},0)`);
  cg.addColorStop(1, `rgba(${col},0)`);
  g.strokeStyle = cg;
  g.lineWidth = lw;
  g.shadowColor = `rgba(${col},0.9)`;
  g.shadowBlur = 18;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.stroke();
  g.restore();
}
