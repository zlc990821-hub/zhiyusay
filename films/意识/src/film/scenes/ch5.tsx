// 五 · 修真：光要想起自己是光；回过头找一直在看的；念头来去在第 3 层，看着它们的在第 6 层；这条路很难；
// 此刻你在看这一行字；那一缕光从哪里来——意识，是宇宙分给你的一缕光；明早睁眼的那一刻。出处页、片尾。
import {clamp, ease, hash, keyed, lerp, ramp} from '../../engine/motion';
import {BEAT} from '../beats';
import {B, OUTRO_AT, SRC_AT, TOTAL} from '../script';
import {
  G, GOLDC, MOONC, Plane, Step, closedPath, dot, drawBrain, drawBubble, drawClock, drawDMN, drawDust, drawEmit, drawFigureLite,
  drawObserver, drawPlane, drawQuote, drawSlab, drawSphere, drawStrand, drawWorld, eyeOf, figure, figurePaths, glowStroke,
  polyPath, pp, screen, standing, text, win,
} from '../world';
import {V0, triad} from './ch4';
import {mk} from './mk';

// ---------------- Turn：B25–B34 ----------------
const FT = standing(560, 810, 470);
const [TX, TY] = eyeOf(FT);
const S3: Step = {x: 560, y: 836, w: 560, n: ''};
const S6: Step = {x: 1240, y: 300, w: 440, n: ''};
// 视线：往外射出去，掉头，沿原路折回眼睛后面
const SIGHT: [number, number][] = (() => {
  const pts: [number, number][] = [];
  const far = 1540;
  for (let i = 0; i <= 24; i++) pts.push([lerp(TX + 20, far, i / 24), TY]);
  for (let i = 1; i <= 16; i++) {
    const th = Math.PI / 2 - (i / 16) * Math.PI;
    pts.push([far + Math.cos(th) * 70, TY - 70 + Math.sin(th) * 70]);
  }
  for (let i = 1; i <= 24; i++) pts.push([lerp(far, TX - 30, i / 24), TY - 140]);
  // 最后从头顶后面绕下来，落回眼睛后面
  for (let i = 1; i <= 10; i++) {
    const u = i / 10;
    const ax = TX - 30;
    const ay = TY - 140;
    const cx = TX - 120;
    const cy = TY - 120;
    const bx = TX - 6;
    const by = TY;
    pts.push([(1 - u) * (1 - u) * ax + 2 * u * (1 - u) * cx + u * u * bx, (1 - u) * (1 - u) * ay + 2 * u * (1 - u) * cy + u * u * by]);
  }
  return pts;
})();
const THOUGHTS: [string, number, number][] = [
  ['明天的事', TX + 170, TY - 170],
  ['饿了', TX - 190, TY - 120],
  ['他那句话', TX + 220, TY + 30],
  ['烦', TX - 140, TY + 90],
];
function turn(g: G, t: number) {
  screen(g);
  // 顶上那一点闪了一下；「修真」两个字写出来
  const a0 = 1 - ramp(t, B(27) - 0.3, B(27) + 0.2, ease.inOut2);
  if (a0 > 0) {
    const fl = Math.max(0, Math.sin(Math.min(1, ramp(t, B(25) + 0.2, B(25) + 1.2, ease.linear)) * Math.PI * 3)) * (1 - ramp(t, B(26), B(26) + 0.3));
    const dimTri = 1 - 0.75 * ramp(t, B(26), B(26) + 0.6);
    triad(g, t, {a: a0 * dimTri, k0: 1, k1: 1, k2: 1, edges: 1, top: 0.12 + 0.88 * fl, w: 4.8, labels: 1 - ramp(t, B(26), B(26) + 0.4)});
    if (fl > 0) dot(g, V0[0], V0[1], 220, MOONC, 0.5 * fl * a0);
    drawQuote(g, '修 真', 960, 470, 170, a0 * ramp(t, B(26), B(26) + 0.3), ramp(t, B(26), B(26) + 1.1, ease.inOut2));
  }
  const a1 = ramp(t, B(27) - 0.2, B(27) + 0.3);
  if (a1 <= 0) return;
  // 台阶：人站在「3」上；「6」在右上
  const six = ramp(t, B(32) - 0.1, B(32) + 0.5);
  drawSlab(g, S3, a1, 0.3);
  text(g, '3', S3.x - S3.w / 2 - 70, S3.y + 6, 96, a1, {weight: 900, col: '246,226,186', glow: 12});
  const s6a = a1 * ramp(t, B(31), B(31) + 0.5) * (1 - 0.6 * ramp(t, B(33), B(33) + 0.5));
  drawSlab(g, S6, s6a, six, MOONC);
  text(g, '6', S6.x + S6.w / 2 + 70, S6.y + 6, 96, s6a, {weight: 900, col: '226,238,255', glow: 12 + 20 * six});
  figure(g, FT, a1, t, 1, 0.15);
  // 回过头：视线
  const out = ramp(t, B(27), B(28) - 0.1, ease.inOut2);
  if (out > 0) {
    const n = SIGHT.length - 1;
    const half = 24 + 16;
    const p1 = Math.min(1, (out * n) / half);
    const p2 = clamp((out * n - half) / (n - half));
    glowStroke(g, polyPath(SIGHT.slice(0, half + 1), p1), '255,226,170', 0.85 * a1 * (1 - 0.6 * ramp(t, B(28) + 0.5, B(29))) * (1 - ramp(t, B(30), B(31) - 0.2)), 2.4, 12);
    if (p2 > 0) glowStroke(g, polyPath(SIGHT.slice(half), p2), MOONC, a1 * (1 - 0.6 * ramp(t, B(28) + 0.5, B(29))) * (1 - ramp(t, B(30), B(31) - 0.2)), 2.6, 14);
    const tipI = Math.min(n, Math.floor(out * n));
    const [hx, hy] = SIGHT[tipI];
    if (out < 1) dot(g, hx, hy, 26, '255,245,220', a1);
    // 远处一座小山：往外看的那个方向
    const m: [number, number][] = [[1440, 520], [1500, 440], [1540, 470], [1600, 380], [1660, 460], [1720, 520]];
    glowStroke(g, polyPath(m), GOLDC, 0.6 * a1 * (1 - ramp(t, B(29), B(30))), 2, 8);
  }
  // 找到那个一直在看的：光点亮起来
  const found = ramp(t, B(28) - 0.15, B(28) + 0.5);
  drawObserver(g, TX, TY, a1 * (0.55 + 0.55 * found), 110);
  if (found > 0 && found < 1) {
    g.save();
    g.strokeStyle = `rgba(${MOONC},${0.8 * (1 - found)})`;
    g.lineWidth = 3;
    g.beginPath();
    g.arc(TX, TY, 20 + 200 * found, 0, Math.PI * 2);
    g.stroke();
    g.restore();
  }
  // 念头：来了，看着它来；走了，看着它走
  const comeT = B(29);
  const k1 = ramp(t, comeT, comeT + 0.8, ease.out3);
  const go = ramp(t, B(30), B(30) + 1.4, ease.in2);
  if (k1 > 0 && go < 1) {
    const x = lerp(TX + 30, TX + 230, k1) + 380 * go;
    const y = lerp(TY - 30, TY - 230, k1) - 160 * go;
    const r = 70 * (1 + 0.3 * go);
    drawBubble(g, x, y, r, (1 - go) * a1, '念头', GOLDC, 34);
    // 月白的光照着它
    g.save();
    const beam = new Path2D();
    beam.moveTo(TX, TY);
    beam.lineTo(x - r * 0.7, y - r * 0.7);
    beam.lineTo(x + r * 0.7, y + r * 0.7);
    beam.closePath();
    g.fillStyle = `rgba(${MOONC},${0.22 * (1 - go) * a1})`;
    g.fill(beam);
    g.restore();
  }
  if (go > 0.6) {
    for (let i = 0; i < 14; i++) {
      const p = clamp((go - 0.6) / 0.4);
      const th = (i / 14) * Math.PI * 2;
      dot(g, TX + 610 + Math.cos(th) * 90 * p, TY - 390 + Math.sin(th) * 90 * p, 10, '255,232,180', (1 - p) * a1);
    }
  }
  // 来来去去的念头，都在第 3 层；看着它们的在第 6 层
  if (t > B(31) - 0.2) {
    THOUGHTS.forEach(([s, x, y], i) => {
      const life = ((t - B(31)) / (BEAT * 3) + i * 0.27) % 1;
      const k = Math.sin(Math.PI * clamp(life));
      const on = ramp(t, B(31) + i * 0.2, B(31) + 0.4 + i * 0.2);
      drawBubble(g, x, y - 40 * life, 52 * (0.6 + 0.4 * k), k * on * a1 * (1 - 0.7 * ramp(t, B(33), B(33) + 0.4)), s, GOLDC, s.length > 2 ? 22 : 28);
    });
  }
  if (six > 0) {
    drawStrand(g, S6.x, S6.y - 30, TX, TY, a1 * six, t, ramp(t, B(32), B(32) + 0.6, ease.inOut2), 2.2);
  }
  // 常这样练的人，讲「我」的那张网更安静（PNAS 2011）
  const bA = ramp(t, B(33) - 0.1, B(33) + 0.5) * a1;
  if (bA > 0) {
    drawBrain(g, 1430, 600, 190, bA * 0.7, t, 1);
    drawDMN(g, 1430, 600, 190, bA, t, (i) => 1 - 0.85 * ramp(t, B(33) + 0.4 + i * 0.25, B(33) + 0.8 + i * 0.25));
    text(g, '讲「我」的那张网', 1430, 860 - 40, 34, bA, {col: '246,226,186', weight: 700, glow: 8});
  }
}
export const Turn = mk(turn);

// ---------------- Path：B34–B37 ----------------
const ROUTE: [number, number][] = (() => {
  const pts: [number, number][] = [];
  for (let i = 0; i <= 60; i++) {
    const u = i / 60;
    pts.push([lerp(330, 1480, u) + Math.sin(u * 9) * 120 * (1 - u * 0.4), lerp(820, 300, u ** 0.9)]);
  }
  return pts;
})();
const FP = standing(300, 840, 170);
const S6P: Step = {x: 1500, y: 290, w: 360, n: ''};
function pathScene(g: G, t: number) {
  screen(g);
  drawDust(g, t, 0.4, 40, MOONC, 11);
  drawSlab(g, S6P, ramp(t, B(34) - 0.3, B(34) + 0.3), 0.7, MOONC);
  text(g, '6', S6P.x + S6P.w / 2 + 60, S6P.y + 6, 90, ramp(t, B(34) - 0.3, B(34) + 0.3), {weight: 900, col: '226,238,255', glow: 20});
  dot(g, S6P.x, S6P.y - 40, 180, MOONC, 0.35);
  const draw = ramp(t, B(34), B(34) + 1.6, ease.inOut2);
  g.save();
  g.setLineDash([2, 12]);
  glowStroke(g, polyPath(ROUTE, draw, true), '255,232,180', 0.8, 2.2, 10);
  g.restore();
  figure(g, FP, ramp(t, B(34) - 0.3, B(34) + 0.3), t, 1, 0);
  // 脚印：越往上越稀；第 35 小节起一个个淡掉
  for (let i = 2; i < 58; i += 2) {
    const s = i / 60;
    if (hash(i * 1.7) < s * 0.95) continue;
    const [x0, y0] = ROUTE[i];
    const [x1, y1] = ROUTE[i + 1];
    const th = Math.atan2(y1 - y0, x1 - x0);
    const vis = ramp(t, B(34) + s * 1.6, B(34) + s * 1.6 + 0.2) * (1 - ramp(t, B(35) + hash(i * 3.3) * 3.2, B(35) + hash(i * 3.3) * 3.2 + 0.4) * (hash(i * 9.1) < 0.8 ? 1 : 0));
    if (vis <= 0) continue;
    for (const side of [-1, 1]) {
      g.save();
      g.translate(x0 + Math.cos(th + Math.PI / 2) * 10 * side, y0 + Math.sin(th + Math.PI / 2) * 10 * side);
      g.rotate(th);
      g.fillStyle = `rgba(255,226,170,${0.8 * vis})`;
      g.shadowColor = 'rgba(255,214,140,0.8)';
      g.shadowBlur = 8;
      g.beginPath();
      g.ellipse(side * 3, 0, 8, 4, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
  }
  text(g, '远古', 420, 900 - 60, 34, ramp(t, B(35), B(35) + 0.4), {col: '169,159,140', weight: 700});
  text(g, '今天', 1260, 300, 34, ramp(t, B(36), B(36) + 0.4), {col: '169,159,140', weight: 700});
}
export const Path = mk(pathScene);

// ---------------- Now：B37–B42 ----------------
const CAP = {x0: 600, x1: 1320, y0: 880, y1: 982};
const N3: Step = {x: 960, y: 640, w: 900, n: ''};
const N6: Step = {x: 960, y: 250, w: 560, n: ''};
function nowScene(g: G, t: number) {
  screen(g);
  // 往上走：第 40 小节起，所有东西往下沉，光球从上面下来
  const up = ramp(t, B(40), B(42) - 0.1, ease.inOut3);
  const dy = up * 900;
  // 框住字幕的细框 → 变金、升到「3」上
  const fA = ramp(t, B(37) + 0.1, B(37) + 0.7);
  const lift = ramp(t, B(38), B(38) + 0.9, ease.inOut3);
  const gold = ramp(t, B(38), B(38) + 0.4);
  const fx0 = CAP.x0;
  const fx1 = CAP.x1;
  const fy0 = lerp(CAP.y0, N3.y - 150, lift) + dy;
  const fy1 = lerp(CAP.y1, N3.y - 50, lift) + dy;
  g.save();
  g.translate(0, 0);
  const box = new Path2D();
  box.rect(fx0, fy0, fx1 - fx0, fy1 - fy0);
  if (fA > 0) {
    const per = 2 * (fx1 - fx0 + fy1 - fy0);
    g.setLineDash([per * fA, per]);
    glowStroke(g, box, gold > 0.5 ? GOLDC : MOONC, fA, 2, 12);
    g.setLineDash([]);
  }
  g.restore();
  // 框里的那一行字（升上去以后）
  text(g, '此刻，你在看这一行字', 960, (fy0 + fy1) / 2 + 2, 52, lift, {col: '244,234,214', weight: 700});
  // 台阶
  const s3 = ramp(t, B(38), B(38) + 0.6);
  g.save();
  g.translate(0, dy);
  drawSlab(g, N3, s3, 0.4);
  text(g, '3', N3.x - N3.w / 2 - 70, N3.y + 6, 96, s3, {weight: 900, col: '246,226,186', glow: 12});
  const s6 = ramp(t, B(39) - 0.1, B(39) + 0.4);
  drawSlab(g, N6, s6, s6, MOONC);
  text(g, '6', N6.x + N6.w / 2 + 70, N6.y + 6, 96, s6, {weight: 900, col: '226,238,255', glow: 26});
  g.restore();
  if (s6 > 0) drawStrand(g, N6.x, N6.y - 30 + dy, 960, fy0, s6, t, ramp(t, B(39), B(39) + 0.6, ease.inOut2), 2.2);
  // 那一缕光一路往上，接到球上
  if (up > 0) {
    const sy = lerp(-700, 330, up);
    drawStrand(g, 960, sy, 960, N6.y - 30 + dy, up, t, 1, 2);
    drawSphere(g, 960, sy - 110, 110, t, up, 0.8, 0.4);
    drawEmit(g, 960, sy - 110, 110, t, B(40), 0.5 * up, BEAT, 320);
  }
}
export const Now = mk(nowScene);

// ---------------- Source：B42–B51 ----------------
const PS: Plane = {cx: 960, yn: 880, yf: 560, wn: 1150, wf: 520};
const CROWD: {fig: ReturnType<typeof figurePaths>; ex: number; ey: number}[] = (() => {
  const out: {fig: ReturnType<typeof figurePaths>; ex: number; ey: number}[] = [];
  for (let i = 0; i < 70; i++) {
    const u = hash(i * 2.3) * 1.9 - 0.95;
    const v = 0.08 + hash(i * 5.7) * 0.9;
    if (Math.abs(u) < 0.12 && v < 0.3) continue;
    const [x, y, s] = pp(PS, u, v);
    const h = 120 * s;
    const fig = figurePaths(Math.round(x), Math.round(y - h), Math.round((h / 962) * 1000) / 1000);
    const [ex, ey] = eyeOf(fig);
    out.push({fig, ex, ey});
  }
  return out.sort((a, b) => a.fig.feetY - b.fig.feetY);
})();
const FRONT = standing(960, 900, 300);
const [FX, FY] = eyeOf(FRONT);
const BIGF = standing(700, 860, 520);
const [BX, BY] = eyeOf(BIGF);
const SB = {x: 960, y: 210, r: 120};
function source(g: G, t: number) {
  screen(g);
  // ---- 只剩一缕光，往上看不到头 ----
  const a0 = 1 - ramp(t, B(45) - 0.05, B(45) + 0.3);
  if (a0 > 0) {
    const aIn = a0 * ramp(t, B(42) - 0.3, B(42) + 0.6);
    // 镜头顺着这缕光往上走，越走越快
    const tau = Math.max(0, t - B(42) + 0.3);
    const climb = 180 * tau + 70 * tau * tau;
    const speed = 180 + 140 * tau;
    // 顶上越来越亮：在靠近源头
    const near = ramp(t, B(42) + 0.4, B(45), ease.in2);
    dot(g, 960, -60, 380 + 420 * near, MOONC, (0.08 + 0.3 * near) * aIn);
    // 穿过一层又一层的光环
    g.save();
    for (let k = 0; k < 6; k++) {
      const y = ((climb * 0.9 + k * 260) % 1560) - 240;
      const d = (y + 240) / 1560; // 0 顶上远处 → 1 下面近处
      const rx = 120 + 760 * d * d;
      const ry = 14 + 70 * d * d;
      g.strokeStyle = `rgba(${MOONC},${0.38 * aIn * Math.sin(Math.PI * d)})`;
      g.lineWidth = 1 + 2 * d;
      g.beginPath();
      g.ellipse(960, y, rx, ry, 0, 0, Math.PI * 2);
      g.stroke();
    }
    g.restore();
    drawStrand(g, 960, -60, 960, 1140, aIn, t, 1, 2.4);
    // 光沿着这一缕往上跑
    for (let k = 0; k < 5; k++) {
      const y = 1140 - ((tau * 520 + k * 260) % 1300);
      dot(g, 960, y, 26, '235,245,255', 0.85 * aIn);
    }
    // 光尘往下掠过，速度越快拖得越长
    g.save();
    g.lineCap = 'round';
    for (let i = 0; i < 70; i++) {
      const x = 960 + (hash(i * 7.7) - 0.5) * 1700;
      const y = ((climb * (0.6 + hash(i * 2.9) * 0.8) + hash(i * 3.1) * 1300) % 1300) - 80;
      const len = Math.min(90, speed * (0.03 + 0.05 * hash(i * 4.4)));
      g.strokeStyle = `rgba(${MOONC},${(0.25 + 0.35 * hash(i)) * aIn})`;
      g.lineWidth = 1.5 + 2 * hash(i * 9.1);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x, y - len);
      g.stroke();
    }
    g.restore();
  }
  // ---- 光球整个亮起，千万缕光垂向无数个人，其中一缕连到眼前这一个 ----
  const a1 = ramp(t, B(45) - 0.05, B(45) + 0.25) * (1 - ramp(t, B(47) - 0.3, B(47) + 0.3, ease.inOut2));
  if (a1 > 0) {
    const burst = ramp(t, B(45), B(45) + 1.2, ease.out3);
    drawPlane(g, PS, a1 * 0.8, t);
    g.save();
    g.globalCompositeOperation = 'lighter';
    CROWD.forEach(({ex, ey}, i) => {
      const p = ramp(t, B(45) + 0.1 + hash(i * 1.3) * 0.8, B(45) + 0.6 + hash(i * 1.3) * 0.8, ease.in2);
      if (p <= 0) return;
      g.strokeStyle = `rgba(${MOONC},${0.22 * a1})`;
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(SB.x + (ex - 960) * 0.08, SB.y + SB.r * 0.8);
      g.lineTo(lerp(SB.x, ex, p), lerp(SB.y + SB.r, ey, p));
      g.stroke();
    });
    g.restore();
    CROWD.forEach(({fig, ex, ey}, i) => {
      const lit = ramp(t, B(45) + 0.6 + hash(i * 1.3) * 0.8, B(45) + 1.0 + hash(i * 1.3) * 0.8);
      drawFigureLite(g, fig, a1 * (0.5 + 0.5 * lit), GOLDC, 0.15 + 0.2 * lit);
      dot(g, ex, ey, 10 + 8 * fig.s * 10, '235,245,255', lit * a1);
    });
    figure(g, FRONT, a1, t, 1, 0.2);
    drawStrand(g, SB.x, SB.y + SB.r, FX, FY, a1, t, ramp(t, B(45) + 0.2, B(46), ease.inOut2), 2.6);
    drawObserver(g, FX, FY, a1 * ramp(t, B(46) - 0.1, B(46) + 0.3) * 0.7, 90);
    drawEmit(g, SB.x, SB.y, SB.r, t, B(45), a1, BEAT, 600);
    drawSphere(g, SB.x, SB.y, SB.r * (1 + 0.15 * (1 - burst)), t, a1, 0.6, 1 - 0.5 * burst);
    drawQuote(g, '意识', SB.x, SB.y + 4, 84, a1 * ramp(t, B(45) + 0.3, B(45) + 0.8), 1);
  }
  // ---- 它借你的眼睛，看它自己画出来的世界；每晚闭上，每早睁开 ----
  const a2 = ramp(t, B(47) - 0.2, B(47) + 0.4);
  if (a2 > 0) {
    const world = keyed(t, [[B(48), 0.15], [B(48) + 0.8, 1], [B(49), 1], [B(49) + 0.8, 0.08], [B(50), 0.08], [B(50) + 1.5, 1]], ease.inOut2);
    const redraw = t > B(50) ? ramp(t, B(50), B(50) + 1.5, ease.inOut2) : t > B(48) ? ramp(t, B(48), B(48) + 1.0, ease.inOut2) : 0.3;
    const P: Plane = {cx: 1240, yn: 880, yf: 560, wn: 760, wf: 420};
    drawPlane(g, P, a2 * Math.max(0.2, world), t);
    drawWorld(g, P, a2 * world, t, redraw, 300);
    const body = keyed(t, [[B(49), 1], [B(49) + 0.8, 0.3], [B(50), 0.3], [B(50) + 0.8, 1]]);
    figure(g, BIGF, a2, t, body, 0.2 * body);
    drawStrand(g, BX, -40, BX, BY, a2, t, ramp(t, B(47) - 0.1, B(47) + 0.6, ease.inOut2), 2.4);
    drawObserver(g, BX, BY, a2 * 0.8, 110);
    // 视线
    const look = ramp(t, B(48), B(48) + 0.7, ease.out3) * keyed(t, [[B(49), 1], [B(49) + 0.6, 0], [B(50), 0], [B(50) + 0.6, 1]]);
    if (look > 0) {
      g.save();
      const wedge = new Path2D();
      wedge.moveTo(BX + 10, BY);
      wedge.lineTo(lerp(BX, 1800, look), BY - 120 * look);
      wedge.lineTo(lerp(BX, 1800, look), BY + 320 * look);
      wedge.closePath();
      const lg = g.createLinearGradient(BX, 0, 1800, 0);
      lg.addColorStop(0, `rgba(${MOONC},${0.4 * look * a2})`);
      lg.addColorStop(1, `rgba(${MOONC},0)`);
      g.fillStyle = lg;
      g.fill(wedge);
      g.restore();
    }
    drawClock(g, 1440, 230, '03:12', '深睡 · 无梦', a2 * win(t, B(49), B(49) + 0.35, B(50) - 0.1, B(50) + 0.2));
    drawClock(g, 1440, 230, '06:58', '醒来', a2 * win(t, B(50), B(50) + 0.35, B(51) - 0.5, B(51)));
  }
}
export const Source = mk(source);

// ---------------- Wake：B51–B55 ----------------
const PW: Plane = {cx: 960, yn: 900, yf: 600, wn: 1300, wf: 760};
function wake(g: G, t: number) {
  screen(g);
  const open = ramp(t, B(52), B(52) + 1.6, ease.inOut3);
  // 地平线
  const hy = 600;
  const hw = lerp(160, 900, open);
  const hl = g.createLinearGradient(960 - hw, 0, 960 + hw, 0);
  hl.addColorStop(0, `rgba(${GOLDC},0)`);
  hl.addColorStop(0.5, `rgba(255,226,170,${0.5 + 0.5 * open})`);
  hl.addColorStop(1, `rgba(${GOLDC},0)`);
  g.save();
  g.strokeStyle = hl;
  g.lineWidth = 2 + 2 * open;
  g.shadowColor = 'rgba(255,214,140,0.9)';
  g.shadowBlur = 20;
  g.beginPath();
  g.moveTo(960 - hw, hy);
  g.lineTo(960 + hw, hy);
  g.stroke();
  g.restore();
  // 天亮：地平线上方一层光
  if (open > 0) {
    const sky = g.createRadialGradient(960, hy, 0, 960, hy, 900 * open);
    sky.addColorStop(0, `rgba(255,214,140,${0.28 * open})`);
    sky.addColorStop(1, 'rgba(255,214,140,0)');
    g.fillStyle = sky;
    g.fillRect(0, 0, 1920, 1080);
    drawPlane(g, PW, open, t);
    drawWorld(g, PW, open, t, open, 240);
  }
  // 一缕月白一直在
  drawStrand(g, 960, -60, 960, hy - 4, ramp(t, B(51) - 0.3, B(51) + 0.5), t, 1, 2.2);
  dot(g, 960, hy, 60, '235,245,255', 0.8);
  // 高处的球轻轻一振
  const sph = ramp(t, B(52) + 0.4, B(53));
  drawSphere(g, 960, 120, 70, t, sph, 0.5 * (1 - ramp(t, B(53), B(54))), 0.4);
  drawEmit(g, 960, 120, 70, t, B(52) + 0.4, sph * (1 - ramp(t, B(53, 3), B(54, 3))), BEAT * 2, 500);
}
export const Wake = mk(wake);

// ---------------- Credits：出处页 ----------------
const SOURCES: [string, string][] = [
  ['1998 年的赌约', 'Nature 新闻，2023 年 6 月'],
  ['七处找心 · 闻性不昏 · 观河', '《楞严经》卷一、卷四、卷二（大正藏 T945）'],
  ['每秒约 380 万个细胞', 'Sender & Milo, Nature Medicine, 2021'],
  ['讲「我」的那张网', 'Raichle et al., PNAS, 2001；Mason et al., Science, 2007'],
  ['近一半在走神', 'Killingsworth & Gilbert, Science, 2010'],
  ['吾丧我', '《庄子·齐物论》'],
  ['回光返照', '石头希迁《草庵歌》'],
  ['吾以观复', '《道德经》第十六章'],
  ['练过的人更安静', 'Brewer et al., PNAS, 2011'],
];
function credits(g: G, t: number) {
  screen(g);
  const a = ramp(t, SRC_AT - 0.2, SRC_AT + 0.5) * (1 - ramp(t, OUTRO_AT - 0.4, OUTRO_AT + 0.1));
  text(g, '出处', 960, 150, 52, a, {col: '246,226,186', weight: 900, glow: 12});
  const line = new Path2D();
  line.moveTo(900, 200);
  line.lineTo(1020, 200);
  glowStroke(g, line, GOLDC, 0.7 * a, 1.4, 6);
  SOURCES.forEach(([k, v], i) => {
    const y = 270 + i * 66;
    const ai = a * ramp(t, SRC_AT + i * 0.08, SRC_AT + 0.4 + i * 0.08);
    text(g, k, 900, y, 32, ai, {align: 'right', col: '169,159,140', weight: 700});
    text(g, v, 940, y, 32, ai, {align: 'left', col: '244,234,214', weight: 500, font: '"Noto Sans SC"'});
  });
}
export const Credits = mk(credits);

// ---------------- Outro：片尾 ----------------
function outro(g: G, t: number) {
  screen(g);
  const s = t - OUTRO_AT;
  const fade = 1 - ramp(t, TOTAL - 1.2, TOTAL - 0.1, ease.inOut2);
  const k = ramp(s, 0.2, 1.2);
  // 一个月白的点挣脱出去，拉出一圈光
  const th = s * 1.4;
  const r = 40 + 220 * ease.out3(clamp(s / 2.2));
  const x = 960 + Math.cos(th) * r;
  const y = 400 + Math.sin(th) * r * 0.32;
  const trail: [number, number][] = [];
  for (let i = 0; i <= 40; i++) {
    const ss = Math.max(0, s - i * 0.03);
    const rr = 40 + 220 * ease.out3(clamp(ss / 2.2));
    trail.push([960 + Math.cos(ss * 1.4) * rr, 400 + Math.sin(ss * 1.4) * rr * 0.32]);
  }
  glowStroke(g, polyPath(trail), MOONC, 0.6 * k * fade, 2, 14);
  drawObserver(g, x, y, k * fade * 0.7, 90);
  drawQuote(g, '离心力', 960, 560, 130, fade * ramp(s, 0.8, 1.6), ramp(s, 0.8, 2.0, ease.inOut2));
  text(g, '不知道，所以继续探索', 960, 720, 46, fade * ramp(s, 1.8, 2.6), {col: '244,234,214', weight: 700, spacing: 6});
}
export const Outro = mk(outro);
void drawFigureLite;
void closedPath;
