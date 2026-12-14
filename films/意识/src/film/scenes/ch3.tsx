// 三 · 生命：球分出一缕光落进身体，有了「这里」；大脑是第 3 层和第 6 层之间的接口；身体一直在换，看的那一个没有皱。
import {clamp, ease, fmt, hash, keyed, lerp, ramp} from '../../engine/motion';
import {BEAT} from '../beats';
import {A} from '../script';
import {
  G, GOLDC, MOONC, Plane, Fig, cam, dot, drawBrain, drawClock, drawDust, drawEmit, drawObserver, drawPlane, drawQuote,
  drawRidge, drawSphere, drawStrand, drawWorld, eyeOf, figure, glowStroke, polyPath, ridgePts, screen, standing, text, win,
  MOUNTAINS, HILLS,
} from '../world';
import {mk} from './mk';

// ---------------- Descend：A50–A55 ----------------
const SPH = {x: 960, y: 150, r: 74};
const PD: Plane = {cx: 960, yn: 870, yf: 560, wn: 980, wf: 470};
const FD = standing(960, 800, 430);
const [DEX, DEY] = eyeOf(FD);
function descend(g: G, t: number) {
  screen(g);
  drawDust(g, t, 0.4, 40, GOLDC, 7);
  drawSphere(g, SPH.x, SPH.y, SPH.r, t, 1, 0.7, 0.35);
  drawEmit(g, SPH.x, SPH.y, SPH.r, t, A(49), 0.45, BEAT * 2, 260);
  drawPlane(g, PD, 0.9, t);
  drawWorld(g, PD, 0.85, t, 1, 260);
  // 那一缕光：从球上分出来，往下垂，落进头里
  const p = ramp(t, A(51) + 0.1, A(52) + 0.3, ease.inOut2);
  const split = ramp(t, A(51), A(51) + 0.5);
  dot(g, SPH.x, SPH.y + SPH.r, 40, '235,245,255', 0.8 * split * (1 - p * 0.5));
  drawStrand(g, SPH.x, SPH.y + SPH.r, DEX, DEY, split, t, p, 2.2);
  // 身体：还没有光时很暗，光落进来就亮了，有了「这里」以后全身亮起
  const inB = ramp(t, A(52) + 0.2, A(52) + 0.9);
  const life = ramp(t, A(54), A(54) + 0.8);
  const b = 0.22 + 0.45 * inB + 0.33 * life;
  figure(g, FD, 1, t, b, life);
  // 落进来那一下：头顶一圈光
  const hit = ramp(t, A(52) + 0.25, A(52) + 1.3, ease.out3);
  if (hit > 0 && hit < 1) {
    g.save();
    g.strokeStyle = `rgba(${MOONC},${0.8 * (1 - hit)})`;
    g.lineWidth = 3;
    g.shadowColor = `rgba(${MOONC},0.9)`;
    g.shadowBlur = 16;
    g.beginPath();
    g.arc(DEX, DEY, 20 + 240 * hit, 0, Math.PI * 2);
    g.stroke();
    g.restore();
  }
  // 「这里」：眼睛后面的光点 + 往外看的视线
  const here = ramp(t, A(53), A(53) + 0.4);
  drawObserver(g, DEX, DEY, here * 0.75, 100);
  if (here > 0) {
    const look = ramp(t, A(53) + 0.2, A(53) + 1.0, ease.out3);
    const tx = lerp(DEX, 1600, look);
    g.save();
    const wedge = new Path2D();
    wedge.moveTo(DEX + 10, DEY);
    wedge.lineTo(tx, DEY - 170 * look);
    wedge.lineTo(tx, DEY + 150 * look);
    wedge.closePath();
    const lg = g.createLinearGradient(DEX, 0, 1600, 0);
    lg.addColorStop(0, `rgba(${MOONC},${0.45 * here})`);
    lg.addColorStop(1, `rgba(${MOONC},0)`);
    g.fillStyle = lg;
    g.fill(wedge);
    g.restore();
    // 标签
    const lab = new Path2D();
    lab.moveTo(DEX - 14, DEY - 10);
    lab.lineTo(DEX - 120, DEY - 90);
    lab.lineTo(DEX - 200, DEY - 90);
    glowStroke(g, lab, MOONC, 0.8 * here, 1.4, 8);
    text(g, '这里', DEX - 214, DEY - 90, 46, here, {align: 'right', col: '226,238,255', glow: 16});
  }
  // 生命：脚下一圈光扩开
  if (life > 0 && life < 1) {
    g.save();
    g.translate(FD.cx, FD.feetY);
    g.scale(1, 0.22);
    g.strokeStyle = `rgba(255,226,170,${0.8 * (1 - life)})`;
    g.lineWidth = 6;
    g.beginPath();
    g.arc(0, 0, 60 + 520 * life, 0, Math.PI * 2);
    g.stroke();
    g.restore();
  }
  text(g, '生命', FD.cx + 330, FD.top + 120, 64, 0.95 * ramp(t, A(54) + 0.2, A(54) + 0.8), {col: '246,226,186', weight: 900, glow: 24});
}
export const Descend = mk(descend);

// ---------------- Interface：A55–A61 ----------------
const BRN = {x: 960, y: 440, s: 250};
const JX = BRN.x + 0.05 * BRN.s;
const JY = BRN.y - 0.93 * BRN.s; // 接口：那一缕光和大脑接上的地方
const PI2: Plane = {cx: 960, yn: 880, yf: 640, wn: 1100, wf: 700};
const LEFT_M: [number, number][] = [[-1, 0.05], [-0.86, 0.5], [-0.74, 0.3], [-0.62, 0.85], [-0.5, 0.4], [-0.4, 0.15]];
const RIGHT_M: [number, number][] = [[0.42, 0.12], [0.54, 0.6], [0.64, 0.35], [0.76, 0.95], [0.88, 0.42], [1, 0.08]];
function nerves(g: G, a: number) {
  if (a <= 0.004) return;
  const p = new Path2D();
  const x0 = BRN.x - 0.28 * BRN.s;
  const y0 = BRN.y + 1.1 * BRN.s;
  p.moveTo(x0, y0);
  p.lineTo(x0, 1080);
  for (let i = 0; i < 6; i++) {
    const y = y0 + 40 + i * 50;
    const L = 90 + i * 30;
    p.moveTo(x0, y);
    p.quadraticCurveTo(x0 - L * 0.5, y + 10, x0 - L, y + 40);
    p.moveTo(x0, y);
    p.quadraticCurveTo(x0 + L * 0.5, y + 10, x0 + L, y + 40);
  }
  glowStroke(g, p, GOLDC, a, 1.6, 8);
}
function iface(g: G, t: number) {
  screen(g);
  // 亮度：调暗 → 关上 → 打开
  const br = keyed(t, [[A(55), 1], [A(56), 1], [A(56) + 0.9, 0.35], [A(58), 0.35], [A(58) + 0.8, 0.04], [A(60), 0.04], [A(60) + 0.7, 1]]);
  const world = keyed(t, [[A(56), 1], [A(56) + 0.9, 0.22], [A(58), 0.22], [A(58) + 0.8, 0.0], [A(60) + 0.2, 0.0], [A(60) + 1.6, 1]], ease.inOut2);
  const redraw = t > A(60) ? ramp(t, A(60) + 0.2, A(60) + 1.6, ease.inOut2) : 1;
  // 世界：光幕和两边的山
  drawPlane(g, PI2, 0.8 * Math.max(world, 0.08), t);
  drawRidge(g, ridgePts(PI2, 0.95, LEFT_M, 330), world, redraw);
  drawRidge(g, ridgePts(PI2, 0.95, RIGHT_M, 330), world, redraw);
  drawRidge(g, ridgePts(PI2, 0.5, HILLS, 200), 0.8 * world, redraw);
  // 身体（脊髓和神经）+ 大脑
  const enter = ramp(t, A(55) - 0.2, A(55) + 1.0, ease.inOut2);
  nerves(g, 0.75 * Math.max(br, 0.1) * enter);
  drawBrain(g, BRN.x, BRN.y, BRN.s, Math.max(br, 0.06) * enter, t, enter);
  // 那一缕光从上面接进来
  const strong = 1 + 0.6 * win(t, A(57), A(57) + 0.3, A(57, 4), A(58));
  drawStrand(g, JX, -20, JX, JY, 1, t, 1, 2.2 * strong);
  dot(g, JX, JY, 60 * strong, MOONC, 0.6);
  const port = new Path2D();
  port.ellipse(JX, JY, 36, 12, 0, 0, Math.PI * 2);
  glowStroke(g, port, MOONC, 0.9 * enter, 2, 14);
  // 标注
  const la = ramp(t, A(55) + 0.4, A(55) + 1.0);
  text(g, '第 6 层', JX + 40, 150, 40, la, {align: 'left', col: '226,238,255', glow: 14});
  text(g, '第 3 层', 330, 600, 40, la * Math.max(world, 0.3), {align: 'left', col: '246,226,186', glow: 10});
  text(g, '接口', JX - 60, JY - 6, 40, la, {align: 'right', col: '246,226,186', glow: 12});
  // 钟
  const c1 = win(t, A(58), A(58) + 0.35, A(60) - 0.1, A(60) + 0.2);
  const c2 = ramp(t, A(60), A(60) + 0.35);
  drawClock(g, 1440, 330, '03:12', '深睡 · 无梦', c1);
  drawClock(g, 1440, 330, '06:58', '醒来', c2);
}
export const Interface = mk(iface);

// ---------------- Renew：A61–A67 ----------------
const FR = standing(760, 840, 640);
const [REX, REY] = eyeOf(FR);
let SPOTS: [number, number][] | null = null;
function spots(g: G, fig: Fig) {
  if (SPOTS) return SPOTS;
  const out: [number, number][] = [];
  for (let i = 0; out.length < 140 && i < 5000; i++) {
    const x = fig.cx + (hash(i * 1.37) - 0.5) * 300 * fig.s;
    const y = fig.top + hash(i * 2.71) * 962 * fig.s;
    if (g.isPointInPath(fig.both, x, y)) out.push([x, y]);
  }
  SPOTS = out;
  return out;
}
const KID = standing(560, 660, 200);
const OLD = standing(1360, 660, 330);
function renew(g: G, t: number) {
  screen(g);
  // ---- 身体一直在换 ----
  const a1 = 1 - ramp(t, A(64) - 0.3, A(64) + 0.3, ease.inOut2);
  if (a1 > 0) {
    figure(g, FR, a1, t, 0.8, 0.4);
    const fast = 1 + 3 * ramp(t, A(62), A(63));
    spots(g, FR).forEach(([x, y], i) => {
      const ph = (t * 0.35 * fast + hash(i * 9.1)) % 1;
      const off = ph < 0.18;
      const spark = ph > 0.18 && ph < 0.3 ? 1 - (ph - 0.18) / 0.12 : 0;
      dot(g, x, y, 8 + 10 * spark, off ? '120,90,50' : '255,232,180', a1 * (off ? 0.3 : 0.75 + 0.25 * spark));
    });
    drawObserver(g, REX, REY, 0.7 * a1, 100);
    // 计数器
    const ca = ramp(t, A(62), A(62) + 0.4) * a1;
    if (ca > 0) {
      const n = Math.max(0, (t - A(62)) * 3.8e6);
      text(g, '每秒约 380 万个', 1180, 330, 40, ca, {align: 'left', col: '169,159,140', weight: 500});
      text(g, fmt(Math.floor(n)), 1180, 430, 96, ca, {align: 'left', col: '246,226,186', weight: 900, glow: 18, font: '"Noto Serif SC"'});
      text(g, '个细胞，换成了新的', 1184, 520, 40, ca, {align: 'left', col: '244,234,214', weight: 700});
      text(g, '看的那一点，一动不动', 1184, 640, 34, ca * ramp(t, A(63), A(63) + 0.5), {align: 'left', col: '226,238,255', weight: 700});
      const lead = new Path2D();
      lead.moveTo(REX + 26, REY);
      lead.lineTo(1170, 640);
      glowStroke(g, lead, MOONC, 0.4 * ca * ramp(t, A(63), A(63) + 0.5), 1.2, 6);
    }
  }
  // ---- 国王和恒河 ----
  const a2 = ramp(t, A(64) - 0.2, A(64) + 0.4);
  if (a2 > 0) {
    // 河：一束束往右流的线
    for (let k = 0; k < 9; k++) {
      const y = 700 + k * 16;
      const pts: [number, number][] = [];
      for (let i = 0; i <= 40; i++) {
        const x = (i / 40) * 1920;
        pts.push([x, y + Math.sin(x / 140 + k + t * 1.2) * 6]);
      }
      glowStroke(g, polyPath(pts), k % 2 ? GOLDC : '226,238,255', (0.35 - k * 0.02) * a2, 1.4, 6);
      for (let q = 0; q < 3; q++) {
        const f = (t * 0.08 + hash(k * 5 + q)) % 1;
        dot(g, f * 1920, y + Math.sin((f * 1920) / 140 + k + t * 1.2) * 6, 10, '255,240,210', 0.7 * a2);
      }
    }
    text(g, '恒河', 1780, 680, 34, 0.8 * a2, {align: 'right', col: '169,159,140', weight: 700});
    // 三岁的孩子，六十二岁的老人
    const kidA = a2 * ramp(t, A(64), A(64) + 0.4);
    const oldA = a2 * ramp(t, A(64, 3), A(64, 3) + 0.5);
    figure(g, KID, kidA, t, 0.9, 0);
    figure(g, OLD, oldA, t, 0.75, 0);
    // 老人：拐杖和脸上的皱纹
    if (oldA > 0) {
      const cane = new Path2D();
      cane.moveTo(OLD.cx + 120 * OLD.s, OLD.top + 560 * OLD.s);
      cane.lineTo(OLD.cx + 165 * OLD.s, OLD.feetY);
      cane.moveTo(OLD.cx + 120 * OLD.s, OLD.top + 560 * OLD.s);
      cane.quadraticCurveTo(OLD.cx + 110 * OLD.s, OLD.top + 520 * OLD.s, OLD.cx + 90 * OLD.s, OLD.top + 540 * OLD.s);
      glowStroke(g, cane, GOLDC, oldA, 2, 8);
      const wr = ramp(t, A(65), A(65) + 0.6);
      const w = new Path2D();
      for (let i = 0; i < 3; i++) {
        const y = OLD.headY - 26 * OLD.s + i * 14 * OLD.s;
        w.moveTo(OLD.cx - 22 * OLD.s, y);
        w.quadraticCurveTo(OLD.cx, y - 5 * OLD.s, OLD.cx + 22 * OLD.s, y);
      }
      glowStroke(g, w, '255,226,170', oldA * (0.4 + 0.6 * wr), 1.4, 6);
    }
    text(g, '3 岁', KID.cx, KID.feetY + 40, 38, kidA, {col: '246,226,186'});
    text(g, '62 岁', OLD.cx, OLD.feetY + 40, 38, oldA, {col: '246,226,186'});
    // 年份走过去
    const yrs = Math.floor(3 + 59 * ramp(t, A(64, 2), A(64, 3) + 0.3, ease.linear));
    const ya = win(t, A(64, 2), A(64, 2) + 0.2, A(64, 4), A(65));
    const arr = new Path2D();
    arr.moveTo(KID.cx + 90, KID.headY + 120);
    arr.lineTo(OLD.cx - 150, KID.headY + 120);
    glowStroke(g, arr, GOLDC, 0.5 * Math.max(ya, oldA * 0.6), 1.4, 6);
    text(g, `${yrs} 岁`, (KID.cx + OLD.cx) / 2, KID.headY + 80, 34, ya, {col: '169,159,140', weight: 500});
    // 看河的那一点：两个人眼睛后面同一缕月白
    const [kx, ky] = eyeOf(KID);
    const [ox, oy] = eyeOf(OLD);
    const same = ramp(t, A(65) + 0.3, A(65) + 1.0);
    const pulse = 0.85 + 0.15 * Math.sin(t * 5);
    drawObserver(g, kx, ky, kidA * 0.6 * (same > 0 ? pulse : 1), 80);
    drawObserver(g, ox, oy, oldA * 0.6 * (same > 0 ? pulse : 1), 80);
    if (same > 0) {
      g.save();
      g.setLineDash([6, 10]);
      const p = new Path2D();
      p.moveTo(kx, ky);
      p.quadraticCurveTo((kx + ox) / 2, Math.min(ky, oy) - 140, ox, oy);
      glowStroke(g, p, MOONC, 0.8 * same * a2, 1.6, 10);
      g.restore();
      text(g, '没有皱', (kx + ox) / 2, Math.min(ky, oy) - 96, 34, same * a2, {col: '226,238,255', weight: 700, glow: 12});
    }
    // 原文卡
    drawQuote(g, '汝面虽皱，而此见精，性未曾皱', 960, 140, 64, a2 * ramp(t, A(65), A(65) + 0.3), ramp(t, A(65), A(65) + 1.2, ease.inOut2));
  }
  void clamp;
  void cam;
  void MOUNTAINS;
  void drawWorld;
}
export const Renew = mk(renew);
