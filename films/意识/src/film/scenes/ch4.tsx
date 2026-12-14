// 四 · 自我：光在第 3 层划出「我／非我」的线；走神时讲「我」的网亮；故事讲久了，光忘了自己是光；
// 外来的说法钻进来牵走「我」；「我」是谁不交给任何神、任何故事；看的那一个、身体、自我连成三角；吾丧我。
import {clamp, ease, hash, keyed, lerp, ramp} from '../../engine/motion';
import {BEAT} from '../beats';
import {A, B} from '../script';
import {
  G, GOLDC, MOONC, REDC, Plane, Step, closedPath, dot, drawBrain, drawBubble, drawDMN, drawObserver, drawPlane, drawQuote,
  drawSlab, drawStrand, drawWorld, eyeOf, figure, glowStroke, pp, screen, standing, text, win,
} from '../world';
import {mk} from './mk';

const FB = standing(960, 830, 480);
const [EX, EY] = eyeOf(FB);
const C = {x: 960, y: 572};
// 那条线（自我）：一个椭圆。jit：发抖；gap：留一个缺口（被钻进来时）
function selfLine(g: G, x: number, y: number, rx: number, ry: number, a: number, t: number, prog = 1, w = 2.4, jit = 0, col = GOLDC) {
  if (a <= 0.004 || prog <= 0) return;
  const p = new Path2D();
  const n = 120;
  for (let i = 0; i <= n * prog; i++) {
    const th = -Math.PI / 2 + (i / n) * Math.PI * 2;
    const j = jit * (Math.sin(th * 9 + t * 40) * 0.6 + Math.sin(th * 4 - t * 31) * 0.4) * 6;
    const px = x + Math.cos(th) * (rx + j);
    const py = y + Math.sin(th) * (ry + j);
    if (i === 0) p.moveTo(px, py);
    else p.lineTo(px, py);
  }
  glowStroke(g, p, col, a, w, 10 + 4 * w);
}
// 椭圆上角度 th 处的点
const onE = (rx: number, ry: number, th: number, cx = C.x, cy = C.y): [number, number] => [cx + Math.cos(th) * rx, cy + Math.sin(th) * ry];

// ---------------- Boundary：A67–B1 ----------------
const BUB: [string, number, number, number][] = [
  ['我想要', 1090, 300, 50],
  ['我怕', 838, 286, 42],
  ['我应该', 990, 200, 50],
  ['我不够好', 1150, 420, 56],
  ['他怎么看我', 790, 410, 64],
  ['我得赢', 1060, 120, 46],
  ['以后呢', 870, 150, 44],
  ['我是谁', 960, 330, 46],
];
function boundary(g: G, t: number) {
  screen(g);
  // 整组人和线：第 71 小节起往左让出位置，第 74 小节回到中间
  const dx = keyed(t, [[A(71) - 0.1, 0], [A(71) + 0.6, -420], [A(74), -420], [A(74) + 1.4, 0]]);
  const sc = keyed(t, [[A(71) - 0.1, 1], [A(71) + 0.6, 0.8], [A(74), 0.8], [A(74) + 1.4, 1]]);
  g.save();
  g.translate(C.x + dx, C.y);
  g.scale(sc, sc);
  g.translate(-C.x, -C.y);
  figure(g, FB, 1, t, 1, 0.2);
  const lit = ramp(t, A(69), A(69) + 0.5);
  selfLine(g, C.x, C.y, 330, 300, 0.7 + 0.3 * lit, t, ramp(t, A(67) + 0.1, A(67) + 1.3, ease.inOut2), 2.2 + 2 * lit);
  // 我 / 非我
  const la = ramp(t, A(68), A(68) + 0.4) * (1 - ramp(t, A(71) - 0.2, A(71) + 0.3));
  text(g, '我', 830, 470, 60, la, {col: '246,226,186', weight: 900, glow: 16});
  text(g, '非我', 1420, 300, 52, la * ramp(t, A(68, 2), A(68, 2) + 0.4), {col: '169,159,140', weight: 900});
  text(g, '非我', 500, 820, 52, la * ramp(t, A(68, 3), A(68, 3) + 0.4), {col: '169,159,140', weight: 900});
  // 光往外散，碰到线就弹回来
  const pa = ramp(t, A(70), A(70) + 0.4) * (1 - ramp(t, A(71), A(71) + 0.5));
  if (pa > 0) {
    for (let i = 0; i < 26; i++) {
      const th = (i / 26) * Math.PI * 2 + hash(i) * 0.2;
      const ph = (t * 0.9 + hash(i * 3.1)) % 1;
      const tri = 1 - Math.abs(2 * ph - 1);
      const [bx, by] = onE(320, 290, th);
      const x = lerp(C.x, bx, tri);
      const y = lerp(C.y - 40, by, tri);
      dot(g, x, y, 12, '255,232,180', 0.9 * pa);
      if (tri > 0.93) dot(g, bx, by, 30, '255,240,205', pa * (tri - 0.93) * 12);
    }
  }
  // 走神：头上冒出念头泡；故事讲久了，泡越来越多，盖住那一点
  const cover = ramp(t, A(74) + 0.3, B(1) - 0.3);
  drawObserver(g, EX, EY, 0.65 * (1 - 0.85 * cover), 90);
  BUB.forEach(([s, x, y, r], i) => {
    const at0 = i < 3 ? A(71) + 0.2 + i * BEAT : A(74) + 0.2 + (i - 3) * BEAT;
    const k = ramp(t, at0, at0 + 0.4, ease.back);
    const fade = i < 3 ? 1 - ramp(t, A(72) - 0.1, A(72) + 0.4) + ramp(t, A(74), A(74) + 0.5) : 1;
    const bob = Math.sin(t * 1.5 + i) * 6;
    drawBubble(g, x, y + bob, r * k, k * Math.min(1, fade), s, GOLDC, r > 50 ? 24 : 26);
  });
  g.restore();
  // 右边：讲「我」的那张网（Science 2007）
  const bA = win(t, A(71) + 0.2, A(71) + 0.8, A(72) - 0.2, A(72) + 0.3);
  if (bA > 0) {
    drawBrain(g, 1400, 420, 210, bA * 0.75, t, 1);
    drawDMN(g, 1400, 420, 210, bA * ramp(t, A(71) + 0.6, A(71) + 0.9), t);
    text(g, '讲「我」的那张网', 1400, 720, 38, bA, {col: '246,226,186', weight: 700, glow: 10});
  }
  // 近一半在走神（Science 2010）
  const dA = win(t, A(72) - 0.05, A(72) + 0.4, A(74) - 0.2, A(74) + 0.4);
  if (dA > 0) {
    const cx = 1400;
    const cy = 400;
    const R = 150;
    const pct = 0.469 * ramp(t, A(72) + 0.1, A(72) + 1.2, ease.inOut2);
    g.save();
    g.strokeStyle = `rgba(${GOLDC},${0.18 * dA})`;
    g.lineWidth = 22;
    g.beginPath();
    g.arc(cx, cy, R, 0, Math.PI * 2);
    g.stroke();
    g.restore();
    const arc = new Path2D();
    arc.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2);
    g.save();
    g.lineCap = 'butt';
    g.strokeStyle = `rgba(255,214,140,${0.95 * dA})`;
    g.lineWidth = 22;
    g.shadowColor = `rgba(${GOLDC},0.9)`;
    g.shadowBlur = 18;
    g.stroke(arc);
    g.restore();
    text(g, `${(pct * 100).toFixed(1)}%`, cx, cy - 6, 70, dA, {col: '246,226,186', weight: 900, glow: 14});
    text(g, '的时候在走神', cx, cy + 56, 28, dA, {col: '169,159,140', weight: 500, font: '"Noto Sans SC"'});
    // 心情线
    const mA = dA * ramp(t, A(73), A(73) + 0.4);
    if (mA > 0) {
      const x0 = 1230;
      const x1 = 1570;
      const y0 = 650;
      const y1 = 735;
      const pr = ramp(t, A(73), A(73) + 0.8, ease.inOut2);
      const p = new Path2D();
      p.moveTo(x0, y0);
      p.bezierCurveTo(x0 + 120, y0, x1 - 140, y1 * pr + y0 * (1 - pr), lerp(x0, x1, pr), lerp(y0, y1, pr));
      glowStroke(g, p, '255,214,140', mA, 2.4, 10);
      dot(g, x0, y0, 16, '255,240,205', mA);
      dot(g, lerp(x0, x1, pr), lerp(y0, y1, pr), 16, '255,240,205', mA);
      text(g, '心情', x0 - 30, y0 - 46, 28, mA, {align: 'left', col: '169,159,140', weight: 500, font: '"Noto Sans SC"'});
      text(g, '专注', x0, y0 + 40, 28, mA, {col: '244,234,214', weight: 700});
      text(g, '走神', x1, y1 + 40, 28, mA * pr, {col: '244,234,214', weight: 700});
    }
  }
}
export const Boundary = mk(boundary);

// ---------------- Hijack：B1–B9 ----------------
const FEARS: [string, number][] = [['怕老', Math.PI * 1.05], ['怕输', -0.15], ['怕被忘掉', 0.55]];
// 外来的光丝：从画外伸进来，尖端沿着线找缺口
const THREADS = [
  {from: [-60, 140] as [number, number], via: [420, 120] as [number, number], ph: 0, label: '你是某某神转世', lx: 420, ly: 200},
  {from: [1980, 180] as [number, number], via: [1500, 120] as [number, number], ph: 1.7, label: '你身负天命', lx: 1520, ly: 220},
];
function threadPath(from: [number, number], via: [number, number], tip: [number, number], prog: number) {
  const p = new Path2D();
  p.moveTo(from[0], from[1]);
  const N = 30;
  for (let i = 1; i <= N * prog; i++) {
    const u = i / N;
    const x = (1 - u) * (1 - u) * from[0] + 2 * u * (1 - u) * via[0] + u * u * tip[0];
    const y = (1 - u) * (1 - u) * from[1] + 2 * u * (1 - u) * via[1] + u * u * tip[1];
    p.lineTo(x, y);
  }
  return p;
}
function hijackState(t: number) {
  // 线收紧到人身边
  const tight = ramp(t, B(1) + 0.1, B(2) + 0.6, ease.inOut2);
  const rx = lerp(330, 165, tight);
  const ry = lerp(300, 285, tight);
  return {rx, ry, tight};
}
function hijack(g: G, t: number) {
  screen(g);
  const {rx, ry, tight} = hijackState(t);
  // 发抖：怕一个压上来抖一下
  let jit = 0;
  FEARS.forEach((_, i) => {
    const h = B(3) + i * BEAT;
    jit += Math.max(0, 1 - Math.abs(t - h - 0.15) / 0.35) * 1.2;
  });
  jit += 0.25 * ramp(t, B(3), B(3) + 0.3);
  figure(g, FB, 1, t, 1 - 0.35 * tight, 0.1);
  // 「我」被牵走：光点从眼睛后面被拉向左边那根光丝
  const pull = ramp(t, B(8) + 0.4, B(9) - 0.05, ease.in2);
  const dpx = lerp(EX, EX - 170, pull);
  const dpy = lerp(EY, EY - 40, pull);
  const gold = tight;
  drawObserver(g, dpx, dpy, 0.6 * (1 - 0.7 * gold), 90);
  dot(g, dpx, dpy, 34, '255,214,140', 0.9 * gold);
  dot(g, dpx, dpy, 7, '255,245,220', gold);
  selfLine(g, C.x, C.y, rx, ry, 0.95, t, 1, 2.8, jit);
  // 怕老、怕输、怕被忘掉：从外面压到线上
  FEARS.forEach(([s, th], i) => {
    const at0 = B(3) + i * BEAT;
    const k = ramp(t, at0 - 0.15, at0 + 0.15, ease.in2);
    if (k <= 0) return;
    const [bx, by] = onE(rx + 70, ry + 50, th);
    const [fx, fy] = onE(rx + 380, ry + 220, th);
    const x = lerp(fx, bx, k);
    const y = lerp(fy, by, k);
    text(g, s, x, y, 46, Math.min(1, k * 2) * (0.85 + 0.15 * Math.sin(t * 9 + i)), {col: '244,234,214', weight: 900, glow: 10});
  });
  // 外来的光丝
  THREADS.forEach((T, i) => {
    const prog = ramp(t, B(5) + i * 0.25, B(6) + i * 0.25, ease.inOut2);
    if (prog <= 0) return;
    let th = i === 0 ? Math.PI * 1.25 + Math.sin(t * 1.7 + T.ph) * 0.35 : -Math.PI * 0.25 + Math.sin(t * 1.5 + T.ph) * 0.35;
    let tip = onE(rx + 14, ry + 14, th);
    if (i === 0) {
      // 第 8 小节：钻进线里，牵住光点
      const into = ramp(t, B(8), B(8) + 0.5, ease.inOut2);
      th = lerp(th, Math.PI * 1.3, into);
      const edge = onE(rx + 14, ry + 14, th);
      tip = [lerp(edge[0], dpx, into), lerp(edge[1], dpy, into)];
    }
    const p = threadPath(T.from, T.via, tip, prog);
    glowStroke(g, p, REDC, 0.9, 2, 12);
    if (prog >= 1) dot(g, tip[0], tip[1], 24, '255,170,140', 0.9);
    text(g, `「${T.label}」`, T.lx, T.ly, 42, ramp(t, B(6) + i * BEAT * 2, B(6) + i * BEAT * 2 + 0.4), {col: '255,214,196', weight: 900, glow: 12});
  });
}
export const Hijack = mk(hijack);

// ---------------- 三角（Triangle、Wuwo 共用）----------------
export const V0: [number, number] = [960, 300];
export const V1: [number, number] = [700, 730];
export const V2: [number, number] = [1220, 730];
const SLAB: Step = {x: 960, y: 846, w: 900, n: ''};
// k0：看的那一个；k1：身体；k2：自我（三个点各自出现到哪）；edges：三条边画到哪；top：顶点亮度；w：线宽
export function triad(g: G, t: number, o: {a: number; k0: number; k1: number; k2: number; edges: number; top: number; w: number; labels: number; strand?: number}) {
  const {a} = o;
  if (a <= 0.004) return;
  if (o.edges > 0) {
    const order: [number, number][] = [V0, V1, V2];
    glowStroke(g, closedPath(order, o.edges), GOLDC, a, o.w, 10 + 4 * o.w);
  }
  // 身体：一个小小的金色的人
  if (o.k1 > 0) {
    g.save();
    g.translate(V1[0], V1[1] + 96);
    g.scale(0.4, 0.4);
    g.translate(-FB.cx, -FB.feetY);
    figure(g, FB, a * o.k1, t, 1, 0);
    g.restore();
  }
  // 自我：一个金色的圈
  if (o.k2 > 0) selfLine(g, V2[0], V2[1], 46, 46, a * o.k2, t, 1, 2.6);
  // 看的那一个
  if (o.strand) drawStrand(g, V0[0], V0[1], V0[0], -40, a * o.strand, t, 1, 2);
  if (o.k0 > 0) drawObserver(g, V0[0], V0[1], a * o.k0 * (0.4 + 0.6 * o.top), 110);
  const L = o.labels * a;
  text(g, '看的那一个', V0[0], V0[1] - 86, 40, L * clamp(o.k0 * 1.5) * (0.5 + 0.5 * o.top), {col: '226,238,255', glow: 12});
  text(g, '身体', V1[0] - 120, V1[1] + 10, 40, L * o.k1, {col: '246,226,186', glow: 10, align: 'right'});
  text(g, '自我', V2[0] + 80, V2[1] + 10, 40, L * o.k2, {col: '246,226,186', glow: 10, align: 'left'});
}

// ---------------- Triangle：B9–B18 ----------------
const PT: Plane = {cx: 960, yn: 880, yf: 540, wn: 1050, wf: 520};
const MINI: [number, number, number][] = Array.from({length: 14}, (_, i) => [hash(i * 3.3) * 1.8 - 0.9, 0.12 + hash(i * 7.1) * 0.8, hash(i * 1.9)]);
function triangle(g: G, t: number) {
  screen(g);
  // 第一拍：线猛地亮起来、撑开，外来的光丝全部弹开
  const burst = ramp(t, B(9) - 0.05, B(9) + 0.5, ease.out3);
  const flare = 1 - ramp(t, B(9), B(10) + 0.5);
  const cond = ramp(t, B(12) - 0.1, B(12) + 1.4, ease.inOut3); // 人、线、光点收成三个点
  const k0 = ramp(t, B(12), B(12) + 0.8, ease.inOut2);
  const k1 = ramp(t, B(12, 2), B(12, 2) + 0.8, ease.inOut2);
  const k2 = ramp(t, B(12, 3), B(12, 3) + 0.8, ease.inOut2);
  // 拉远：整个三角缩到光幕上，周围是很多个小三角
  const zo = ramp(t, B(15) - 0.1, B(15) + 1.4, ease.inOut3);
  const zs = lerp(1, 0.3, zo);
  const [mx, my] = pp(PT, 0, 0.18);
  g.save();
  g.translate(lerp(960, mx, zo), lerp(780, my - 20, zo));
  g.scale(zs, zs);
  g.translate(-960, -780);
  if (cond < 1) {
    const a = 1 - cond;
    // 人从中间缩到左下角
    g.save();
    g.translate(lerp(FB.cx, V1[0], k1), lerp(FB.feetY, V1[1] + 96, k1));
    const s = lerp(1, 0.4, k1);
    g.scale(s, s);
    g.translate(-FB.cx, -FB.feetY);
    figure(g, FB, a, t, 1, 0.2);
    g.restore();
    // 线：亮起、撑开，再收成右下角的小圈
    const rx = lerp(lerp(165, 330, burst), 46, k2);
    const ry = lerp(lerp(285, 300, burst), 46, k2);
    const cx = lerp(C.x, V2[0], k2);
    const cy = lerp(C.y, V2[1], k2);
    selfLine(g, cx, cy, rx, ry, a, t, 1, 2.8 + 4 * flare);
    if (flare > 0) dot(g, C.x, C.y, 500, '255,214,140', 0.35 * flare * a);
    // 光点回到眼睛后面，再升到顶上；金色褪回月白
    const back = ramp(t, B(9), B(9) + 0.4, ease.out3);
    const px = lerp(lerp(EX - 170, EX, back), V0[0], k0);
    const py = lerp(lerp(EY - 40, EY, back), V0[1], k0);
    const moon = ramp(t, B(11), B(11) + 0.6);
    drawObserver(g, px, py, 0.4 + 0.5 * moon, 100);
    dot(g, px, py, 34, '255,214,140', 0.9 * (1 - moon) * a);
  }
  // 外来的光丝弹开
  const snap = ramp(t, B(9), B(9) + 0.45, ease.out3);
  if (snap < 1) {
    THREADS.forEach((T, i) => {
      const tip: [number, number] = [lerp(i === 0 ? 760 : 1180, T.from[0], snap), lerp(400, T.from[1], snap)];
      glowStroke(g, threadPath(T.from, T.via, tip, 1), REDC, 0.9 * (1 - snap), 2, 12);
    });
  }
  // 怕老…掉下去
  const fall = ramp(t, B(9), B(11));
  if (fall < 1) {
    FEARS.forEach(([s, th], i) => {
      const [bx, by] = onE(235, 335, th);
      text(g, s, bx + (i - 1) * 40 * fall, by + 420 * fall * fall, 46, 1 - fall, {col: '244,234,214', weight: 900});
    });
  }
  // 三个点 + 三条边 + 台阶
  const slab = ramp(t, B(14) - 0.1, B(14) + 0.5, ease.out3);
  if (slab > 0) {
    g.save();
    g.translate(0, (1 - slab) * 120);
    drawSlab(g, SLAB, slab, 0.5 * slab);
    text(g, '3', SLAB.x - SLAB.w / 2 - 80, SLAB.y + 6, 100, slab, {weight: 900, col: '246,226,186', glow: 16});
    g.restore();
  }
  const firm = ramp(t, B(16), B(18) - 0.2, ease.inOut2);
  triad(g, t, {
    a: 1,
    k0: cond >= 1 ? 1 : k0 * cond,
    k1: k1 * cond,
    k2: k2 * cond,
    edges: ramp(t, B(13), B(13) + 0.9, ease.inOut2),
    top: 1,
    w: 2.4 + 2.4 * firm,
    labels: 1 - zo,
  });
  g.restore();
  // 光幕上很多个小三角：先在风里晃，慢慢站稳
  if (zo > 0) {
    drawPlane(g, PT, zo, t);
    drawWorld(g, PT, zo * 0.8, t, 1, 240);
    MINI.forEach(([u, v, h], i) => {
      const [x, y, s] = pp(PT, u, v);
      if (Math.abs(u) < 0.2 && v < 0.35) return;
      const wob = (1 - firm) * Math.sin(t * (3 + h * 2) + i) * 0.35;
      const r = 120 * s * 0.55;
      g.save();
      g.translate(x, y);
      g.rotate(wob);
      const pts: [number, number][] = [[0, -2 * r], [-1.2 * r, 0], [1.2 * r, 0]];
      glowStroke(g, closedPath(pts), GOLDC, zo * (0.6 + 0.4 * firm), 1.2 + 1.6 * firm, 8);
      dot(g, 0, -2 * r, 22 * s, MOONC, zo);
      g.restore();
    });
    // 「牢房」的影子：竖线淡掉
    const bars = win(t, B(15), B(15) + 0.4, B(15, 3), B(16) + 0.3);
    if (bars > 0) {
      g.save();
      g.strokeStyle = `rgba(${GOLDC},${0.22 * bars})`;
      g.lineWidth = 3;
      for (let x = 260; x < 1700; x += 120) {
        g.beginPath();
        g.moveTo(x, 140 - (1 - bars) * 200);
        g.lineTo(x, 860 - (1 - bars) * 200);
        g.stroke();
      }
      g.restore();
    }
  }
}
export const Triangle = mk(triangle);

// ---------------- Wuwo：B18–B25 ----------------
const STORY = ['怕老', '怕输', '我应该', '我想要', '某某转世', '天命'];
function wuwo(g: G, t: number) {
  screen(g);
  const a1 = 1 - ramp(t, B(21) - 0.3, B(21) + 0.3, ease.inOut2);
  if (a1 > 0) {
    drawQuote(g, '今者吾丧我', 960, 230, 84, a1 * ramp(t, B(18) - 0.1, B(18) + 0.3), ramp(t, B(18), B(18) + 1.0, ease.inOut2));
    const ch = ramp(t, B(18, 3), B(18, 3) + 0.6);
    text(g, '吾', 700, 560, 200, a1 * ch, {col: '226,238,255', weight: 900, glow: 30});
    text(g, '我', 1220, 560, 200, a1 * ch, {col: '246,226,186', weight: 900, glow: 20});
    text(g, '看的那一个', 700, 720, 34, a1 * ch * ramp(t, B(19), B(19) + 0.5), {col: '169,159,140', weight: 700});
    text(g, '被故事困住的我', 1220, 720, 34, a1 * ch * ramp(t, B(19), B(19) + 0.5), {col: '169,159,140', weight: 700});
    // 缠在「我」上的故事泡，剥落下去
    STORY.forEach((s, i) => {
      const th = (i / STORY.length) * Math.PI * 2 + t * 0.4;
      const peel = ramp(t, B(19) + 0.3 + i * 0.2, B(19) + 1.6 + i * 0.2, ease.in2);
      const x = 1220 + Math.cos(th) * 170 + (hash(i) - 0.5) * 120 * peel;
      const y = 540 + Math.sin(th) * 150 + 600 * peel * peel;
      drawBubble(g, x, y, 54, a1 * ch * (1 - peel), s, GOLDC, s.length > 3 ? 22 : 26);
    });
  }
  // 三角还在，完好；顶上是那一缕光；慢慢被忘了
  const a2 = ramp(t, B(21) - 0.2, B(21) + 0.4);
  if (a2 > 0) {
    drawSlab(g, SLAB, a2, 0.5);
    text(g, '3', SLAB.x - SLAB.w / 2 - 80, SLAB.y + 6, 100, a2, {weight: 900, col: '246,226,186', glow: 16});
    const top = keyed(t, [[B(22), 0.7], [B(22) + 0.4, 1.25], [B(23), 1.15], [B(25) - 0.3, 0.12]], ease.inOut2);
    triad(g, t, {a: a2, k0: 1, k1: 1, k2: 1, edges: 1, top: Math.min(1, top), w: 4.8, labels: 1, strand: ramp(t, B(22), B(22) + 0.6) * clamp(top)});
    if (top > 1) dot(g, V0[0], V0[1], 200, MOONC, 0.4 * (top - 1) * 4);
  }
}
export const Wuwo = mk(wuwo);
