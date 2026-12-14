// 一 · 光：更高处的球被拨动、激荡、发光；光落到低一层的界面上，成了空间、物质、时间。
import {clamp, ease, hash, keyed, lerp, ramp} from '../../engine/motion';
import {BEAT} from '../beats';
import {A} from '../script';
import {
  G, GOLDC, MOONC, Plane, cam, closedPath, dot, drawDust, drawEmit, drawFigure, drawObserver, drawRidge, drawSphere,
  drawStrand, drawWorld, eyeOf, figurePaths, glowStroke, pp, drawPlane, polyPath, ridgePts, screen, text, win, MOUNTAINS,
} from '../world';
import {mk} from './mk';

// ---------------- Origin：A11–A17 ----------------
const O = {x: 960, y: 430};
function origin(g: G, t: number) {
  screen(g);
  drawDust(g, t, 0.35 * ramp(t, A(12), A(13)), 40, MOONC, 3);
  // 一个点 → 一颗球
  const grow = ramp(t, A(12), A(13, 3), ease.inOut3);
  const y = lerp(O.y + 80, O.y, grow);
  const r = lerp(0, 190, grow);
  // 还没有边的点
  const pa = 1 - ramp(t, A(12) + 0.4, A(12) + 1.2);
  const pulse = 0.85 + 0.15 * Math.sin(t * 4);
  dot(g, O.x, y, 90 * pulse, MOONC, 0.35 * pa);
  dot(g, O.x, y, 18, '240,248,255', 0.95 * pa * ramp(t, A(11) - 0.3, A(11) + 0.3));
  // 拨动：一道光从右上角扫到球面上
  const tp = A(14);
  const hit: [number, number] = [O.x + 120, O.y - 148];
  const sw = ramp(t, tp - 0.08, tp + 0.18, ease.out2);
  const back = ramp(t, tp + 0.25, tp + 0.7);
  if (sw > 0 && back < 1) {
    const sx = 1700;
    const sy = -60;
    const ex = lerp(sx, hit[0], sw);
    const ey = lerp(sy, hit[1], sw);
    const bx = lerp(sx, hit[0], back);
    const by = lerp(sy, hit[1], back);
    const p = new Path2D();
    p.moveTo(bx, by);
    p.lineTo(ex, ey);
    glowStroke(g, p, '235,245,255', 1, 2.4, 20);
  }
  const vib = ramp(t, tp + 0.05, tp + 1.2, ease.out2) * (1 - 0.3 * ramp(t, A(16), A(17)));
  // 拨动处的波纹
  const rp = ramp(t, tp + 0.1, tp + 1.2, ease.out3);
  if (rp > 0 && rp < 1) {
    g.save();
    g.strokeStyle = `rgba(${MOONC},${0.8 * (1 - rp)})`;
    g.lineWidth = 2;
    g.beginPath();
    g.ellipse(hit[0], hit[1], 20 + 160 * rp, (20 + 160 * rp) * 0.45, -0.6, 0, Math.PI * 2);
    g.stroke();
    g.restore();
  }
  const glow = ramp(t, A(16) - 0.1, A(16) + 0.8);
  // 发光：一圈圈往外甩（一拍一圈），还有放射的光
  drawEmit(g, O.x, O.y, r, t, A(16) - 0.05, glow, BEAT, 760);
  if (glow > 0) {
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 24; i++) {
      const th = (i / 24) * Math.PI * 2 + t * 0.15;
      const len = (260 + 200 * hash(i * 3.7)) * glow * (0.8 + 0.2 * Math.sin(t * 6 + i));
      const lg = g.createLinearGradient(O.x, O.y, O.x + Math.cos(th) * (r + len), O.y + Math.sin(th) * (r + len));
      lg.addColorStop(0, `rgba(${MOONC},0)`);
      lg.addColorStop(0.35, `rgba(${MOONC},${0.35 * glow})`);
      lg.addColorStop(1, `rgba(${MOONC},0)`);
      g.strokeStyle = lg;
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(O.x + Math.cos(th) * r, O.y + Math.sin(th) * r);
      g.lineTo(O.x + Math.cos(th) * (r + len), O.y + Math.sin(th) * (r + len));
      g.stroke();
    }
    g.restore();
  }
  drawSphere(g, O.x, y, r, t, ramp(t, A(12), A(12) + 0.6), vib, glow);
}
export const Origin = mk(origin);

// ---------------- Screen：A17–A25 ----------------
const SP = {x: 960, y: 170, r: 92};
const P1: Plane = {cx: 960, yn: 850, yf: 500, wn: 900, wf: 430};
// 落下来的光丝的落点
const LAND: [number, number][] = Array.from({length: 18}, (_, k) => [hash(k * 4.1) * 1.8 - 0.9, hash(k * 9.3) * 0.9]);

function clockFace(g: G, x: number, y: number, r: number, a: number, t: number) {
  if (a <= 0.004) return;
  const c = new Path2D();
  c.arc(x, y, r, 0, Math.PI * 2);
  glowStroke(g, c, GOLDC, a, 2, 10);
  for (let i = 0; i < 12; i++) {
    const th = (i / 12) * Math.PI * 2;
    const p = new Path2D();
    p.moveTo(x + Math.cos(th) * r * 0.8, y + Math.sin(th) * r * 0.8);
    p.lineTo(x + Math.cos(th) * r * 0.92, y + Math.sin(th) * r * 0.92);
    glowStroke(g, p, GOLDC, 0.6 * a, 1.2, 4);
  }
  const th = -Math.PI / 2 + t * 2.2;
  const h = new Path2D();
  h.moveTo(x, y);
  h.lineTo(x + Math.cos(th) * r * 0.75, y + Math.sin(th) * r * 0.75);
  glowStroke(g, h, '255,236,190', a, 2.4, 10);
}

// 转动的光条：profile 是每颗灯离转轴的距离
const PROFILE = [0.3, 0.5, 0.66, 0.76, 0.8, 0.77, 0.68, 0.55, 0.42, 0.36, 0.4, 0.55, 0.72];
function ledBar(g: G, t: number, a: number) {
  if (a <= 0.004) return;
  const cx = 960;
  const cy = 470;
  const H = 300;
  const R = 240;
  const t0 = A(20);
  const t1 = A(21);
  // 角速度从慢到快：θ = ω0·dt + ½α·dt²
  const dt = Math.max(0, t - t0);
  const T1 = t1 - t0;
  const w0 = 1.2;
  const w1 = 46;
  const al = (w1 - w0) / T1;
  const th = dt < T1 ? w0 * dt + 0.5 * al * dt * dt : w0 * T1 + 0.5 * al * T1 * T1 + w1 * (dt - T1);
  const w = dt < T1 ? w0 + al * dt : w1;
  const span = Math.min(Math.PI * 2, w * 0.12); // 视觉残留的角度
  const solid = ramp(t, t1 - 0.1, t1 + 0.7);
  const n = PROFILE.length;
  const rowY = (i: number) => cy - H + (2 * H * i) / (n - 1);
  // 转轴
  const axis = new Path2D();
  axis.moveTo(cx, cy - H - 40);
  axis.lineTo(cx, cy + H + 40);
  glowStroke(g, axis, GOLDC, 0.35 * a, 1.2, 6);
  // 实心的立体：一层层椭圆
  if (solid > 0) {
    g.save();
    for (let i = n - 1; i >= 0; i--) {
      const r = PROFILE[i] * R;
      const y = rowY(i);
      const lg = g.createLinearGradient(cx - r, 0, cx + r, 0);
      lg.addColorStop(0, `rgba(120,80,40,${0.5 * solid * a})`);
      lg.addColorStop(0.45, `rgba(250,215,150,${0.55 * solid * a})`);
      lg.addColorStop(1, `rgba(110,72,36,${0.55 * solid * a})`);
      g.fillStyle = lg;
      g.beginPath();
      g.ellipse(cx, y, r, r * 0.16, 0, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = `rgba(255,226,170,${0.5 * solid * a})`;
      g.lineWidth = 1.2;
      g.stroke();
    }
    // 轮廓
    const L: [number, number][] = PROFILE.map((p, i) => [cx - p * R, rowY(i)]);
    const Rr: [number, number][] = PROFILE.map((p, i) => [cx + p * R, rowY(i)]);
    glowStroke(g, polyPath(L, 1, true), '255,226,170', solid * a, 2.4, 16);
    glowStroke(g, polyPath(Rr, 1, true), '255,226,170', solid * a, 2.4, 16);
    g.restore();
  }
  // 光条和它的残影
  const copies = 18;
  for (let j = copies - 1; j >= 0; j--) {
    const ang = th - (span * j) / copies;
    const fade = j === 0 ? 1 : (1 - j / copies) * 0.5;
    const pts: [number, number][] = [];
    for (let i = 0; i < n; i++) {
      const r = PROFILE[i] * R;
      const x = cx + r * Math.sin(ang);
      const y = rowY(i) + r * 0.16 * Math.cos(ang);
      const z = Math.cos(ang);
      pts.push([x, y]);
      dot(g, x, y, j === 0 ? 16 : 10, '255,230,170', fade * a * (0.45 + 0.55 * (z + 1) / 2) * (1 - 0.6 * solid));
    }
    if (j === 0) glowStroke(g, polyPath(pts), GOLDC, 0.8 * a * (1 - 0.7 * solid), 2, 10);
  }
}

// 桌子（透视的线稿）和放大镜里的光丝
function tableScene(g: G, t: number, a: number) {
  if (a <= 0.004) return;
  const tx = 600;
  const ty = 560;
  const top: [number, number][] = [[tx - 300, ty + 60], [tx + 260, ty + 60], [tx + 340, ty - 40], [tx - 200, ty - 40]];
  const prog = ramp(t, A(22) - 0.1, A(22) + 0.6);
  g.save();
  g.fillStyle = `rgba(${GOLDC},${0.08 * a * prog})`;
  g.beginPath();
  top.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.fill();
  g.restore();
  glowStroke(g, closedPath(top, prog), GOLDC, a, 2.4, 12);
  const legs = new Path2D();
  [[tx - 280, ty + 60], [tx + 240, ty + 60], [tx + 320, ty - 40], [tx - 180, ty - 40]].forEach(([x, y], i) => {
    const L = i < 2 ? 230 : 180;
    legs.moveTo(x, y + 4);
    legs.lineTo(x, y + L * prog);
  });
  glowStroke(g, legs, GOLDC, 0.8 * a, 2, 10);
  // 右边一座山
  const m: [number, number][] = [[1240, 760], [1340, 600], [1400, 650], [1520, 430], [1620, 560], [1700, 520], [1820, 760]];
  drawRidge(g, m, a, ramp(t, A(22) + 0.2, A(22) + 0.9));
  // 指尖碰到的地方
  const touch: [number, number] = [tx + 40, ty + 6];
  const tk = ramp(t, A(22, 3), A(22, 3) + 0.3);
  dot(g, touch[0], touch[1], 26, '255,240,205', tk * a);
  for (let i = 0; i < 2; i++) {
    const p = ramp(t, A(22, 3) + i * 0.4, A(22, 3) + 1.2 + i * 0.4);
    if (p <= 0 || p >= 1) continue;
    g.save();
    g.strokeStyle = `rgba(255,236,190,${0.7 * (1 - p) * a})`;
    g.lineWidth = 2;
    g.beginPath();
    g.ellipse(touch[0], touch[1], 20 + 120 * p, (20 + 120 * p) * 0.3, 0, 0, Math.PI * 2);
    g.stroke();
    g.restore();
  }
  // 放大镜：两条连线 + 圆里流动的光丝
  const lz = ramp(t, A(23), A(23) + 0.6);
  if (lz <= 0) return;
  const L = {x: 1000, y: 300, r: 200 * ease.out3(lz)};
  const lines = new Path2D();
  lines.moveTo(touch[0], touch[1]);
  lines.lineTo(L.x - L.r * 0.7, L.y + L.r * 0.7);
  lines.moveTo(touch[0], touch[1]);
  lines.lineTo(L.x + L.r * 0.2, L.y + L.r * 0.98);
  glowStroke(g, lines, GOLDC, 0.45 * a * lz, 1.2, 6);
  g.save();
  g.beginPath();
  g.arc(L.x, L.y, L.r, 0, Math.PI * 2);
  g.fillStyle = `rgba(13,12,10,${0.85 * a})`;
  g.fill();
  g.clip();
  for (let k = 0; k < 11; k++) {
    const yy = L.y - L.r + (k + 0.5) * ((2 * L.r) / 11);
    const ph = k * 1.3;
    const pts: [number, number][] = [];
    for (let i = 0; i <= 40; i++) {
      const xx = L.x - L.r + (i / 40) * 2 * L.r;
      pts.push([xx, yy + Math.sin(xx / 26 + t * 7 + ph) * 9 + Math.sin(xx / 9 - t * 11 + ph) * 3]);
    }
    glowStroke(g, polyPath(pts), k % 3 === 1 ? MOONC : '255,222,160', 0.75 * a, 1.6, 10);
    for (let q = 0; q < 3; q++) {
      const f = (t * 0.6 + hash(k * 7 + q)) % 1;
      const [px, py] = pts[Math.floor(f * 40)];
      dot(g, px, py, 14, '255,245,220', 0.9 * a);
    }
  }
  g.restore();
  const ring = new Path2D();
  ring.arc(L.x, L.y, L.r, 0, Math.PI * 2);
  glowStroke(g, ring, '255,226,170', a * lz, 2.6, 16);
  text(g, '都是光', L.x, L.y + L.r + 44, 36, a * ramp(t, A(23, 3), A(23, 3) + 0.4), {col: '246,226,186', weight: 700, glow: 10});
}

function scr(g: G, t: number) {
  screen(g);
  // ---- 第一段：光落到光幕上，成了空间、物质、时间 ----
  const a1 = 1 - ramp(t, A(20) - 0.25, A(20) + 0.25, ease.inOut2);
  const a4 = ramp(t, A(24) - 0.2, A(24) + 0.6);
  const aw = Math.max(a1, a4); // 世界在开头和最后两次出现
  if (aw > 0.004) {
    const zoomOut = keyed(t, [[A(24) - 0.2, 1.12], [A(25), 1]]);
    if (a4 > 0) cam(g, zoomOut, 960, 560);
    const sA = a1 > 0 ? 1 : 0.55;
    drawSphere(g, SP.x, SP.y, SP.r, t, aw * sA, 0.7, 0.4);
    drawEmit(g, SP.x, SP.y, SP.r, t, A(16), 0.5 * aw * sA, BEAT * 2, 300);
    // 落下的光丝：近球处月白，落地时变金
    LAND.forEach(([u, v], k) => {
      const s0 = A(17) + k * 0.07;
      const p = a4 > 0 ? 1 : ramp(t, s0, s0 + 0.55, ease.in2);
      if (p <= 0) return;
      const [x, y] = pp(P1, u, v);
      const x0 = SP.x + (u * SP.r) / 2;
      const y0 = SP.y + SP.r * 0.9;
      const lg = g.createLinearGradient(x0, y0, x, y);
      lg.addColorStop(0, `rgba(${MOONC},${0.55 * aw})`);
      lg.addColorStop(1, `rgba(${GOLDC},${0.35 * aw})`);
      g.save();
      g.strokeStyle = lg;
      g.lineWidth = 1.3;
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(lerp(x0, x, p), lerp(y0, y, p));
      g.stroke();
      g.restore();
      const land = ramp(t, s0 + 0.5, s0 + 0.9);
      dot(g, x, y, 22 * (1.4 - 0.4 * land), '255,226,160', aw * land * (a4 > 0 ? 0.5 : 1 - 0.5 * ramp(t, s0 + 0.9, s0 + 1.6)));
    });
    const grid = a4 > 0 ? 1 : ramp(t, A(17) + 0.6, A(17) + 1.6);
    drawPlane(g, P1, aw * grid, t);
    const wp = a4 > 0 ? 1 : ramp(t, A(18), A(19, 3), ease.inOut2);
    drawWorld(g, P1, aw, t, wp, 300);
    // 一个人（世界里的）和一个走动的钟
    const [fx, fy, fs] = pp(P1, 0.42, 0.18);
    const scale = 0.26 * fs;
    const fig = figurePaths(fx, fy - 962 * scale, scale);
    const fa = a4 > 0 ? a4 : a1 * ramp(t, A(18, 3), A(19));
    if (fa > 0.004) {
      g.save();
      g.globalAlpha = fa;
      drawFigure(g, fig, 0.9, t, 0.3);
      g.restore();
    }
    const [ex, ey] = eyeOf(fig);
    drawObserver(g, ex, ey, ramp(t, A(24) + 0.6, A(24) + 1.2) * a4 * 0.55, 90);
    const [cx, cy, cs] = pp(P1, -0.55, 0.2);
    clockFace(g, cx, cy - 120 * cs, 70 * cs, a1 * ramp(t, A(19), A(19, 3)), t);
    // 标注：空间 / 物质 / 时间（一拍一个）
    if (a1 > 0) {
      const sp0 = pp(P1, -0.92, 0.05);
      const mt = ridgePts(P1, 0.92, MOUNTAINS, 300)[10];
      const labs: [string, number, number, number][] = [
        ['空间', sp0[0], sp0[1], A(18, 2)],
        ['物质', mt[0], mt[1], A(18, 4)],
        ['时间', cx, cy - 230 * cs, A(19, 2)],
      ];
      labs.forEach(([s, x, y, at0]) => text(g, s, x, y - 30, 40, a1 * ramp(t, at0, at0 + 0.3), {col: '246,226,186', glow: 12}));
    }
    screen(g);
  }
  // ---- 第二段：转动的光条 ----
  const a2 = win(t, A(20) - 0.1, A(20) + 0.3, A(22) - 0.25, A(22) + 0.2);
  ledBar(g, t, a2);
  // ---- 第三段：桌子、山，底下都是光 ----
  const a3 = win(t, A(22) - 0.15, A(22) + 0.3, A(24) - 0.25, A(24) + 0.15);
  tableScene(g, t, a3);
  // ---- 最后：那，看着这一切的，在哪里？——人眼睛后面的月白，周围一圈问号般的虚线 ----
  if (a4 > 0) {
    const q = ramp(t, A(24, 3), A(24, 3) + 0.6);
    text(g, '？', 1300, 330, 120, 0.85 * q, {col: '226,238,255', weight: 900, glow: 24});
  }
  void clamp;
}
export const Screen = mk(scr);
