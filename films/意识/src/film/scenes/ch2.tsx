// 二 · 维度：0 / 3 / 6 / 9 四级台阶；人们一直在第 3 层找意识；它在第 6 层；纸上的小人和纸外的眼睛。
import {clamp, ease, hash, keyed, lerp, ramp} from '../../engine/motion';
import {BEAT} from '../beats';
import {A} from '../script';
import {
  G, GOLDC, MOONC, REDC, Step, cam, closedPath, dot, drawBrain, drawDust, drawEye, drawFigureLite, drawObserver, drawRidge,
  drawSlab, drawStrand, eyeOf, figure, figurePaths, glowStroke, polyPath, screen, standing, text, triPts, win,
} from '../world';
import {mk} from './mk';

// ---------------- 四级台阶（Steps / Search 结尾 / Reveal 共用）----------------
export const STEPS: Step[] = [
  {x: 330, y: 790, w: 330, n: '0'},
  {x: 750, y: 650, w: 330, n: '3'},
  {x: 1170, y: 510, w: 330, n: '6'},
  {x: 1590, y: 370, w: 330, n: '9'},
];
const top = (s: Step) => s.y - s.w * 0.08; // 台面中线
// 第 3 级上的东西
const S3 = STEPS[1];
export const FIG3 = standing(S3.x + 105, top(S3) + 4, 128);
const TRI3 = (r = 62) => triPts(S3.x - 20, top(S3) - 8 - r / 2, r);
const MT3: [number, number][] = [[-150, 0], [-128, -38], [-114, -26], [-92, -70], [-70, -32], [-58, -44], [-40, 0]].map(([dx, dy]) => [S3.x + dx - 20, top(S3) - 6 + dy]);

// 六角：两个三角叠在一起；每个角上一个小箭头（「往哪去」）
function hexagram(g: G, x: number, y: number, r: number, a: number, t: number, rot: number, arrows: number, core: number, col = GOLDC) {
  if (a <= 0.004) return;
  const t1 = triPts(x, y, r, rot);
  const t2 = triPts(x, y, r, rot + Math.PI);
  glowStroke(g, closedPath(t1), col, a, 2.2, 12);
  glowStroke(g, closedPath(t2, clamp(arrows * 3)), col, a, 2.2, 12);
  [...t1, ...t2].forEach(([px, py], i) => {
    const k = clamp(arrows * 6 - i);
    if (k <= 0) return;
    const th = Math.atan2(py - y, px - x) + Math.PI / 2; // 沿切线方向
    const L = 26 * k;
    const p = new Path2D();
    p.moveTo(px, py);
    p.lineTo(px + Math.cos(th) * L, py + Math.sin(th) * L);
    p.moveTo(px + Math.cos(th) * L, py + Math.sin(th) * L);
    p.lineTo(px + Math.cos(th - 2.6) * 9 + Math.cos(th) * L, py + Math.sin(th - 2.6) * 9 + Math.sin(th) * L);
    p.moveTo(px + Math.cos(th) * L, py + Math.sin(th) * L);
    p.lineTo(px + Math.cos(th + 2.6) * 9 + Math.cos(th) * L, py + Math.sin(th + 2.6) * 9 + Math.sin(th) * L);
    glowStroke(g, p, '255,232,180', 0.9 * a, 1.6, 8);
    dot(g, px, py, 12, '255,240,210', a);
  });
  if (core > 0) {
    dot(g, x, y, r * 1.3, MOONC, 0.55 * core * a);
    dot(g, x, y, 12, '240,248,255', core * a);
  }
}
// 九个点连成的网，点自己慢慢动，光沿着边流
const NINE: [number, number][] = Array.from({length: 9}, (_, i) => [((i % 3) - 1) * 95 + (hash(i * 3.3) - 0.5) * 40, (Math.floor(i / 3) - 1) * 58 + (hash(i * 5.1) - 0.5) * 24]);
const EDGES: [number, number][] = [[0, 1], [1, 2], [3, 4], [4, 5], [6, 7], [7, 8], [0, 3], [3, 6], [1, 4], [4, 7], [2, 5], [5, 8], [0, 4], [4, 8], [2, 4], [4, 6]];
function web(g: G, x: number, y: number, a: number, t: number) {
  if (a <= 0.004) return;
  const P = NINE.map(([u, v], i) => [x + u + Math.sin(t * 1.3 + i) * 8, y + v + Math.cos(t * 1.1 + i * 2) * 6] as [number, number]);
  EDGES.forEach(([i, j], k) => {
    const p = new Path2D();
    p.moveTo(P[i][0], P[i][1]);
    p.lineTo(P[j][0], P[j][1]);
    glowStroke(g, p, GOLDC, 0.55 * a, 1.4, 8);
    const f = (t * 0.8 + hash(k * 2.7)) % 1;
    dot(g, lerp(P[i][0], P[j][0], f), lerp(P[i][1], P[j][1], f), 11, '255,240,205', 0.9 * a);
  });
  P.forEach(([px, py], i) => {
    hexMini(g, px, py, 13, a, t + i);
  });
}
function hexMini(g: G, x: number, y: number, r: number, a: number, rot: number) {
  glowStroke(g, closedPath(triPts(x, y, r, rot * 0.3)), GOLDC, 0.8 * a, 1.2, 6);
  glowStroke(g, closedPath(triPts(x, y, r, rot * 0.3 + Math.PI)), GOLDC, 0.8 * a, 1.2, 6);
  dot(g, x, y, 10, MOONC, 0.6 * a);
}

// 四级台阶和上面的东西。k：每一级出现的程度；lit：每一级亮度；items：每一级上的东西画到哪
export function stairs(g: G, t: number, o: {k: number[]; lit: number[]; a: number; items: number; fig?: number; col?: (i: number) => string}) {
  STEPS.forEach((s, i) => {
    const k = o.k[i];
    if (k <= 0.004) return;
    g.save();
    g.translate(0, (1 - k) * 80);
    drawSlab(g, s, k * o.a, o.lit[i], o.col ? o.col(i) : GOLDC);
    g.restore();
  });
  if (o.items <= 0) return;
  const a = o.a * o.items;
  // 0：一个没有边的光点
  const s0 = STEPS[0];
  dot(g, s0.x, top(s0) - 70, 70 * (0.9 + 0.1 * Math.sin(t * 3)), '255,236,200', 0.5 * a * o.k[0]);
  dot(g, s0.x, top(s0) - 70, 10, '255,250,235', a * o.k[0]);
  // 3：立住的三角、山、人
  glowStroke(g, closedPath(TRI3()), GOLDC, a * o.k[1], 2.2, 12);
  drawRidge(g, MT3, 0.9 * a * o.k[1]);
  figure(g, FIG3, a * o.k[1] * (o.fig ?? 1), t, 1, 0);
  // 6：六角
  const s6 = STEPS[2];
  hexagram(g, s6.x, top(s6) - 82, 58, a * o.k[2], t, t * 0.15, 1, 0.5);
  // 9：网
  const s9 = STEPS[3];
  web(g, s9.x, top(s9) - 92, a * o.k[3], t);
}

// ---------------- Steps：A25–A32 ----------------
const focus = (i: number): [number, number] => [STEPS[i].x, STEPS[i].y - 105];
function steps(g: G, t: number) {
  // 镜头：全景 → 0 → 3 → 6 → 9 → 全景
  const Z = 1.75;
  const keys: [number, number, number, number][] = [
    [A(25), 1, 960, 540],
    [A(26) - 0.1, 1, 960, 540],
    [A(26) + 0.5, Z, ...focus(0)],
    [A(27) - 0.1, Z, ...focus(0)],
    [A(27) + 0.5, Z, ...focus(1)],
    [A(29) - 0.1, Z, ...focus(1)],
    [A(29) + 0.5, Z, ...focus(2)],
    [A(31) - 0.1, Z, ...focus(2)],
    [A(31) + 0.5, Z, ...focus(3)],
    [A(31, 3), Z, ...focus(3)],
    [A(32) + 0.3, 2.6, FIG3.cx, (FIG3.top + FIG3.feetY) / 2],
  ];
  const kz = keys.map(([s, z]) => [s, z] as [number, number]);
  const kx = keys.map(([s, , x]) => [s, x] as [number, number]);
  const ky = keys.map(([s, , , y]) => [s, y] as [number, number]);
  cam(g, keyed(t, kz), keyed(t, kx), keyed(t, ky));
  const k = STEPS.map((_, i) => ramp(t, A(25) + i * BEAT * 0.5, A(25) + i * BEAT * 0.5 + 0.5, ease.out3));
  const lit = [
    win(t, A(26), A(26) + 0.3, A(27), A(27) + 0.4),
    win(t, A(27), A(27) + 0.3, A(29), A(29) + 0.4),
    win(t, A(29), A(29) + 0.3, A(31), A(31) + 0.4),
    win(t, A(31), A(31) + 0.3),
  ];
  // 台阶先画，上面的东西各自按时间出来
  STEPS.forEach((s, i) => {
    g.save();
    g.translate(0, (1 - k[i]) * 80);
    drawSlab(g, s, k[i], lit[i]);
    g.restore();
  });
  // 0
  const s0 = STEPS[0];
  const p0 = ramp(t, A(26), A(26) + 0.4);
  dot(g, s0.x, top(s0) - 70, 70 * (0.9 + 0.1 * Math.sin(t * 3)), '255,236,200', 0.5 * p0);
  dot(g, s0.x, top(s0) - 70, 10, '255,250,235', p0);
  // 3：从点里拉出三条线
  const p3 = ramp(t, A(27), A(27) + 0.9, ease.inOut2);
  if (p3 > 0) {
    const tri = TRI3();
    dot(g, tri[0][0], tri[0][1], 12, '255,250,235', 1 - ramp(t, A(27) + 0.9, A(27) + 1.3) * 0.5);
    glowStroke(g, closedPath(tri, p3), GOLDC, 1, 2.2, 12);
  }
  // 身体、山河、物质落下来
  const drop = ramp(t, A(28), A(28) + 0.7, ease.out3);
  if (drop > 0) {
    g.save();
    g.translate(0, (1 - drop) * -90);
    drawRidge(g, MT3, 0.9 * drop);
    figure(g, FIG3, drop, t, 1, 0);
    g.restore();
  }
  // 6：反向的三角叠上来，角上长出箭头；然后转起来、中间亮
  const s6 = STEPS[2];
  const p6 = ramp(t, A(29), A(29) + 0.5);
  const arr = ramp(t, A(29) + 0.2, A(29) + 1.6, ease.inOut2);
  const rot = keyed(t, [[A(30), 0], [A(32), 1.6]], ease.inOut2);
  const core = ramp(t, A(30) + 0.2, A(30) + 1.0);
  hexagram(g, s6.x, top(s6) - 82, 58, p6, t, rot, arr, core);
  if (p6 > 0) {
    // 标注：在哪 + 往哪去
    const la = win(t, A(29, 2), A(29, 2) + 0.4, A(30, 3), A(31));
    text(g, '在哪', s6.x - 120, top(s6) - 165, 26, la, {col: '246,226,186'});
    text(g, '往哪去', s6.x + 115, top(s6) - 165, 26, la * ramp(t, A(29, 3), A(29, 3) + 0.4), {col: '246,226,186'});
    text(g, '状态', s6.x, top(s6) - 175, 30, win(t, A(30, 2), A(30, 2) + 0.4), {col: '226,238,255', glow: 12});
  }
  // 9：网
  const s9 = STEPS[3];
  web(g, s9.x, top(s9) - 92, ramp(t, A(31), A(31) + 0.7), t);
  screen(g);
}
export const Steps = mk(steps);

// ---------------- Search：A32–A45 ----------------
const BIG: Step = {x: 640, y: 836, w: 640, n: ''};
const BF = standing(640, 836 - 640 * 0.08 + 6, 540);
const [BEX, BEY] = eyeOf(BF);
const BR = {x: 1360, y: 380, s: 230};
// 七处：位置和名字（相对大人）
const SEVEN: [string, number, number][] = [
  ['身内', 640, BF.top + 280 * BF.s],
  ['身外', 960, BF.top + 230 * BF.s],
  ['眼根', 640, BEY],
  ['见暗处', 520, BF.headY - 10],
  ['随合处', 790, BF.top + 610 * BF.s],
  ['中间', 830, BF.top + 420 * BF.s],
  ['无著', 640, BF.top - 70],
];
function bottle(g: G, x: number, y: number, a: number) {
  const p = new Path2D();
  p.moveTo(x - 9, y - 120);
  p.lineTo(x + 9, y - 120);
  p.lineTo(x + 9, y - 80);
  p.quadraticCurveTo(x + 30, y - 66, x + 30, y - 40);
  p.lineTo(x + 30, y);
  p.lineTo(x - 30, y);
  p.lineTo(x - 30, y - 40);
  p.quadraticCurveTo(x - 30, y - 66, x - 9, y - 80);
  p.closePath();
  g.save();
  g.fillStyle = `rgba(${GOLDC},${0.12 * a})`;
  g.fill(p);
  g.restore();
  glowStroke(g, p, GOLDC, a, 2, 10);
  const lab = new Path2D();
  lab.rect(x - 22, y - 44, 44, 26);
  glowStroke(g, lab, GOLDC, 0.6 * a, 1.2, 4);
}
function search(g: G, t: number) {
  screen(g);
  const enter = ramp(t, A(32) - 0.3, A(32) + 1.0, ease.inOut3);
  const main = 1 - ramp(t, A(42) - 0.3, A(42) + 0.4, ease.inOut2); // 第 42 小节起，只剩四级台阶
  const z = lerp(0.62, 1, enter);
  const ccx = lerp(BF.cx, 960, enter);
  const ccy = lerp((BF.top + BF.feetY) / 2, 540, enter);
  cam(g, z, ccx, ccy);
  if (main > 0.004) {
    // 大台阶「3」
    const dim = 1 - 0.75 * ramp(t, A(40), A(41));
    drawSlab(g, BIG, main * enter * dim, 0.6 * dim, GOLDC);
    text(g, '3', BIG.x - BIG.w / 2 - 70, BIG.y - 10, 110, main * enter * (0.3 + 0.7 * dim), {weight: 900, col: '246,226,186', glow: 20 * dim});
    // 人：一开始实，找的时候变透明
    const clear = ramp(t, A(32) + 0.3, A(33));
    figure(g, BF, main * enter, t, 1 - 0.55 * clear, 0.2);
    // 大脑放大图 + 牵出来的线
    const bA = win(t, A(32) + 0.3, A(33), A(36) - 0.2, A(36) + 0.4) * main;
    if (bA > 0) {
      const ln = new Path2D();
      ln.moveTo(BEX + 26, BEY - 8);
      ln.lineTo(BR.x - BR.s * 0.95, BR.y + BR.s * 0.1);
      glowStroke(g, ln, GOLDC, 0.4 * bA, 1.2, 6);
      dot(g, BEX, BEY - 6, 30, '255,232,180', 0.6 * bA);
      drawBrain(g, BR.x, BR.y, BR.s, bA, t, ramp(t, A(32) + 0.3, A(33) + 0.2, ease.inOut2));
      text(g, '860 亿个神经元', BR.x + BR.s * 0.95, BR.y + BR.s * 1.12, 28, 0.85 * bA * ramp(t, A(33), A(33) + 0.5), {align: 'right', col: '169,159,140', weight: 500, font: '"Noto Sans SC"'});
      // 年份往上滚
      const yr = Math.min(2023, 1998 + Math.floor(25 * ramp(t, A(33) + 0.3, A(35) - 0.15, ease.linear)));
      const lost = ramp(t, A(35), A(35) + 0.3);
      text(g, String(yr), BR.x, BR.y - BR.s - 70, 76, bA * ramp(t, A(33), A(33) + 0.3), {weight: 900, col: lost > 0 ? '246,226,186' : '244,234,214', glow: 12, font: '"Noto Serif SC"'});
      // 一格一格找的光圈
      const hop = Math.floor((t - A(33)) / (BEAT / 2));
      if (t > A(33) && t < A(35)) {
        const u = hash(hop * 3.7) * 1.5 - 0.75;
        const v = hash(hop * 5.9) * 1.0 - 0.6;
        const ring = new Path2D();
        ring.arc(BR.x + u * BR.s, BR.y + v * BR.s, 44, 0, Math.PI * 2);
        glowStroke(g, ring, '255,236,190', bA, 2, 12);
      }
      if (lost > 0) {
        // 光圈停住，空的
        const ring = new Path2D();
        ring.arc(BR.x + 0.1 * BR.s, BR.y - 0.2 * BR.s, 60, 0, Math.PI * 2);
        g.save();
        g.setLineDash([8, 10]);
        glowStroke(g, ring, '255,236,190', bA * lost, 2, 10);
        g.restore();
        text(g, '?', BR.x + 0.1 * BR.s, BR.y - 0.2 * BR.s + 4, 60, bA * lost, {col: '255,236,190', weight: 900});
        // 一瓶酒从一边推到另一边
        const bx = keyed(t, [[A(35) + 0.3, BR.x - 330], [A(35) + 1.3, BR.x + 280]], ease.inOut3);
        bottle(g, bx, BR.y + BR.s * 1.0 - 20, bA * ramp(t, A(35) + 0.2, A(35) + 0.5));
      }
    }
    // 变旧：暖褐色的纸面，竖着的格线
    const old = win(t, A(36), A(36) + 0.6, A(40) - 0.2, A(40) + 0.6) * main;
    if (old > 0) {
      screen(g);
      g.save();
      g.fillStyle = `rgba(70,48,22,${0.28 * old})`;
      g.fillRect(0, 0, 1920, 1080);
      g.strokeStyle = `rgba(${GOLDC},${0.08 * old})`;
      g.lineWidth = 1;
      for (let x = 120; x < 1920; x += 96) {
        g.beginPath();
        g.moveTo(x, 80);
        g.lineTo(x, 860);
        g.stroke();
      }
      g.restore();
      cam(g, z, ccx, ccy);
      // 七个小圈
      SEVEN.forEach(([name, x, y], i) => {
        const appear = ramp(t, A(36) + 0.2 + i * 0.12, A(36) + 0.6 + i * 0.12);
        const on = ramp(t, A(37) + i * BEAT * 0.5, A(37) + i * BEAT * 0.5 + 0.2);
        const cross = ramp(t, A(38) + i * BEAT, A(38) + i * BEAT + 0.25);
        const a = old * appear * (1 - 0.65 * cross);
        if (a <= 0.004) return;
        const c = new Path2D();
        c.arc(x, y, 22, 0, Math.PI * 2);
        glowStroke(g, c, on > 0 ? '255,236,190' : GOLDC, a * (0.5 + 0.5 * on), 2, 6 + 12 * on * (1 - cross));
        dot(g, x, y, 30, '255,236,190', 0.6 * on * (1 - cross) * a);
        const right = x >= 640;
        text(g, name, x + (right ? 36 : -36), y, 30, a * (0.55 + 0.45 * on), {align: right ? 'left' : 'right', col: '246,226,186', weight: 700});
        if (cross > 0) {
          const xp = new Path2D();
          xp.moveTo(x - 18, y - 18);
          xp.lineTo(x - 18 + 36 * cross, y - 18 + 36 * cross);
          glowStroke(g, xp, REDC, old * cross, 2.6, 8);
        }
      });
    }
  }
  screen(g);
  // 第 42 小节：音乐空下来，只剩四级台阶的轮廓，「6」微微亮
  const ghost = ramp(t, A(42) - 0.2, A(42) + 0.8);
  if (ghost > 0) {
    const breath = 0.5 + 0.5 * Math.sin((t - A(42)) * 2.2);
    const lit6 = ramp(t, A(43), A(44, 3)) * (0.35 + 0.25 * breath);
    STEPS.forEach((s, i) => drawSlab(g, s, ghost * (i === 2 ? 0.9 : 0.4), i === 2 ? lit6 : 0, i === 2 ? MOONC : GOLDC, 64));
    figure(g, FIG3, 0.5 * ghost, t, 0.5, 0);
  }
}
export const Search = mk(search);

// ---------------- Reveal：A45–A50 ----------------
// 纸：四个角
const PAPER: [number, number][] = [[560, 470], [1360, 470], [1500, 830], [420, 830]];
const FLAT = [[-0.55, 0.45], [-0.1, 0.7], [0.3, 0.35], [0.62, 0.66]];
// 把 (u,v)∈[0,1]² 映射到纸上（双线性）
function onPaper(u: number, v: number): [number, number] {
  const [a, b, c, d] = PAPER;
  const top = [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
  const bot = [lerp(d[0], c[0], u), lerp(d[1], c[1], u)];
  return [lerp(top[0], bot[0], v), lerp(top[1], bot[1], v)];
}
const FLATFIG = figurePaths(0, 0, 0.22);
function reveal(g: G, t: number) {
  screen(g);
  // 第一段：「6」炸开成月白的光，一缕光垂下来连到第 3 级那个人的眼睛后面
  const a1 = 1 - ramp(t, A(47) - 0.3, A(47) + 0.3, ease.inOut2);
  if (a1 > 0) {
    const burst = ramp(t, A(45), A(45) + 0.9, ease.out3);
    STEPS.forEach((s, i) => drawSlab(g, s, a1 * (i === 2 ? 1 : 0.55), i === 2 ? 0.6 + 0.4 * burst : 0, i === 2 ? MOONC : GOLDC));
    figure(g, FIG3, a1 * 0.9, t, 0.8, 0);
    const s6 = STEPS[2];
    const hx = s6.x;
    const hy = top(s6) - 82;
    hexagram(g, hx, hy, 58 + 20 * burst, a1, t, t * 0.4, 1, 1, MOONC);
    // 炸开：光圈和放射
    for (let i = 0; i < 3; i++) {
      const p = ramp(t, A(45) + i * 0.15, A(45) + 1.3 + i * 0.15, ease.out3);
      if (p <= 0 || p >= 1) continue;
      g.save();
      g.strokeStyle = `rgba(${MOONC},${0.8 * (1 - p) * a1})`;
      g.lineWidth = 4 * (1 - p) + 1;
      g.shadowColor = `rgba(${MOONC},0.9)`;
      g.shadowBlur = 20;
      g.beginPath();
      g.arc(hx, hy, 60 + 700 * p, 0, Math.PI * 2);
      g.stroke();
      g.restore();
    }
    dot(g, hx, hy, 260, MOONC, 0.5 * a1 * (1 - 0.5 * burst));
    const [ex, ey] = eyeOf(FIG3);
    drawStrand(g, hx, hy, ex, ey, a1, t, ramp(t, A(45) + 0.3, A(46), ease.inOut2), 2.2);
    drawObserver(g, ex, ey, ramp(t, A(46) - 0.1, A(46) + 0.3) * a1 * 0.55, 80);
    text(g, '6', hx + 150, hy - 40, 150, a1 * ramp(t, A(45) + 0.1, A(45) + 0.5), {col: '226,238,255', weight: 900, glow: 34});
  }
  // 第二段：纸上的小人，纸外的眼睛
  const a2 = ramp(t, A(47) - 0.2, A(47) + 0.4);
  if (a2 > 0) {
    // 纸
    const paper = new Path2D();
    PAPER.forEach(([x, y], i) => (i ? paper.lineTo(x, y) : paper.moveTo(x, y)));
    paper.closePath();
    g.save();
    g.fillStyle = `rgba(${GOLDC},${0.07 * a2})`;
    g.fill(paper);
    g.restore();
    glowStroke(g, paper, '244,234,214', 0.7 * a2, 1.6, 8);
    // 纸上的格子
    for (let i = 1; i < 8; i++) {
      const p = new Path2D();
      const [x0, y0] = onPaper(i / 8, 0);
      const [x1, y1] = onPaper(i / 8, 1);
      p.moveTo(x0, y0);
      p.lineTo(x1, y1);
      const [x2, y2] = onPaper(0, i / 8);
      const [x3, y3] = onPaper(1, i / 8);
      p.moveTo(x2, y2);
      p.lineTo(x3, y3);
      g.save();
      g.strokeStyle = `rgba(${GOLDC},${0.1 * a2})`;
      g.lineWidth = 1;
      g.stroke(p);
      g.restore();
    }
    const lightUp = ramp(t, A(49) + 0.2, A(49) + 1.0);
    // 眼睛和照下来的光
    const eyeA = ramp(t, A(48), A(48) + 0.6);
    const EY = {x: 960, y: 200};
    if (lightUp > 0) {
      g.save();
      const cone = new Path2D();
      cone.moveTo(EY.x - 40, EY.y + 20);
      cone.lineTo(PAPER[3][0], PAPER[3][1]);
      cone.lineTo(PAPER[2][0], PAPER[2][1]);
      cone.lineTo(EY.x + 40, EY.y + 20);
      cone.closePath();
      const lg = g.createLinearGradient(0, EY.y, 0, 830);
      lg.addColorStop(0, `rgba(${MOONC},${0.4 * lightUp})`);
      lg.addColorStop(1, `rgba(${MOONC},${0.08 * lightUp})`);
      g.fillStyle = lg;
      g.fill(cone);
      g.restore();
    }
    // 小人：躺在纸上的扁平线稿（用纸的透视变形）
    FLAT.forEach(([u0, v0], i) => {
      const walk = Math.sin(t * 1.2 + i * 2) * 0.03;
      const u = 0.5 + u0 * 0.5 + walk;
      const v = v0;
      const [px, py] = onPaper(u, v);
      const [qx, qy] = onPaper(u + 0.05, v);
      const [rx, ry] = onPaper(u, v + 0.05);
      // 人平躺在纸上：人的宽度沿纸的 u 方向，身高沿 v 方向（纸按 720 像素见方算）
      g.save();
      g.setTransform((qx - px) / 0.05 / 720, (qy - py) / 0.05 / 720, (rx - px) / 0.05 / 720, (ry - py) / 0.05 / 720, px, py);
      g.translate(0, (-962 * 0.22) / 2);
      drawFigureLite(g, FLATFIG, a2 * ramp(t, A(47) + i * 0.15, A(47) + 0.4 + i * 0.15), GOLDC, 0.15 + 0.35 * lightUp);
      g.restore();
      // 四处张望：虚线圈
      const look = win(t, A(48) + 0.2 + i * 0.2, A(48) + 0.6 + i * 0.2, A(49) + 0.2, A(49) + 0.6);
      if (look > 0) {
        g.save();
        g.setLineDash([6, 8]);
        g.strokeStyle = `rgba(${GOLDC},${0.6 * look * a2})`;
        g.lineWidth = 1.6;
        const r = 50 + 20 * Math.sin(t * 3 + i);
        g.beginPath();
        g.ellipse(px, py, r * 1.4, r * 0.45, 0, 0, Math.PI * 2);
        g.stroke();
        g.restore();
      }
      // 被照亮：里面也亮起来
      if (lightUp > 0) dot(g, px, py - 6, 40, '255,236,200', 0.7 * lightUp * a2);
    });
    drawEye(g, EY.x, EY.y, 100, eyeA * a2, t, 1);
  }
  void drawDust;
  void polyPath;
}
export const Reveal = mk(reveal);
