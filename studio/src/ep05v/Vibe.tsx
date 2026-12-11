import { AbsoluteFill, Sequence, continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import { useLayoutEffect, useRef, useState } from "react";
import "../fonts";
import "../fontLibrary";
import "@fontsource/noto-sans-sc/500.css";
import "@fontsource/noto-sans-sc/700.css";
import "@fontsource/noto-serif-sc/900.css";
import "@fontsource/eb-garamond/400.css";
import "@fontsource/eb-garamond/400-italic.css";
import "@fontsource/eb-garamond/500.css";
import { SUB_FONT, TITLE_FONT, drawSubtitle, drawTitle } from "../brand/BrandCanvas";
import { Outro } from "../brand/Outro";
import { drawFilm } from "../brand/centrifuge";
import { BARS } from "../ep05/bars";
import { BEAT, CHAPTERS, E, OUTRO_DUR, OUTRO_S, REF_S, S, SUBS, TOTAL, tb } from "./cues";
import {
  CEREBELLUM, DUST, EMB_CELLS, ER, GYRI, HAND_CELLS, HEAD, RAYS, STALK, STARS, bustOutline, bustPath, bustPoints, brainPath,
  clamp, eio, eo3, lerp, nz, ramp, rand, segSD, sm, win,
} from "./geo";

// 第 05 期「死亡」vibe 版（2026-12-11 重做）：无配音，七个视角，字幕双语。
// 一只由细胞组成的手开头；中间一条线从心电图长成一段路；最后一个球穿过平面。画面只由时间 t 决定。
export const VIBE_FRAMES = Math.ceil(TOTAL * 30);

const W = 1920, H = 1080;
const SANS = '"Noto Sans SC"';
const SERIF = '"Noto Serif SC"';
const GARA = '"EB Garamond"';
const MONO = '"JetBrains Mono", "Noto Sans SC", monospace';
const SLIP = '"QIJIFALLBACK", "Noto Serif SC"';
const GOLD = "217,183,122";
const PAPER = "237,228,211";
const INK = "234,234,242";
const DIM = "138,138,160";
const CYAN = "120,222,240";
const SEAL = "181,58,47";

type C2 = CanvasRenderingContext2D;

// 拍点（成片时间）
const BEATS: number[] = [];
for (let b = 1; b <= BARS.length; b++) for (let k = 0; k < 3; k++) BEATS.push(tb(b, k));
const lastBeat = (t: number) => { let lb = -1e9; for (const x of BEATS) { if (x <= t) lb = x; else break; } return lb; };

// ---------- 文字小工具 ----------
const text = (ctx: C2, s: string, x: number, y: number, font: string, color: string, a = 1, align: CanvasTextAlign = "center", ls = 0) => {
  if (a <= 0.003) return;
  ctx.save();
  ctx.globalAlpha = a; ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = "middle";
  (ctx as any).letterSpacing = `${ls}px`;
  ctx.fillText(s, x + (align === "center" ? ls / 2 : 0), y);
  ctx.restore();
};
// 注释：一根金色短竖线 + 一两行小字（画面注释带，y≈70%）
const note = (ctx: C2, x: number, y: number, lines: string[], a: number, align: "left" | "right" = "left") => {
  if (a <= 0.003) return;
  ctx.save(); ctx.globalAlpha = a;
  const dir = align === "left" ? 1 : -1;
  ctx.fillStyle = `rgba(${GOLD},0.9)`; ctx.fillRect(x - (align === "left" ? 0 : 3), y - 18, 3, 36 * lines.length + 4);
  lines.forEach((l, i) => text(ctx, l, x + dir * 16, y + i * 36, `${i === 0 ? 27 : 23}px ${SANS}`, i === 0 ? "#d6dae6" : `rgb(${DIM})`, 1, align));
  ctx.restore();
};
// 一个点 + 引线 + 字
const tag = (ctx: C2, ax: number, ay: number, dx: number, dy: number, label: string, a: number, col = GOLD, size = 26) => {
  if (a <= 0.003) return;
  const p = sm(ramp(a, 0, 0.5)), q = sm(ramp(a, 0.4, 1));
  ctx.save();
  ctx.fillStyle = `rgba(${col},${p})`; ctx.beginPath(); ctx.arc(ax, ay, 4.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = `rgba(${col},${0.75 * p})`; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax + dx * p, ay + dy * p); ctx.stroke();
  text(ctx, label, ax + dx + (dx >= 0 ? 12 : -12), ay + dy, `${size}px ${SANS}`, `rgb(${col})`, q, dx >= 0 ? "left" : "right");
  ctx.restore();
};

// ---------- 纸 ----------
const paper = (ctx: C2, cx: number, cy: number, w: number, h: number, rot: number, a: number, body: (c: C2) => void, tone = PAPER) => {
  if (a <= 0.003) return;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(cx, cy); ctx.rotate(rot);
  ctx.shadowColor = "rgba(0,0,0,0.55)"; ctx.shadowBlur = 30; ctx.shadowOffsetY = 14;
  const g = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
  g.addColorStop(0, `rgb(${tone})`); g.addColorStop(1, "rgb(218,204,178)");
  ctx.fillStyle = g; ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.shadowColor = "transparent";
  // 纸纹
  ctx.globalAlpha = a * 0.06; ctx.strokeStyle = "#6b5535"; ctx.lineWidth = 1;
  for (let k = 0; k < 26; k++) {
    const y = -h / 2 + rand(k, 801) * h;
    ctx.beginPath(); ctx.moveTo(-w / 2 + rand(k, 803) * w * 0.3, y); ctx.lineTo(w / 2 - rand(k, 805) * w * 0.3, y + (rand(k, 807) - 0.5) * 6); ctx.stroke();
  }
  // 旧纸的边
  ctx.globalAlpha = a;
  const v = ctx.createRadialGradient(0, 0, Math.min(w, h) * 0.3, 0, 0, Math.max(w, h) * 0.72);
  v.addColorStop(0, "rgba(120,90,50,0)"); v.addColorStop(1, "rgba(120,90,50,0.22)");
  ctx.fillStyle = v; ctx.fillRect(-w / 2, -h / 2, w, h);
  body(ctx);
  ctx.restore();
};
const seal = (ctx: C2, x: number, y: number, size: number, chars: string, p: number) => {
  if (p <= 0) return;
  const k = 1 + 0.5 * (1 - eo3(p));
  ctx.save();
  ctx.globalAlpha = sm(ramp(p, 0, 0.3)) * 0.92;
  ctx.translate(x, y); ctx.scale(k, k); ctx.rotate(-0.05);
  ctx.fillStyle = `rgb(${SEAL})`;
  ctx.beginPath(); (ctx as any).roundRect(-size / 2, -size / 2, size, size, size * 0.08); ctx.fill();
  ctx.fillStyle = "rgba(248,236,220,0.95)"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  const n = chars.length;
  if (n <= 3) {
    ctx.font = `700 ${size * 0.27}px ${SERIF}`;
    [...chars].forEach((c, i) => ctx.fillText(c, 0, (i - (n - 1) / 2) * size * 0.29));
  } else {
    ctx.font = `700 ${size * 0.36}px ${SERIF}`;
    const cs = [...chars];
    // 竖排、从右往左：右列是前两个字
    ctx.fillText(cs[0], size * 0.2, -size * 0.2); ctx.fillText(cs[1], size * 0.2, size * 0.2);
    ctx.fillText(cs[2], -size * 0.2, -size * 0.2); ctx.fillText(cs[3], -size * 0.2, size * 0.2);
  }
  ctx.restore();
};

// ---------- 背景 ----------
const drawBg = (ctx: C2, t: number) => {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#060814"); g.addColorStop(1, "#0b0c1c");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // 每段的底色光：手和胚胎偏暖，医学和脑偏青，星空和维度偏紫
  const tint = (s: number, e: number) => win(t, s, e, 1.2, 1.2);
  const warm = Math.max(tint(-1, S.h4 + 2.5), tint(S.v4a - 0.5, S.v5b));
  const cyan = tint(S.v1a - 1, S.v3d);
  const violet = Math.max(tint(S.v5b, S.v6a + 1), tint(S.v7a, REF_S + 1));
  const glow = (r: number, gg: number, b: number, a: number) => {
    if (a <= 0) return;
    const rg = ctx.createRadialGradient(960, 520, 0, 960, 520, 900);
    rg.addColorStop(0, `rgba(${r},${gg},${b},${0.2 * a})`); rg.addColorStop(1, `rgba(${r},${gg},${b},0)`);
    ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
  };
  glow(70, 40, 30, warm); glow(20, 50, 70, cyan); glow(45, 35, 80, violet); glow(22, 24, 52, 1);
  // 星点
  const starA = 0.55 + 0.45 * win(t, S.v5a, S.v6b + 1, 2, 2);
  for (const s of STARS) {
    const tw = 0.6 + 0.4 * Math.sin(t * (0.6 + s.b) + s.ph);
    ctx.fillStyle = `rgba(220,225,255,${s.b * tw * 0.55 * starA})`;
    ctx.fillRect(s.x, s.y, s.r, s.r);
  }
  // 虚化光斑
  for (const d of DUST) {
    const x = ((d.x + d.vx * t) % (W + 200) + W + 200) % (W + 200) - 100;
    const y = ((d.y + d.vy * t) % (H + 200) + H + 200) % (H + 200) - 100;
    const rg = ctx.createRadialGradient(x, y, 0, x, y, d.r);
    rg.addColorStop(0, `rgba(200,190,255,${d.a})`); rg.addColorStop(1, "rgba(200,190,255,0)");
    ctx.fillStyle = rg; ctx.fillRect(x - d.r, y - d.r, d.r * 2, d.r * 2);
  }
};

// ---------- 细胞（手和胚胎共用）----------
type Look = { r: number; g: number; b: number };
const drawCell = (ctx: C2, x: number, y: number, r: number, a: number, col: Look, flash = 0) => {
  if (a <= 0.01 || r <= 0.3) return;
  const fr = lerp(col.r, 255, flash), fg = lerp(col.g, 250, flash), fb = lerp(col.b, 235, flash);
  ctx.globalAlpha = a * 0.55;
  ctx.fillStyle = `rgb(${fr | 0},${fg | 0},${fb | 0})`;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = a * 0.95;
  ctx.fillStyle = `rgb(${Math.min(255, fr + 30) | 0},${Math.min(255, fg + 45) | 0},${Math.min(255, fb + 50) | 0})`;
  ctx.beginPath(); ctx.arc(x + r * 0.12, y - r * 0.1, r * 0.42, 0, Math.PI * 2); ctx.fill();
};
// 更替：每个细胞隔一阵死一次，再长一个新的。返回 [透明度, 半径倍数, 下沉, 闪白, 变暗]
const turnover = (t: number, c: { r1: number; r2: number }, pMin: number, pMax: number): [number, number, number, number, number] => {
  const P = pMin + (pMax - pMin) * c.r1;
  const D = 0.9;
  const m = ((t + c.r2 * P) % P + P) % P;
  if (m > D) return [1, 1, 0, 0, 0];
  const u = m / D;
  if (u < 0.45) { const k = u / 0.45; return [1 - k, 1 - 0.45 * k, 7 * k, 0, k]; }
  if (u < 0.55) return [0, 0, 0, 0, 0];
  const k = (u - 0.55) / 0.45;
  return [k, 0.6 + 0.4 * k, 0, 1 - k, 0];
};
const heartPulse = (t: number) => {
  if (t < tb(1)) { const bp = 60 / 72; const m = ((t % bp) + bp) % bp; return Math.exp(-m / 0.22); }
  return Math.exp(-(t - lastBeat(t)) / 0.25);
};

// ================= 片头：一只由细胞组成的手 =================
const HAND_X = 960, HAND_Y = 612;
const T_CONV0 = tb(4, 0), T_CONV1 = tb(4, 2.6);
const drawHookHand = (ctx: C2, t: number) => {
  const a = 1 - sm(ramp(t, T_CONV1 - 0.2, tb(5, 0.3)));
  if (a <= 0 || t > tb(5, 1)) return;
  const pulse = heartPulse(t);
  const appear = 0.35 + 0.65 * sm(ramp(t, 0, 0.6));
  // 手背后的光
  const rg = ctx.createRadialGradient(HAND_X, HAND_Y - 80, 0, HAND_X, HAND_Y - 80, 560);
  rg.addColorStop(0, `rgba(255,170,100,${(0.13 + 0.05 * pulse) * a * appear})`); rg.addColorStop(1, "rgba(255,170,100,0)");
  ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
  const conv = (c: { r3: number }) => eio(ramp(t, T_CONV0 + c.r3 * 0.6, T_CONV1));
  const tx = 960, ty = 520;
  ctx.save();
  for (const c of HAND_CELLS) {
    const [ta, tr, sink, flash, dark] = turnover(t, c, 7, 16);
    let x = HAND_X + c.x, y = HAND_Y + c.y + sink;
    const k = conv(c);
    if (k > 0) { x = lerp(x, tx, k); y = lerp(y, ty, k); }
    const wrist = 1 - sm(ramp(c.y, 170, 300));
    const edge = 0.75 + 0.25 * (1 - c.e);
    const b = (0.75 + 0.25 * pulse) * edge;
    const col = { r: lerp(255, 140, dark), g: lerp(186, 70, dark), b: lerp(120, 60, dark) };
    drawCell(ctx, x, y, c.r * tr * (1 - 0.6 * k), ta * wrist * a * appear * b * (1 - 0.3 * k), col, flash);
  }
  ctx.restore();
  // 汇成一点光
  const pt = sm(ramp(t, T_CONV0 + 0.8, T_CONV1)) * (1 - sm(ramp(t, tb(5, 0), tb(5, 0.6))));
  if (pt > 0) {
    const g = ctx.createRadialGradient(tx, ty, 0, tx, ty, 60);
    g.addColorStop(0, `rgba(255,255,255,${pt})`); g.addColorStop(0.3, `rgba(255,232,196,${0.8 * pt})`); g.addColorStop(1, "rgba(255,196,120,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(tx, ty, 60, 0, Math.PI * 2); ctx.fill();
  }
};
const RATE = 3.8e6; // 每秒约 380 万个细胞更替（每天约 3300 亿 ÷ 86400）
const fmt = (n: number) => Math.floor(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
const drawHookCounter = (ctx: C2, t: number) => {
  const a = win(t, 0.25, S.h4 + 1.2, 0.4, 0.8);
  if (a <= 0) return;
  const n = RATE * Math.max(0, t);
  text(ctx, fmt(n), 960, 96, `500 64px ${MONO}`, `rgb(${GOLD})`, a, "center", 2);
  text(ctx, "开始播放以来，你身上死去的细胞（估算）", 960, 146, `24px ${SANS}`, `rgb(${DIM})`, a * sm(ramp(t, 0.6, 1.2)), "center", 2);
};

// ================= 标题卡 =================
const drawTitleCard = (ctx: C2, t: number) => {
  const t5 = tb(5);
  const alpha = win(t, t5 - 0.6, tb(7, 0.6), 0.3, 0.9);
  if (alpha <= 0) return;
  const rev = ramp(t, t5, t5 + 1.1);
  const L = 725, R = 1195, TY = 420;
  let px: number, py: number, pa = 1;
  if (t < t5) { const k = sm(ramp(t, t5 - 0.6, t5)); px = lerp(960, L, k); py = lerp(520, TY, k); }
  else if (rev < 1) { px = lerp(L, R, sm(rev)); py = TY; }
  else { const k = ramp(t, t5 + 1.1, t5 + 1.8); px = R + 400 * k * k; py = TY - 120 * k * k; pa = 1 - k; }
  if (pa > 0) {
    const g = ctx.createRadialGradient(px, py, 0, px, py, 46);
    g.addColorStop(0, `rgba(255,255,255,${alpha * pa})`); g.addColorStop(0.3, `rgba(255,232,196,${0.85 * alpha * pa})`); g.addColorStop(1, "rgba(255,196,120,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, 46, 0, Math.PI * 2); ctx.fill();
  }
  text(ctx, "概念 · 01      CONCEPT  No.01", 960, 285, `500 22px ${SANS}`, `rgb(${GOLD})`, alpha * sm(ramp(t, t5 + 0.3, t5 + 1.0)) * 0.85, "center", 6);
  if (rev > 0) drawTitle(ctx, { x: 960, y: TY, reveal: sm(rev) * 1.02, sweep: rev < 1 ? sm(rev) : null, alpha, text: "死亡", size: 210, spacing: 60 });
  drawSubtitle(ctx, "七个视角，看同一件事", 960, 565, 44, alpha * sm(ramp(t, t5 + 1.2, t5 + 1.9)), "220, 205, 180", 10);
  text(ctx, "Death, seen seven ways", 960, 625, `italic 32px ${GARA}`, `rgb(${DIM})`, alpha * sm(ramp(t, t5 + 1.6, t5 + 2.3)), "center", 1);
};

// ================= 视角一 · 医学 =================
const T_FLAT = S.v1a + 2.6;          // 心电图拉平
const T_VENT = S.v1b + 0.4;          // 呼吸机接上
const T_LINE_UP = S.v1d + 0.5;       // 死亡线从心挪到脑
const bustX = (t: number) => lerp(960, 700, eio(ramp(t, S.v1c - 0.2, S.v1c + 1.2)));
const BUST_Y = 600;
const MED_A = (t: number) => win(t, S.v1a - 0.6, S.v2a + 1.2, 0.8, 1.0);
const heartOn = (t: number) => (t < T_FLAT ? 1 : 0) + (t >= T_VENT ? sm(ramp(t, T_VENT, T_VENT + 0.8)) : 0);
const brainOn = (t: number) => (t < T_FLAT ? 1 : 0);
const ecgWave = (dt: number) => {
  const gs = (m: number, s: number, a: number) => a * Math.exp(-((dt - m) * (dt - m)) / (2 * s * s));
  return gs(-0.16, 0.035, 0.12) - gs(-0.03, 0.012, 0.15) + gs(0, 0.012, 1) - gs(0.03, 0.012, 0.25) + gs(0.22, 0.05, 0.22);
};
const ecgAt = (tau: number) => {
  // 只在心还在跳的时候有心搏；拉平以后是一条线
  if (tau > T_FLAT && tau < T_VENT) return 0;
  let v = 0;
  for (const bt of BEATS) { if (bt > tau + 0.4) break; if (bt < tau - 0.6) continue; if (bt > T_FLAT && bt < T_VENT) continue; v += ecgWave(tau - bt); }
  return v;
};
const lungPath = (side: number) => {
  const p = new Path2D();
  p.moveTo(side * 22, -60);
  p.bezierCurveTo(side * 70, -95, side * 128, -40, side * 132, 60);
  p.bezierCurveTo(side * 135, 140, side * 110, 175, side * 70, 168);
  p.bezierCurveTo(side * 40, 160, side * 28, 120, side * 26, 60);
  p.closePath();
  return p;
};
const heartShape = () => {
  const p = new Path2D();
  p.moveTo(0, -40);
  p.bezierCurveTo(30, -62, 66, -40, 58, 2);
  p.bezierCurveTo(52, 34, 22, 58, -8, 72);
  p.bezierCurveTo(-36, 50, -58, 22, -52, -10);
  p.bezierCurveTo(-46, -46, -16, -56, 0, -40);
  p.closePath();
  return p;
};
let BUST: Path2D | null = null, BUST_OUT: Path2D | null = null, LUNG_L: Path2D | null = null, LUNG_R: Path2D | null = null, HEART: Path2D | null = null;
const drawBust = (ctx: C2, x: number, y: number, s: number, a: number, opt: { heart: number; brain: number; breath: number; pulse: number; lungs: number }) => {
  if (a <= 0) return;
  if (!BUST) { BUST = bustPath(); BUST_OUT = bustOutline(); LUNG_L = lungPath(-1); LUNG_R = lungPath(1); HEART = heartShape(); }
  ctx.save();
  ctx.translate(x, y); ctx.scale(s, s);
  // 身体
  const g = ctx.createLinearGradient(0, -400, 0, 330);
  g.addColorStop(0, `rgba(44,54,86,${0.55 * a})`); g.addColorStop(0.7, `rgba(24,30,52,${0.4 * a})`); g.addColorStop(1, "rgba(24,30,52,0)");
  ctx.fillStyle = g; ctx.fill(BUST!);
  const og = ctx.createLinearGradient(0, -400, 0, 330);
  og.addColorStop(0, `rgba(${GOLD},${0.65 * a})`); og.addColorStop(0.75, `rgba(${GOLD},${0.4 * a})`); og.addColorStop(1, `rgba(${GOLD},0)`);
  ctx.strokeStyle = og; ctx.lineWidth = 2.2 / s; ctx.stroke(BUST_OUT!);
  // 肺：跟着呼吸鼓起来
  if (opt.lungs > 0) {
    const k = 1 + 0.06 * opt.breath;
    for (const lp of [LUNG_L!, LUNG_R!]) {
      ctx.save(); ctx.translate(0, 0); ctx.scale(k, k);
      ctx.fillStyle = `rgba(120,180,235,${0.13 * a * opt.lungs})`; ctx.fill(lp);
      ctx.strokeStyle = `rgba(140,200,245,${0.35 * a * opt.lungs})`; ctx.lineWidth = 1.5 / s; ctx.stroke(lp);
      ctx.restore();
    }
    ctx.strokeStyle = `rgba(140,200,245,${0.35 * a * opt.lungs})`; ctx.lineWidth = 2 / s;
    ctx.beginPath(); ctx.moveTo(0, -175); ctx.lineTo(0, -70); ctx.moveTo(0, -70); ctx.quadraticCurveTo(-10, -55, -38, -40); ctx.moveTo(0, -70); ctx.quadraticCurveTo(10, -55, 38, -40); ctx.stroke();
  }
  // 心
  {
    const hb = opt.heart * (0.55 + 0.45 * opt.pulse);
    ctx.save(); ctx.translate(34, 22); ctx.rotate(-0.35); const hk = 0.62 * (1 + 0.07 * opt.pulse * opt.heart); ctx.scale(hk, hk);
    const hg = ctx.createRadialGradient(0, 0, 0, 0, 0, 80);
    hg.addColorStop(0, `rgba(255,${120 + 80 * hb},${100 + 40 * hb},${(0.25 + 0.7 * hb) * a})`); hg.addColorStop(1, `rgba(160,60,60,${(0.15 + 0.4 * hb) * a})`);
    ctx.fillStyle = hg; ctx.fill(HEART!);
    ctx.strokeStyle = `rgba(255,170,140,${(0.25 + 0.5 * hb) * a})`; ctx.lineWidth = 2.2 / s / hk; ctx.stroke(HEART!);
    ctx.beginPath(); ctx.moveTo(-6, -44); ctx.bezierCurveTo(-8, -90, 40, -100, 52, -70); ctx.stroke();
    ctx.restore();
  }
  // 脑（正面：两个半球）
  {
    const bb = opt.brain;
    ctx.save(); ctx.translate(HEAD.x, HEAD.y - 22);
    const clip = new Path2D(); clip.ellipse(0, 0, 64, 56, 0, 0, Math.PI * 2);
    const bg = ctx.createRadialGradient(0, -10, 0, 0, 0, 70);
    bg.addColorStop(0, `rgba(${CYAN},${(0.12 + 0.55 * bb) * a})`); bg.addColorStop(1, `rgba(90,110,140,${(0.18 + 0.2 * bb) * a})`);
    ctx.fillStyle = bg; ctx.fill(clip);
    ctx.save(); ctx.clip(clip);
    ctx.strokeStyle = `rgba(${bb > 0.5 ? CYAN : "150,160,180"},${(0.3 + 0.4 * bb) * a})`; ctx.lineWidth = 1.4 / s;
    for (let k = 0; k < 18; k++) {
      const yy = -50 + k * 6.2;
      ctx.beginPath();
      for (let xx = -64; xx <= 64; xx += 4) {
        const w = Math.sin(xx * 0.18 + k * 1.7) * 2.6 + Math.sin(xx * 0.41 + k) * 1.4;
        if (xx === -64) ctx.moveTo(xx, yy + w); else ctx.lineTo(xx, yy + w);
      }
      ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = `rgba(20,24,40,${0.8 * a})`; ctx.lineWidth = 3 / s; ctx.beginPath(); ctx.moveTo(0, -56); ctx.lineTo(0, 56); ctx.stroke();
    ctx.strokeStyle = `rgba(${CYAN},${(0.25 + 0.5 * bb) * a})`; ctx.lineWidth = 1.6 / s; ctx.stroke(clip);
    ctx.restore();
  }
  ctx.restore();
};
const drawVentilator = (ctx: C2, t: number, bx: number, a: number) => {
  if (a <= 0) return;
  const x = bx - 400, y = 560;
  const br = Math.sin(((t - T_VENT) / (2 * 2.334)) * Math.PI * 2);
  const h = 130 + 34 * br;
  ctx.save(); ctx.globalAlpha = a;
  // 玻璃筒
  ctx.strokeStyle = "rgba(170,200,230,0.45)"; ctx.lineWidth = 2;
  ctx.beginPath(); (ctx as any).roundRect(x - 52, y - 120, 104, 250, 14); ctx.stroke();
  ctx.fillStyle = "rgba(120,160,200,0.06)"; ctx.fill();
  // 风箱（手风琴褶）
  const top = y + 120 - h;
  ctx.strokeStyle = "rgba(190,215,240,0.75)"; ctx.lineWidth = 2;
  const folds = 7;
  ctx.beginPath();
  for (let k = 0; k <= folds; k++) {
    const yy = top + (h * k) / folds, ww = k % 2 === 0 ? 40 : 30;
    if (k === 0) ctx.moveTo(x - ww, yy); else ctx.lineTo(x - ww, yy);
  }
  for (let k = folds; k >= 0; k--) { const yy = top + (h * k) / folds, ww = k % 2 === 0 ? 40 : 30; ctx.lineTo(x + ww, yy); }
  ctx.closePath(); ctx.fillStyle = "rgba(150,190,230,0.12)"; ctx.fill(); ctx.stroke();
  ctx.fillStyle = "rgba(200,220,240,0.8)"; ctx.fillRect(x - 46, top - 6, 92, 8);
  // 管子接到嘴
  ctx.strokeStyle = "rgba(170,200,230,0.5)"; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(x, y - 120); ctx.bezierCurveTo(x, y - 260, bx - 160, y - 300, bx - 18, BUST_Y + (HEAD.y + 70) * 0.82); ctx.stroke();
  ctx.restore();
  text(ctx, "呼吸机", x, y + 170, `26px ${SANS}`, "#c6cfdd", a);
};
const drawMedical = (ctx: C2, t: number) => {
  const a = MED_A(t);
  if (a <= 0) return;
  // 往脑里推镜头（视角二开头）
  const zoom = eio(ramp(t, S.v2a - 0.1, S.v2a + 1.4));
  const bx = bustX(t), s = 0.82;
  const hx = bx + HEAD.x * s, hy = BUST_Y + (HEAD.y - 22) * s;
  ctx.save();
  if (zoom > 0) { ctx.translate(hx, hy); ctx.scale(1 + 2.4 * zoom, 1 + 2.4 * zoom); ctx.translate(-hx, -hy); }
  const breathT = t < T_FLAT ? Math.sin(t * 1.3) : t > T_VENT ? Math.sin(((t - T_VENT) / (2 * 2.334)) * Math.PI * 2) : 0;
  drawBust(ctx, bx, BUST_Y, s, a * (1 - 0.9 * zoom), { heart: heartOn(t), brain: brainOn(t), breath: breathT, pulse: heartPulse(t), lungs: 1 });
  drawVentilator(ctx, t, bx, a * sm(ramp(t, T_VENT - 0.4, T_VENT + 0.5)) * (1 - zoom));
  ctx.restore();
  // 心电图（监护仪的扫描线）
  const ea = a * (1 - zoom);
  if (ea > 0) {
    const y0 = 822, x0 = 140, x1 = 1780, span = 4.0;
    const head = x0 + (((t * 380) % (x1 - x0)) + (x1 - x0)) % (x1 - x0);
    ctx.save(); ctx.lineWidth = 2.6;
    ctx.beginPath();
    let first = true;
    for (let x = x0; x <= x1; x += 2) {
      // 写头之前是新的，写头之后是上一圈留下的
      const back = x <= head ? (head - x) / 380 : (head - x + (x1 - x0)) / 380;
      const tau = t - back;
      const y = y0 - 70 * ecgAt(tau);
      const fade = clamp(1 - back / span);
      if (fade <= 0.02) { first = true; continue; }
      if (first) { ctx.moveTo(x, y); first = false; } else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = `rgba(${CYAN},${0.85 * ea})`; ctx.stroke();
    const hg = ctx.createRadialGradient(head, y0 - 70 * ecgAt(t), 0, head, y0 - 70 * ecgAt(t), 22);
    hg.addColorStop(0, `rgba(230,255,255,${ea})`); hg.addColorStop(1, `rgba(${CYAN},0)`);
    ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(head, y0 - 70 * ecgAt(t), 22, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
};
// 死亡线（纸面层：不发光）
const drawDeathLine = (ctx: C2, t: number) => {
  const a = win(t, T_FLAT - 0.2, S.v2a + 0.4, 0.5, 0.5);
  if (a <= 0) return;
  const bx = bustX(t), s = 0.82;
  const yHeart = BUST_Y + 22 * s, yBrain = BUST_Y + (HEAD.y - 22) * s;
  const k = eio(ramp(t, T_LINE_UP, T_LINE_UP + 1.3));
  const y = lerp(yHeart, yBrain, k);
  const x0 = bx - 330, x1 = bx + 330;
  // 第五句：一支笔把线重新画一遍
  const redraw = ramp(t, S.v1e + 0.3, S.v1e + 1.9);
  ctx.save();
  ctx.strokeStyle = `rgba(230,90,80,${0.9 * a * (redraw > 0 ? 0.35 : 1)})`; ctx.lineWidth = 3; ctx.setLineDash([16, 10]);
  ctx.lineDashOffset = -t * 30;
  const grow = eo3(ramp(t, T_FLAT - 0.2, T_FLAT + 0.6));
  ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(lerp(x0, x1, grow), y); ctx.stroke();
  ctx.setLineDash([]);
  if (redraw > 0) {
    const px = lerp(x0, x1, eio(redraw));
    ctx.strokeStyle = `rgba(240,110,95,${a})`; ctx.lineWidth = 4.5; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(x0, y);
    for (let x = x0; x <= px; x += 6) ctx.lineTo(x, y + Math.sin(x * 0.05) * 1.4);
    ctx.stroke();
    // 笔尖
    if (redraw < 1) {
      ctx.save(); ctx.translate(px, y); ctx.rotate(-0.75);
      ctx.fillStyle = `rgba(${GOLD},${a})`;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(10, -24); ctx.lineTo(10, -96); ctx.lineTo(-10, -96); ctx.lineTo(-10, -24); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "rgba(40,30,20,0.9)"; ctx.fillRect(-1, -22, 2, 14);
      ctx.restore();
    }
  }
  ctx.restore();
  const lab = k < 0.5 ? "死亡线：心跳停止" : "死亡线：脑不可逆昏迷（1968 年以后）";
  const la = a * (k < 0.5 ? 1 - sm(ramp(k, 0.2, 0.5)) : sm(ramp(k, 0.5, 0.8)));
  text(ctx, lab, x0, y - 30, `26px ${SANS}`, "rgb(240,130,115)", la, "left");
};
const drawMedPaper = (ctx: C2, t: number) => {
  const a = MED_A(t) * (1 - sm(ramp(t, S.v2a - 0.2, S.v2a + 0.6)));
  // 呼吸机那句：脑的标注
  const bx = bustX(t), s = 0.82;
  tag(ctx, bx + 52 * s, BUST_Y + (HEAD.y - 40) * s, 150, -60, "脑：醒不过来", win(t, T_VENT + 0.9, S.v1d + 0.4, 0.6, 0.4) * a, "200,210,225");
  tag(ctx, bx + 60 * s, BUST_Y + 30 * s, 190, 40, "心：还在跳", win(t, T_VENT + 1.4, S.v1d + 0.4, 0.6, 0.4) * a, "255,170,150");
  // 1968 年的报告（版式示意）
  const pa = a * sm(ramp(t, S.v1c + 0.1, S.v1c + 0.8));
  const slide = 1 - eo3(ramp(t, S.v1c + 0.1, S.v1c + 1.0));
  paper(ctx, 1440 + 300 * slide, 430, 470, 330, 0.03 - 0.04 * slide, pa, (c) => {
    text(c, "AUGUST 5, 1968  ·  JAMA", 0, -128, `500 17px ${GARA}`, "#6d5638", 1, "center", 3);
    c.fillStyle = "rgba(110,85,55,0.5)"; c.fillRect(-190, -108, 380, 1.2);
    text(c, "A Definition of", 0, -64, `italic 38px ${GARA}`, "#2c2116", 1);
    text(c, "Irreversible Coma", 0, -20, `italic 38px ${GARA}`, "#2c2116", 1);
    text(c, "Report of the Ad Hoc Committee", 0, 34, `19px ${GARA}`, "#4a3a28", 1);
    text(c, "of the Harvard Medical School", 0, 60, `19px ${GARA}`, "#4a3a28", 1);
    text(c, "Vol. 205, No. 6  ·  pp. 337–340", -40, 122, `16px ${GARA}`, "#6d5638", 1);
    seal(c, 160, 104, 78, "脑死亡", ramp(t, S.v1c + 1.2, S.v1c + 1.6));
  });
  text(ctx, "哈佛医学院特设委员会的报告（版式为示意）", 1440, 640, `22px ${SANS}`, `rgb(${DIM})`, pa * 0.9);
};

// ================= 视角二 · 脑科学 =================
const T_AR = S.v2b + 1.1;   // 心跳停止
const T_G = S.v2c + 0.5;    // 伽马波涌起
const burst = (tau: number) => (tau < T_G ? sm(ramp(tau, T_G - 0.25, T_G)) : Math.exp(-(tau - T_G) / 1.8));
const BRAIN_A = (t: number) => win(t, S.v2a + 0.3, S.v3a + 0.6, 1.0, 0.9);
let BRAIN_P: Path2D | null = null;
const drawBrain = (ctx: C2, cx: number, cy: number, s: number, a: number, live: number, flare: number, post: number) => {
  if (a <= 0) return;
  if (!BRAIN_P) BRAIN_P = brainPath(1);
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
  const lw = 1 / s;
  // 小脑和脑干
  ctx.save(); ctx.translate(CEREBELLUM.x, CEREBELLUM.y); ctx.rotate(CEREBELLUM.rot);
  ctx.fillStyle = `rgba(60,72,100,${0.45 * a})`; ctx.beginPath(); ctx.ellipse(0, 0, CEREBELLUM.rx, CEREBELLUM.ry, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = `rgba(150,170,200,${0.4 * a})`; ctx.lineWidth = 1.5 * lw; ctx.stroke();
  for (let k = -3; k <= 3; k++) { ctx.beginPath(); ctx.ellipse(0, k * 0.04, CEREBELLUM.rx * 0.9, 0.012, 0, 0, Math.PI); ctx.stroke(); }
  ctx.restore();
  ctx.fillStyle = `rgba(50,60,88,${0.5 * a})`;
  ctx.beginPath(); ctx.moveTo(0.27, 0.36); ctx.lineTo(0.43, 0.36); ctx.lineTo(0.37, 0.98); ctx.lineTo(0.25, 0.98); ctx.closePath(); ctx.fill();
  // 大脑
  const g = ctx.createRadialGradient(-0.1, -0.3, 0, 0, 0, 1.1);
  g.addColorStop(0, `rgba(70,84,118,${0.75 * a})`); g.addColorStop(1, `rgba(34,40,64,${0.75 * a})`);
  ctx.fillStyle = g; ctx.fill(BRAIN_P);
  ctx.save(); ctx.clip(BRAIN_P);
  // 光：活着时是均匀的青光；涌起时整个亮成白青；后部热区单独亮
  if (live > 0) {
    const lg = ctx.createRadialGradient(-0.1, -0.2, 0, -0.1, -0.2, 1.2);
    lg.addColorStop(0, `rgba(${CYAN},${0.35 * live * a})`); lg.addColorStop(1, `rgba(${CYAN},${0.08 * live * a})`);
    ctx.fillStyle = lg; ctx.fillRect(-1.2, -1, 2.4, 2);
  }
  if (flare > 0) {
    const fg = ctx.createRadialGradient(0.1, -0.2, 0, 0.1, -0.2, 1.3);
    fg.addColorStop(0, `rgba(240,255,255,${0.85 * flare * a})`); fg.addColorStop(0.6, `rgba(${CYAN},${0.45 * flare * a})`); fg.addColorStop(1, `rgba(${CYAN},${0.15 * flare * a})`);
    ctx.fillStyle = fg; ctx.fillRect(-1.2, -1, 2.4, 2);
  }
  if (post > 0) {
    const pg = ctx.createRadialGradient(0.62, -0.22, 0, 0.62, -0.22, 0.7);
    pg.addColorStop(0, `rgba(235,250,255,${0.85 * post * a})`); pg.addColorStop(0.5, `rgba(${CYAN},${0.4 * post * a})`); pg.addColorStop(1, `rgba(${CYAN},0)`);
    ctx.fillStyle = pg; ctx.fillRect(-1.2, -1, 2.4, 2);
  }
  ctx.strokeStyle = `rgba(${lerp(150, 220, live + flare) | 0},${lerp(165, 245, live + flare) | 0},${lerp(195, 255, live + flare) | 0},${(0.3 + 0.35 * Math.min(1, live + flare)) * a})`;
  ctx.lineWidth = 1.6 * lw; ctx.lineCap = "round"; ctx.lineJoin = "round";
  for (const l of GYRI) {
    ctx.beginPath();
    l.forEach(([x, y], i) => { if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
    ctx.stroke();
  }
  ctx.restore();
  // 外侧沟、中央沟
  ctx.strokeStyle = `rgba(20,24,40,${0.75 * a})`; ctx.lineWidth = 4 * lw;
  ctx.beginPath(); ctx.moveTo(-0.45, 0.2); ctx.quadraticCurveTo(0.0, 0.05, 0.42, -0.1); ctx.stroke();
  ctx.lineWidth = 3 * lw; ctx.beginPath(); ctx.moveTo(0.08, -0.79); ctx.quadraticCurveTo(-0.1, -0.4, 0.0, 0.05); ctx.stroke();
  ctx.strokeStyle = `rgba(${CYAN},${(0.35 + 0.4 * Math.min(1, live + flare + post)) * a})`; ctx.lineWidth = 2.2 * lw; ctx.stroke(BRAIN_P);
  ctx.restore();
};
const eegSig = (c: number, tau: number) => {
  const pre = tau < T_AR ? 1 : Math.exp(-(tau - T_AR) / 0.7);
  const bst = burst(tau) * (tau > T_G - 0.3 ? 1 : 0);
  const base = (14 * pre + 2) * (0.6 * Math.sin(2 * Math.PI * (7.5 + c * 0.9) * tau + c * 1.7) + 0.4 * Math.sin(2 * Math.PI * (12.3 + c * 1.3) * tau + c * 0.6));
  const g = 46 * bst * (0.75 * Math.sin(2 * Math.PI * 26 * tau) + 0.25 * Math.sin(2 * Math.PI * 39 * tau + 0.4));
  return base * (1 - bst) + g + 1.2 * nz(tau * 40 + c * 9, 5 + c);
};
const drawNeuro = (ctx: C2, t: number) => {
  const a = BRAIN_A(t);
  if (a <= 0) return;
  // 大脑的位置：先在左中，第七句缩到左边，和经文并排
  const sideBy = eio(ramp(t, S.v2g - 0.2, S.v2g + 1.2));
  const cx = lerp(720, 560, sideBy), cy = lerp(450, 440, sideBy), s = lerp(330, 190, sideBy);
  const live = t < T_AR ? 1 : Math.exp(-(t - T_AR) / 0.9);
  const flare = burst(t) * (t > T_G - 0.4 ? 1 : 0) * (0.85 + 0.15 * Math.sin(t * 40));
  const post = (sm(ramp(t, S.v2d + 0.6, S.v2d + 1.3)) * (0.75 + 0.25 * Math.sin((t - S.v2d) * 2.4))) * (1 - 0.4 * sideBy);
  const clear = win(t, S.v2f + 0.2, S.q1 + 1.4, 1.4, 1.0);
  drawBrain(ctx, cx, cy, s, a * (1 - 0.5 * win(t, S.q1, S.v2g + 0.2, 0.6, 0.6)), live, flare, Math.max(post, clear));
  // 明光：从大脑后部漫开
  if (clear > 0) {
    const px = cx + 0.62 * s, py = cy - 0.22 * s;
    const r = 200 + 900 * eo3(ramp(t, S.v2f + 0.2, S.q1 + 0.6));
    const gg = ctx.createRadialGradient(px, py, 0, px, py, r);
    gg.addColorStop(0, `rgba(255,252,240,${0.42 * clear})`); gg.addColorStop(0.35, `rgba(240,235,220,${0.15 * clear})`); gg.addColorStop(1, "rgba(240,235,220,0)");
    ctx.fillStyle = gg; ctx.fillRect(0, 0, W, H);
  }
  // 脑电面板（示意）
  const pa = a * win(t, S.v2a + 0.8, S.v2d + 0.5, 0.8, 0.6);
  if (pa > 0) {
    const x0 = 1180, x1 = 1800;
    ctx.save(); ctx.globalAlpha = pa;
    for (let c = 0; c < 5; c++) {
      const y0 = 330 + c * 78;
      ctx.strokeStyle = "rgba(120,140,170,0.18)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y0); ctx.stroke();
      ctx.strokeStyle = `rgba(${CYAN},${0.85})`; ctx.lineWidth = 1.8; ctx.beginPath();
      for (let x = x0; x <= x1; x += 1.5) {
        const tau = t - 3 + ((x - x0) / (x1 - x0)) * 3;
        const y = y0 + eegSig(c, tau) * 0.9;
        if (x === x0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    // 心跳停止的标记跟着波形一起往左走
    const mx = x1 - ((t - T_AR) / 3) * (x1 - x0);
    if (t > T_AR && mx > x0) {
      ctx.strokeStyle = "rgba(240,120,105,0.8)"; ctx.lineWidth = 2; ctx.setLineDash([8, 6]);
      ctx.beginPath(); ctx.moveTo(mx, 290); ctx.lineTo(mx, 680); ctx.stroke(); ctx.setLineDash([]);
    }
    ctx.restore();
  }
  // 四位病人（2023）
  const ra = a * win(t, S.v2d + 0.2, S.v2f + 0.6, 0.7, 0.8);
  if (ra > 0) {
    for (let k = 0; k < 4; k++) {
      const x = 1290 + k * 150, y = 470;
      const lit = (k === 0 || k === 2) ? sm(ramp(t, S.v2d + 0.8 + k * 0.25, S.v2d + 1.4 + k * 0.25)) * (0.75 + 0.25 * Math.sin((t - S.v2d) * 2.4 + k)) : 0;
      drawBrain(ctx, x, y, 58, ra, 0, 0, lit);
    }
  }
};
const drawNeuroPaper = (ctx: C2, t: number) => {
  const a = BRAIN_A(t);
  if (a <= 0) return;
  const pa = a * win(t, S.v2a + 0.8, S.v2d + 0.5, 0.8, 0.6);
  text(ctx, "大鼠的脑电（示意）", 1180, 268, `24px ${SANS}`, `rgb(${DIM})`, pa, "left", 2);
  if (t > T_AR - 0.2) {
    const secs = Math.round(30 * clamp((t - T_AR) / (T_G - T_AR)));
    const ta = pa * sm(ramp(t, T_AR - 0.2, T_AR + 0.3));
    text(ctx, `心跳停止后 ${secs.toString().padStart(2, "0")} 秒`, 1800, 268, `500 30px ${MONO}`, t > T_G ? `rgb(${GOLD})` : "rgb(240,130,115)", ta, "right");
    text(ctx, "时间已压缩", 1800, 712, `20px ${SANS}`, `rgb(${DIM})`, ta * 0.8, "right");
  }
  note(ctx, 1180, 730, ["γ 波同步涌起", "强过清醒的时候"], pa * sm(ramp(t, T_G + 0.3, T_G + 1.0)));
  const ra = a * win(t, S.v2d + 0.2, S.v2f + 0.6, 0.7, 0.8);
  text(ctx, "四位临终病人 · 撤掉呼吸机以后", 1515, 360, `26px ${SANS}`, "#d6dae6", ra);
  for (let k = 0; k < 4; k++) text(ctx, `${k + 1}`, 1290 + k * 150, 560, `22px ${MONO}`, `rgb(${DIM})`, ra);
  note(ctx, 1222, 640, ["两位：大脑后部涌起", "研究者认为和意识体验有关的区域"], ra * sm(ramp(t, S.v2d + 1.4, S.v2d + 2.0)));
  // 经文（伊文思-温慈英译，1927；中文自译）
  const qa = win(t, S.q1 - 0.1, S.v3a + 0.3, 0.6, 0.7);
  if (qa > 0) {
    const side = eio(ramp(t, S.v2g - 0.2, S.v2g + 1.2));
    const cx = lerp(960, 1390, side), cy = lerp(430, 440, side), k = lerp(1, 0.5, side);
    const lift = 40 * (1 - eo3(ramp(t, S.q1 - 0.1, S.q1 + 0.8)));
    ctx.save(); ctx.translate(cx, cy + lift); ctx.scale(k, k);
    paper(ctx, 0, 0, 1180, 250, -0.005, qa, (c) => {
      c.strokeStyle = "rgba(140,100,50,0.7)"; c.lineWidth = 2; c.strokeRect(-570, -105, 1140, 210);
      c.lineWidth = 1; c.strokeRect(-556, -93, 1112, 186);
      for (const ox of [-380, 380]) { c.beginPath(); c.arc(ox, 0, 14, 0, Math.PI * 2); c.stroke(); }
      const [l1, l2] = SUBS.find((x) => x.id === "q1")!.zh.split("|");
      text(c, l1, 0, -36, `700 52px ${SERIF}`, "#3a2717", sm(ramp(t, S.q1 + 0.2, S.q1 + 0.9)), "center", 6);
      text(c, l2, 0, 44, `700 52px ${SERIF}`, "#3a2717", sm(ramp(t, S.q1 + 1.3, S.q1 + 2.0)), "center", 6);
    }, "240,231,212");
    ctx.restore();
    const qa2 = qa * (1 - side);
    text(ctx, "Thy breathing is about to cease … At this moment, know thou thyself.", 960, 600, `italic 30px ${GARA}`, "rgb(210,200,180)", qa2 * sm(ramp(t, S.q1 + 1.9, S.q1 + 2.6)));
    text(ctx, "《中阴闻教得度》（又名《西藏度亡经》）· 伊文思-温慈英译 1927 · 中文为自译", 960, 646, `22px ${SANS}`, `rgb(${DIM})`, qa2 * sm(ramp(t, S.q1 + 2.2, S.q1 + 2.9)));
    // 两件事之间：一个问号
    const qm = win(t, S.v2g + 0.9, S.v3a + 0.3, 0.6, 0.6);
    if (qm > 0) {
      ctx.save(); ctx.globalAlpha = qm;
      ctx.strokeStyle = `rgba(${GOLD},0.7)`; ctx.lineWidth = 2; ctx.setLineDash([3, 10]); ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(760, 420); ctx.quadraticCurveTo(960, 300, 1110, 420); ctx.stroke(); ctx.setLineDash([]);
      ctx.restore();
      text(ctx, "?", 950, 320, `500 76px ${GARA}`, `rgb(${GOLD})`, qm * (0.75 + 0.25 * Math.sin(t * 3)));
    }
  }
};

// ================= 视角三 · 分子生物学 =================
const NG = 1063, GC = 47;
const GENE = Array.from({ length: NG }, (_, i) => {
  const r = rand(i, 901);
  const h = r < 0.5 ? 0.5 * (r / 0.5) : r < 0.8 ? 0.5 + 11.5 * ((r - 0.5) / 0.3) : 12 + 36 * Math.pow((r - 0.8) / 0.2, 0.8);
  return { col: i % GC, row: Math.floor(i / GC), h, r2: rand(i, 903) };
});
const LATEST = GENE.reduce((m, g, i) => (g.h > GENE[m].h ? i : m), 0);
const gx = (g: { col: number }) => 960 - ((GC - 1) * 17) / 2 + g.col * 17;
const gy = (g: { row: number }) => 300 + g.row * 17;
const hoursAt = (t: number) => 48 * Math.pow(eio(ramp(t, S.v3b - 0.2, E.v3c - 0.6)), 2.2);
const ROAD_Y = 560;
const drawGenes = (ctx: C2, t: number) => {
  const a = win(t, S.v3a - 0.3, S.v3d + 2.2, 0.8, 0.6);
  if (a <= 0) return;
  const H0 = hoursAt(t);
  const fly = (g: { col: number; r2: number }) => eio(ramp(t, S.v3d + 0.1 + g.col * 0.012, S.v3d + 1.2 + g.col * 0.012));
  for (let i = 0; i < NG; i++) {
    const g = GENE[i];
    const appear = sm(ramp(t, S.v3a + 0.2 + (g.col + g.row) * 0.02, S.v3a + 0.8 + (g.col + g.row) * 0.02));
    const on = H0 >= g.h ? 1 : 0;
    const k = fly(g);
    const x = lerp(gx(g), 160 + (i / (NG - 1)) * 1600, k), y = lerp(gy(g), ROAD_Y, k);
    const r = on ? 3.6 : 2.6;
    ctx.globalAlpha = a * appear * (on ? 0.95 : 0.35) * (1 - 0.7 * sm(ramp(t, S.v3d + 1.0, S.v3d + 1.8)));
    ctx.fillStyle = on ? "rgb(110,235,200)" : "rgb(120,130,150)";
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
};
const drawGenesPaper = (ctx: C2, t: number) => {
  const a = win(t, S.v3a - 0.3, S.v3d + 0.3, 0.8, 0.5);
  if (a <= 0) return;
  const H0 = hoursAt(t);
  const hh = Math.floor(H0), mm = Math.floor((H0 - hh) * 60);
  const ca = a * sm(ramp(t, S.v3a + 0.6, S.v3a + 1.2));
  text(ctx, "死后", 790, 212, `28px ${SANS}`, `rgb(${DIM})`, ca, "right");
  text(ctx, `${hh.toString().padStart(2, "0")} 小时 ${mm.toString().padStart(2, "0")} 分`, 812, 212, `500 56px ${MONO}`, `rgb(${GOLD})`, ca, "left");
  const n = GENE.filter((g) => H0 >= g.h).length;
  const na = ca * sm(ramp(t, S.v3b - 0.2, S.v3b + 0.4));
  text(ctx, "升高的基因", 1390, 318, `24px ${SANS}`, `rgb(${DIM})`, na, "left");
  text(ctx, `${n}`, 1390, 368, `500 48px ${MONO}`, "rgb(110,235,200)", na, "left");
  text(ctx, "/ 1063", 1390, 414, `24px ${MONO}`, `rgb(${DIM})`, na, "left");
  note(ctx, 560, 720, ["小鼠、斑马鱼死后，转录本反而升高", "每个点是一个基因（示意）"], ca);
  const L = GENE[LATEST];
  tag(ctx, gx(L), gy(L), 70, 60, "死后约 48 小时才升起", ca * sm(ramp(t, E.v3c - 1.2, E.v3c - 0.4)) * (1 - sm(ramp(t, S.v3d, S.v3d + 0.4))), "110,235,200", 24);
};

// ================= 一段路：从心电图长出来的时间线 =================
const roadPan = (t: number) => 1460 * eio(ramp(t, S.w1 + 0.3, tb(43, 1)));
const drawRoad = (ctx: C2, t: number) => {
  const a = win(t, S.v3d + 0.9, S.v4a + 1.0, 0.6, 0.6);
  if (a <= 0) return;
  const off = roadPan(t);
  const zoom = eio(ramp(t, S.v4a - 0.15, S.v4a + 1.2));
  const zx = 960, zy = ROAD_Y;
  ctx.save();
  if (zoom > 0) { ctx.translate(zx, zy); ctx.scale(1 + 7 * zoom, 1 + 7 * zoom); ctx.translate(-zx, -zy); }
  ctx.globalAlpha = a * (1 - zoom);
  const X = (wx: number) => wx + off;
  // 线：活着的部分是心电图，之后是一条亮线
  ctx.lineWidth = 2.4; ctx.strokeStyle = `rgba(${CYAN},0.85)`;
  ctx.beginPath();
  for (let wx = -260; wx <= 520; wx += 2) {
    const ph = ((wx % 90) + 90) % 90;
    const y = ROAD_Y - 60 * ecgWave((ph - 45) / 90 * 0.8);
    if (wx === -260) ctx.moveTo(X(wx), y); else ctx.lineTo(X(wx), y);
  }
  ctx.stroke();
  const lg = ctx.createLinearGradient(X(520), 0, X(1760), 0);
  lg.addColorStop(0, `rgba(${CYAN},0.85)`); lg.addColorStop(0.7, "rgba(110,235,200,0.7)"); lg.addColorStop(1, "rgba(110,235,200,0)");
  ctx.strokeStyle = lg; ctx.beginPath(); ctx.moveTo(X(520), ROAD_Y); ctx.lineTo(X(1760), ROAD_Y); ctx.stroke();
  // 出生之前：细的虚线
  ctx.strokeStyle = "rgba(255,190,170,0.6)"; ctx.setLineDash([4, 8]); ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(X(-500), ROAD_Y); ctx.lineTo(X(-262), ROAD_Y); ctx.stroke(); ctx.setLineDash([]);
  // 中间省掉的一生
  ctx.strokeStyle = "rgba(220,225,240,0.8)"; ctx.lineWidth = 2;
  for (const dx of [0, 14]) { ctx.beginPath(); ctx.moveTo(X(40 + dx) - 6, ROAD_Y + 16); ctx.lineTo(X(40 + dx) + 6, ROAD_Y - 16); ctx.stroke(); }
  // 节点
  const dot = (wx: number, col: string, r: number, al: number) => {
    if (al <= 0) return;
    const g = ctx.createRadialGradient(X(wx), ROAD_Y, 0, X(wx), ROAD_Y, r * 4);
    g.addColorStop(0, `rgba(${col},${al})`); g.addColorStop(1, `rgba(${col},0)`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(X(wx), ROAD_Y, r * 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = `rgba(255,255,255,${al})`; ctx.beginPath(); ctx.arc(X(wx), ROAD_Y, r, 0, Math.PI * 2); ctx.fill();
  };
  dot(520, "240,120,105", 6, sm(ramp(t, S.v3d + 1.2, S.v3d + 1.6)));
  dot(760, CYAN, 6, sm(ramp(t, S.v3d + 1.6, S.v3d + 2.0)));
  dot(1240, "110,235,200", 6, sm(ramp(t, S.v3d + 2.0, S.v3d + 2.4)));
  dot(-280, GOLD, 6, sm(ramp(t, S.w1 + 1.2, S.w1 + 1.8)));
  const pulse = 0.8 + 0.2 * Math.sin(t * 3);
  dot(-500, "255,170,150", 8 + 4 * pulse, sm(ramp(t, S.w1 + 2.2, S.w1 + 3.0)));
  ctx.restore();
  // 白光：推进那一点
  if (zoom > 0) {
    const fl = Math.sin(Math.PI * clamp(zoom * 1.1));
    const g = ctx.createRadialGradient(960, ROAD_Y - 60, 0, 960, ROAD_Y - 60, 700);
    g.addColorStop(0, `rgba(255,220,205,${0.5 * fl})`); g.addColorStop(1, "rgba(255,200,190,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
};
const drawRoadPaper = (ctx: C2, t: number) => {
  const a = win(t, S.v3d + 0.9, S.v4a + 0.2, 0.6, 0.3);
  if (a <= 0) return;
  const off = roadPan(t);
  const lab = (wx: number, up: boolean, l1: string, l2: string, s: number, col: string) => {
    const al = a * sm(ramp(t, s, s + 0.5));
    const y = up ? ROAD_Y - 70 : ROAD_Y + 70;
    text(ctx, l1, wx + off, y + (up ? -16 : 0), `500 28px ${SANS}`, `rgb(${col})`, al);
    text(ctx, l2, wx + off, y + (up ? 20 : 36), `22px ${SANS}`, `rgb(${DIM})`, al);
  };
  lab(520, true, "心跳停止", "人们说：走了", S.v3d + 1.2, "240,130,115");
  lab(760, false, "30 秒内", "脑电涌起", S.v3d + 1.6, CYAN);
  lab(1240, true, "1–2 天", "一些基因升起", S.v3d + 2.0, "110,235,200");
  lab(240, false, "一生", "", S.w1 + 0.6, "220,225,240");
  lab(-280, true, "出生", "", S.w1 + 1.2, GOLD);
  lab(-500, false, "发育第 7 周", "", S.w1 + 2.2, "255,190,170");
};

// ================= 视角四 · 细胞生物学：被死亡雕出来的手指 =================
const EMB_X = (t: number) => lerp(960, 1290, eio(ramp(t, S.v4d - 0.3, S.v4d + 0.9))) - (1290 - 960) * eio(ramp(t, S.v4e - 0.6, S.v4e + 0.4));
const EMB_Y = 470;
const embScale = (t: number) => lerp(0.04, 1, eo3(ramp(t, S.v4a - 0.1, S.v4a + 1.4))) * (1 - 0.18 * eio(ramp(t, S.v4d - 0.3, S.v4d + 0.9)));
const webDie = (c: { rn: number; r3: number }) => S.v4c + 0.25 + ((1 - c.rn) / 0.48) * 2.9 + c.r3 * 0.5;
let EMB_OFF: HTMLCanvasElement | null = null;
const drawEmbryo = (ctx: C2, t: number) => {
  const a = win(t, S.v4a - 0.1, S.v4e + 1.6, 0.4, 1.2);
  if (a <= 0) return;
  const cx = EMB_X(t), cy = EMB_Y, s = embScale(t);
  // 手板的皮：画到离屏画布上再整体半透明贴回来，重叠处不会变亮
  if (!EMB_OFF) { EMB_OFF = document.createElement("canvas"); EMB_OFF.width = W; EMB_OFF.height = H; }
  const o = EMB_OFF.getContext("2d")!;
  o.setTransform(1, 0, 0, 1, 0, 0); o.clearRect(0, 0, W, H);
  o.translate(cx, cy); o.scale(s, s);
  o.fillStyle = "rgb(255,170,150)";
  const webK = sm(ramp(t, S.v4c + 0.5, S.v4c + 3.4));
  for (const r of RAYS) {
    o.beginPath();
    const n = 18;
    for (let k = 0; k <= n; k++) { const u = k / n; const x = lerp(r.ax, r.bx, u), y = lerp(r.ay, r.by, u); o.moveTo(x, y); o.arc(x, y, lerp(r.r0, r.r1, u) + 8, 0, Math.PI * 2); }
    o.fill();
  }
  o.beginPath(); o.arc(0, 0, lerp(ER + 6, 0.55 * ER, webK), 0, Math.PI * 2); o.fill();
  ctx.save(); ctx.globalAlpha = 0.13 * a; ctx.drawImage(EMB_OFF, 0, 0); ctx.restore();
  // 背后的暖光
  const rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, 420 * s);
  rg.addColorStop(0, `rgba(255,150,130,${0.16 * a})`); rg.addColorStop(1, "rgba(255,150,130,0)");
  ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
  ctx.save();
  for (const c of EMB_CELLS) {
    let x = cx + c.x * s, y = cy + c.y * s;
    const wrist = 1 - sm(ramp(c.y, 120, 215));
    let al = a * wrist, rr = c.r * s, dark = 0;
    if (c.kind === 2) {
      const td = webDie(c);
      if (t > td) {
        const k = ramp(t, td, td + 0.5);
        dark = k; rr *= 1 - 0.3 * k;
        if (t > td + 0.5) continue; // 落下去的画成叶子（见 drawLeaves）
      }
      al *= 0.5;
    }
    const breathe = 1 + 0.03 * Math.sin(t * 1.4 + c.r1 * 6);
    const col = c.kind === 2 ? { r: lerp(215, 150, dark), g: lerp(130, 90, dark), b: lerp(125, 60, dark) } : c.kind === 1 ? { r: 255, g: 222, b: 200 } : { r: 250, g: 180, b: 156 };
    x += Math.sin(t * 0.8 + c.r2 * 9) * 0.6 * s; y += Math.cos(t * 0.7 + c.r3 * 9) * 0.6 * s;
    drawCell(ctx, x, y, rr * breathe, al, col, 0);
  }
  ctx.restore();
};
// 死去的指缝细胞变成叶子落下；之后再加一些叶子飘过整个画面
const drawLeaves = (ctx: C2, t: number) => {
  const a = win(t, S.v4c, S.v5a + 0.6, 0.3, 1.0);
  if (a <= 0) return;
  ctx.save();
  const leaf = (x: number, y: number, ang: number, size: number, al: number, warm: number) => {
    if (al <= 0.01 || y > H + 40) return;
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    ctx.globalAlpha = al;
    ctx.fillStyle = `rgb(${lerp(200, 236, warm) | 0},${lerp(120, 178, warm) | 0},${lerp(80, 100, warm) | 0})`;
    ctx.beginPath(); ctx.moveTo(-size, 0); ctx.quadraticCurveTo(0, -size * 0.55, size, 0); ctx.quadraticCurveTo(0, size * 0.55, -size, 0); ctx.fill();
    ctx.strokeStyle = "rgba(90,50,30,0.5)"; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(-size, 0); ctx.lineTo(size, 0); ctx.stroke();
    ctx.restore();
  };
  for (const c of EMB_CELLS) {
    if (c.kind !== 2) continue;
    const t0 = webDie(c) + 0.5;
    if (t < t0) continue;
    const dt = t - t0;
    const s = embScale(Math.min(t, t0 + 0.1));
    const x0 = EMB_X(t0) + c.x * s, y0 = EMB_Y + c.y * s;
    const x = x0 + Math.sin(dt * (1.2 + c.r1) + c.r2 * 6) * 26 * Math.min(1, dt) + dt * 18 * (c.r3 - 0.4);
    const y = y0 + 34 * dt + 40 * dt * dt;
    leaf(x, y, dt * (1.5 + c.r1 * 2) + c.r2 * 6, 4 + 4 * eo3(dt), a * (1 - ramp(dt, 3.0, 4.5)), clamp(dt / 1.5));
  }
  // 环境里的叶子
  const amb = win(t, S.v4d - 0.2, S.v5a + 0.6, 1.0, 1.0);
  if (amb > 0) {
    for (let k = 0; k < 46; k++) {
      const sp = 50 + rand(k, 951) * 60;
      const t0 = S.v4d - 0.5 + rand(k, 953) * 7;
      const dt = t - t0;
      if (dt < 0) continue;
      const x = rand(k, 955) * W + Math.sin(dt * (0.8 + rand(k, 957)) + k) * 40;
      const y = -40 + dt * sp;
      leaf(x, y, dt * (1 + rand(k, 959) * 2) + k, 8 + rand(k, 961) * 9, amb * 0.8, 1);
    }
  }
  ctx.restore();
};
// 大人的手：第五句长出来，第六句之后细胞一颗颗升上天
const ADULT_X = 960, ADULT_Y = 560, ADULT_S = 0.9;
const handAppear = (c: { x: number; y: number }) => S.v4e - 0.3 + (Math.hypot(c.x, c.y - 40) / 420) * 1.3;
const riseStart = (c: { r1: number; r3: number }) => S.v5a + 0.2 + c.r3 * 1.6;
// 每颗细胞在天上的落点
const skyPos = (c: { r1: number; r2: number; i: number }) => ({ x: 60 + rand(c.i, 971) * 1800, y: 60 + Math.pow(rand(c.i, 973), 1.3) * 700 });
let PTS: { x: number; y: number }[] | null = null;
const particlePos = (c: { x: number; y: number; r1: number; r2: number; r3: number; i: number }, t: number) => {
  const hx = ADULT_X + c.x * ADULT_S, hy = ADULT_Y + c.y * ADULT_S;
  const rs = riseStart(c);
  if (t < rs) return { x: hx, y: hy, k: 0 };
  const sky = skyPos(c);
  const k = eio(ramp(t, rs, rs + 4.6));
  let x = lerp(hx, sky.x, k) + Math.sin((t - rs) * 1.3 + c.r2 * 7) * 18 * Math.sin(Math.PI * k);
  let y = lerp(hy, sky.y, k);
  // 敲盆：波纹经过时上下荡一下
  for (let j = 0; j < 4; j++) {
    const ts = S.v5b + 0.4 + j * BEAT;
    const dt = t - ts;
    if (dt < 0 || dt > 3) continue;
    const d = Math.hypot(x - 960, y - 700);
    const front = dt * 520;
    y += 10 * Math.exp(-Math.pow((d - front) / 60, 2)) * Math.exp(-dt / 1.2);
  }
  // 聚成一个人（恒星造的碳和铁）
  if (!PTS) PTS = bustPoints(HAND_CELLS.length);
  const bp = PTS[c.i % PTS.length];
  const gx2 = 740 + bp.x * 0.78, gy2 = 600 + bp.y * 0.78;
  const g = eio(ramp(t, S.v5c + 0.1 + c.r1 * 0.9, S.v5c + 1.6 + c.r1 * 0.9));
  x = lerp(x, gx2, g); y = lerp(y, gy2, g);
  // 散开：不消失
  const sc = eo3(ramp(t, S.v5d + 0.2 + c.r3 * 0.5, S.v5d + 3.6 + c.r3 * 0.5));
  if (sc > 0) {
    const ang = rand(c.i, 977) * Math.PI * 2, dist = 260 + 760 * rand(c.i, 979);
    x += Math.cos(ang) * dist * sc; y += Math.sin(ang) * dist * sc * 0.75;
  }
  // 怕：发抖
  const fear = win(t, S.v6a, S.v6c, 0.4, 1.0);
  if (fear > 0) { x += nz(t * 18 + c.i, 31) * 3 * fear; y += nz(t * 18 + c.i, 37) * 3 * fear; }
  return { x, y, k: Math.max(k, g) };
};
const drawAdultHand = (ctx: C2, t: number) => {
  const a = win(t, S.v4e - 0.4, S.v6b + 1.0, 0.3, 1.4);
  if (a <= 0) return;
  const warm = win(t, S.v4f - 0.2, S.v5a + 1.0, 0.6, 1.0);
  if (t < S.v5a + 3) {
    const rg = ctx.createRadialGradient(ADULT_X, ADULT_Y - 80, 0, ADULT_X, ADULT_Y - 80, 560);
    rg.addColorStop(0, `rgba(255,170,100,${(0.12 + 0.08 * warm) * a})`); rg.addColorStop(1, "rgba(255,170,100,0)");
    ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
  }
  const dimAll = 1 - 0.65 * sm(ramp(t, S.v6a + 0.3, S.v6b + 0.6));
  for (const c of HAND_CELLS) {
    const ap = sm(ramp(t, handAppear(c), handAppear(c) + 0.5));
    if (ap <= 0) continue;
    const p = particlePos(c, t);
    if (p.k <= 0) {
      const [ta, tr, sink, flash, dark] = turnover(t, c, 4, 10);
      const wrist = 1 - sm(ramp(c.y, 210, 370));
      const col = { r: lerp(255, 140, dark), g: lerp(186, 70, dark), b: lerp(120, 60, dark) };
      drawCell(ctx, p.x, p.y + sink, c.r * ADULT_S * tr, ta * wrist * a * ap * (0.85 + 0.15 * heartPulse(t)) * (0.85 + 0.3 * warm), col, flash);
    } else {
      // 升上去以后是一颗金色的光点
      const wrist = 1 - sm(ramp(c.y, 210, 370)) * (1 - p.k);
      const tw = 0.75 + 0.25 * Math.sin(t * 2 + c.r2 * 20);
      const r = lerp(c.r * ADULT_S * 0.8, 1.6 + c.r1 * 1.4, p.k);
      ctx.globalAlpha = a * ap * wrist * tw * dimAll * lerp(0.9, 0.8, p.k);
      ctx.fillStyle = `rgb(255,${lerp(190, 222, p.k) | 0},${lerp(130, 170, p.k) | 0})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
};
const drawCellPaper = (ctx: C2, t: number) => {
  note(ctx, 1240, 300, ["发育第 7 周左右的手板", "五条指芽，中间连着（示意）"], win(t, S.v4b + 0.3, S.v4c + 0.6, 0.6, 0.5));
  note(ctx, 1240, 300, ["指缝里的细胞按程序死去", "发育第 7–8 周"], win(t, S.v4c + 0.7, S.v4d - 0.1, 0.6, 0.4));
  // 1972 年的论文（版式示意）
  const pa = win(t, S.v4d - 0.1, S.v4e - 0.2, 0.6, 0.6);
  const slide = 1 - eo3(ramp(t, S.v4d - 0.1, S.v4d + 0.8));
  paper(ctx, 520 - 300 * slide, 430, 600, 380, -0.03 + 0.04 * slide, pa, (c) => {
    text(c, "AUGUST 1972  ·  ABERDEEN", 0, -150, `500 17px ${GARA}`, "#6d5638", 1, "center", 3);
    c.fillStyle = "rgba(110,85,55,0.5)"; c.fillRect(-240, -130, 480, 1.2);
    text(c, "Apoptosis: A Basic Biological", 0, -92, `italic 31px ${GARA}`, "#2c2116", 1);
    text(c, "Phenomenon with Wide-ranging", 0, -56, `italic 31px ${GARA}`, "#2c2116", 1);
    text(c, "Implications in Tissue Kinetics", 0, -20, `italic 31px ${GARA}`, "#2c2116", 1);
    text(c, "J. F. R. Kerr  ·  A. H. Wyllie  ·  A. R. Currie", 0, 30, `19px ${GARA}`, "#4a3a28", 1);
    text(c, "British Journal of Cancer 26: 239–257", 0, 58, `17px ${GARA}`, "#6d5638", 1);
    c.fillStyle = "rgba(110,85,55,0.35)"; c.fillRect(-240, 86, 480, 1);
    text(c, "ἀπόπτωσις", -170, 128, `italic 34px ${GARA}`, "#5a2a20", sm(ramp(t, S.v4d + 1.2, S.v4d + 1.8)));
    text(c, "希腊语：花瓣、树叶的飘落", -40, 130, `20px ${SANS}`, "#5a4630", sm(ramp(t, S.v4d + 1.5, S.v4d + 2.1)), "left");
    seal(c, 236, -146, 70, "细胞凋亡", ramp(t, S.v4d + 0.7, S.v4d + 1.1));
  });
  // 每天约 3300 亿
  const ca = win(t, S.v4e + 0.4, S.v5a + 0.4, 0.6, 0.6);
  if (ca > 0) {
    text(ctx, "每天约", 300, 360, `26px ${SANS}`, `rgb(${DIM})`, ca, "left");
    const v = 3300 * eo3(ramp(t, S.v4e + 0.4, S.v4e + 1.6));
    text(ctx, `${Math.round(v)} 亿`, 300, 420, `500 64px ${MONO}`, `rgb(${GOLD})`, ca, "left");
    text(ctx, "个细胞死去、换新", 300, 480, `26px ${SANS}`, "#d6dae6", ca, "left");
    text(ctx, "≈ 每秒 380 万个", 300, 522, `22px ${SANS}`, `rgb(${DIM})`, ca, "left");
  }
};

// ================= 视角五 · 庄子与物理 =================
const STRIKES = [0, 1, 2, 3].map((j) => S.v5b + 0.4 + j * BEAT);
const drawBasin = (ctx: C2, t: number) => {
  const a = win(t, S.v5b - 0.2, S.q2 + 0.5, 0.6, 0.5);
  if (a <= 0) return;
  const x = 960, y = 700;
  // 波纹
  for (const ts of STRIKES) {
    const dt = t - ts;
    if (dt < 0 || dt > 3.2) continue;
    for (let r = 0; r < 3; r++) {
      const d = dt - r * 0.18;
      if (d < 0) continue;
      const rx = 200 + d * 520, al = a * 0.5 * Math.exp(-d / 1.1);
      ctx.strokeStyle = `rgba(${GOLD},${al})`; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(x, y, rx, rx * 0.16, 0, 0, Math.PI * 2); ctx.stroke();
    }
  }
  ctx.save(); ctx.globalAlpha = a;
  const hit = STRIKES.reduce((m, ts) => Math.max(m, t >= ts ? Math.exp(-(t - ts) / 0.25) : 0), 0);
  const body = new Path2D();
  body.moveTo(x - 190, y); body.bezierCurveTo(x - 180, y + 60, x - 140, y + 92, x - 110, y + 96);
  body.lineTo(x + 110, y + 96); body.bezierCurveTo(x + 140, y + 92, x + 180, y + 60, x + 190, y); body.closePath();
  const g = ctx.createLinearGradient(x - 190, 0, x + 190, 0);
  g.addColorStop(0, "rgb(70,44,30)"); g.addColorStop(0.35, "rgb(132,86,56)"); g.addColorStop(0.6, "rgb(104,66,44)"); g.addColorStop(1, "rgb(52,32,22)");
  ctx.fillStyle = g; ctx.fill(body);
  ctx.fillStyle = "rgb(40,26,18)"; ctx.beginPath(); ctx.ellipse(x, y, 190, 34, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = `rgba(${GOLD},${0.6 + 0.4 * hit})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, y, 190, 34, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = "rgb(30,20,14)"; ctx.beginPath(); ctx.ellipse(x, y + 96, 110, 10, 0, 0, Math.PI); ctx.fill();
  if (hit > 0.01) {
    const hg = ctx.createRadialGradient(x, y, 0, x, y, 260);
    hg.addColorStop(0, `rgba(255,220,160,${0.35 * hit})`); hg.addColorStop(1, "rgba(255,220,160,0)");
    ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(x, y, 260, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
};
const drawStar = (ctx: C2, t: number) => {
  const a = win(t, S.v5c - 0.2, S.v6a + 0.6, 0.8, 1.0);
  if (a <= 0) return;
  const x = 1480, y = 260, p = 0.9 + 0.1 * Math.sin(t * 2.2);
  const g = ctx.createRadialGradient(x, y, 0, x, y, 240);
  g.addColorStop(0, `rgba(255,250,235,${a * p})`); g.addColorStop(0.12, `rgba(255,220,160,${0.6 * a})`); g.addColorStop(1, "rgba(255,190,120,0)");
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 240, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = `rgba(255,240,210,${0.5 * a})`; ctx.lineWidth = 1.5;
  for (let k = 0; k < 4; k++) { const an = k * Math.PI / 4 + 0.2; ctx.beginPath(); ctx.moveTo(x - Math.cos(an) * 160 * p, y - Math.sin(an) * 160 * p); ctx.lineTo(x + Math.cos(an) * 160 * p, y + Math.sin(an) * 160 * p); ctx.stroke(); }
};
// 三颗带元素名的光点，从恒星飞进人形
const ELEM = [{ s: "C 碳", d: 0.5 }, { s: "O 氧", d: 0.95 }, { s: "Fe 铁", d: 1.4 }];
const elemPos = (k: number, t: number) => {
  const t0 = S.v5c + ELEM[k].d;
  const u = eio(ramp(t, t0, t0 + 1.6));
  const tx = 740 + [-30, 60, 10][k], ty = 600 + [-120, 20, 120][k];
  const x = lerp(1480, tx, u), y = lerp(260, ty, u) - Math.sin(Math.PI * u) * 120;
  // 散开时跟着走
  const sc = eo3(ramp(t, S.v5d + 0.2, S.v5d + 3.6));
  return { x: x + [-420, 380, 120][k] * sc, y: y + [-260, -160, 240][k] * sc, u };
};
const drawElems = (ctx: C2, t: number) => {
  const a = win(t, S.v5c + 0.4, S.v6a + 0.4, 0.3, 0.8);
  if (a <= 0) return;
  for (let k = 0; k < 3; k++) {
    const p = elemPos(k, t);
    if (t < S.v5c + ELEM[k].d) continue;
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 18);
    g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(1, "rgba(255,220,160,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, 18, 0, Math.PI * 2); ctx.fill();
  }
};
const drawStarsPaper = (ctx: C2, t: number) => {
  note(ctx, 1210, 650, ["庄子妻死，鼓盆而歌", "《庄子·至乐》"], win(t, S.v5b + 0.6, S.q2 - 0.1, 0.5, 0.4));
  // 竹简：从右往左展开
  const qa = win(t, S.q2 - 0.15, S.v5c + 0.2, 0.4, 0.6);
  if (qa > 0) {
    const parts = SUBS.find((x) => x.id === "q2")!.zh.split("|");
    const n = parts.length, sw = 76, gap = 10, x0 = 960 + ((n - 1) * (sw + gap)) / 2, cy = 430;
    ctx.save(); ctx.fillStyle = `rgba(4,6,14,${0.55 * qa})`; ctx.fillRect(0, 0, W, H); ctx.restore();
    for (let k = 0; k < n; k++) {
      const p = eo3(ramp(t, S.q2 + 0.05 + k * 0.3, S.q2 + 0.55 + k * 0.3));
      if (p <= 0) continue;
      const x = x0 - k * (sw + gap) + 40 * (1 - p);
      ctx.save(); ctx.globalAlpha = qa * p;
      ctx.shadowColor = "rgba(0,0,0,0.5)"; ctx.shadowBlur = 18; ctx.shadowOffsetY = 8;
      const g = ctx.createLinearGradient(x - sw / 2, 0, x + sw / 2, 0);
      g.addColorStop(0, "rgb(176,148,98)"); g.addColorStop(0.25, "rgb(222,200,150)"); g.addColorStop(0.8, "rgb(206,182,130)"); g.addColorStop(1, "rgb(160,132,86)");
      ctx.fillStyle = g; ctx.beginPath(); (ctx as any).roundRect(x - sw / 2, cy - 230, sw, 460, 6); ctx.fill();
      ctx.shadowColor = "transparent";
      ctx.font = `46px ${SLIP}`; ctx.fillStyle = "#2a1c10"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      const chars = [...parts[k]];
      chars.forEach((ch, i) => ctx.fillText(ch, x, cy - ((chars.length - 1) * 64) / 2 + i * 64));
      ctx.restore();
    }
    // 编绳
    ctx.save(); ctx.globalAlpha = qa * sm(ramp(t, S.q2 + 0.3, S.q2 + 1.2));
    ctx.strokeStyle = "rgba(110,70,40,0.85)"; ctx.lineWidth = 3;
    for (const yy of [cy - 165, cy + 165]) { ctx.beginPath(); ctx.moveTo(x0 + sw / 2 + 14, yy); ctx.lineTo(x0 - (n - 1) * (sw + gap) - sw / 2 - 14, yy + 3); ctx.stroke(); }
    ctx.restore();
    text(ctx, "Life is qi gathering. Gathered, it lives; scattered, it dies.", 960, 728, `italic 30px ${GARA}`, "rgb(210,200,180)", qa * sm(ramp(t, S.q2 + 1.2, S.q2 + 1.8)));
    text(ctx, "《庄子·知北游》", 960, 772, `22px ${SANS}`, `rgb(${DIM})`, qa * sm(ramp(t, S.q2 + 1.4, S.q2 + 2.0)));
  }
  // 元素名
  const ea = win(t, S.v5c + 0.4, S.v5d + 1.6, 0.3, 0.8);
  if (ea > 0) for (let k = 0; k < 3; k++) {
    if (t < S.v5c + ELEM[k].d + 0.2) continue;
    const p = elemPos(k, t);
    text(ctx, ELEM[k].s, p.x + 24, p.y - 22, `500 28px ${SANS}`, "rgb(255,226,170)", ea * sm(ramp(t, S.v5c + ELEM[k].d + 0.2, S.v5c + ELEM[k].d + 0.6)), "left");
  }
  text(ctx, "恒星", 1480, 400, `24px ${SANS}`, `rgb(${DIM})`, win(t, S.v5c + 0.2, S.v5d, 0.5, 0.5));
};

// ================= 视角六 · 心理学 =================
const BASE = 790, BAR_K = 0.74;
const barH = (t: number, v: number) => v * BAR_K * eo3(ramp(t, S.v6c + 0.3, S.v6c + 1.8));
const JUDGE_A = (t: number) => win(t, S.v6b - 0.2, S.v7a + 0.4, 0.5, 0.8);
const drawJudgeGlow = (ctx: C2, t: number) => {
  const a = JUDGE_A(t);
  if (a <= 0) return;
  const dark = sm(ramp(t, S.v6d, S.v6d + 1.4));
  // 暗处：灯从右下方低低地打过来，柱子的影子被放大投在后面
  for (const [x, v] of [[700, 455], [1220, 50]] as [number, number][]) {
    const h = barH(t, v);
    if (h <= 0) continue;
    if (dark > 0) {
      ctx.save(); ctx.globalAlpha = a * dark * 0.6;
      const k = 1 + 0.45 * dark, lean = 120 * dark;
      const sg = ctx.createLinearGradient(0, BASE, 0, BASE - h * k);
      sg.addColorStop(0, "rgba(2,3,8,0.9)"); sg.addColorStop(1, "rgba(2,3,8,0)");
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.moveTo(x - 75, BASE); ctx.lineTo(x - 75 - lean, BASE - h * k); ctx.lineTo(x + 75 - lean, BASE - h * k); ctx.lineTo(x + 75, BASE); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    const g = ctx.createLinearGradient(0, BASE - h, 0, BASE);
    const hot = v > 100;
    g.addColorStop(0, hot ? `rgba(240,200,130,${a})` : `rgba(170,185,210,${a})`);
    g.addColorStop(1, hot ? `rgba(150,100,60,${a})` : `rgba(80,95,120,${a})`);
    ctx.fillStyle = g; ctx.fillRect(x - 75, BASE - h, 150, h);
  }
  ctx.strokeStyle = `rgba(200,205,220,${0.5 * a})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(520, BASE); ctx.lineTo(1400, BASE); ctx.stroke();
};
const drawJudgePaper = (ctx: C2, t: number) => {
  const a = JUDGE_A(t);
  if (a <= 0) return;
  const dark = sm(ramp(t, S.v6d, S.v6d + 1.4));
  text(ctx, "1989  ·  美国  ·  22 位法官", 960, 162, `500 28px ${SANS}`, `rgb(${GOLD})`, a * sm(ramp(t, S.v6b, S.v6b + 0.6)), "center", 4);
  const card = (x: number, d: number, head: string, l1: string, l2: string, scribble: boolean) => {
    const p = eo3(ramp(t, S.v6b + d, S.v6b + d + 0.8));
    paper(ctx, x, 290 + 30 * (1 - p), 430, 170, (x < 960 ? -0.02 : 0.02), a * p * (1 - 0.5 * dark), (c) => {
      text(c, head, -190, -52, `500 22px ${SANS}`, "#7a5a38", 1, "left", 2);
      text(c, l1, -190, -6, `26px ${SANS}`, "#2c2116", 1, "left");
      if (l2) text(c, l2, -190, 30, `26px ${SANS}`, "#2c2116", 1, "left");
      if (scribble) {
        const w = ramp(t, S.v6b + 1.1, S.v6b + 3.4);
        c.strokeStyle = "rgba(40,50,110,0.75)"; c.lineWidth = 1.8; c.beginPath();
        for (let row = 0; row < 2; row++) {
          const yy = 58 + row * 0; const xr = -190 + 380 * clamp(w * 2 - row);
          if (xr <= -190) continue;
          c.moveTo(-190, yy);
          for (let xx = -190; xx <= xr; xx += 3) c.lineTo(xx, yy + Math.sin(xx * 0.31) * 4 * Math.sin(xx * 0.07 + row) - row * 0);
        }
        c.stroke();
      } else {
        c.strokeStyle = "rgba(110,85,55,0.3)"; c.lineWidth = 1; c.beginPath(); c.moveTo(-190, 58); c.lineTo(190, 58); c.stroke();
      }
    });
  };
  card(700, 0.2, "一半法官", "先写下：想到自己会死，", "有什么感受", true);
  card(1220, 0.5, "另一半", "不写", "", false);
  const v = eo3(ramp(t, S.v6c + 0.3, S.v6c + 1.8));
  if (t > S.v6c + 0.2) {
    text(ctx, `$${Math.round(455 * v)}`, 700, BASE - barH(t, 455) - 40, `500 54px ${MONO}`, `rgb(${GOLD})`, a);
    text(ctx, `$${Math.round(50 * v)}`, 1220, BASE - barH(t, 50) - 40, `500 54px ${MONO}`, "rgb(200,208,224)", a);
    text(ctx, "平均保释金（同一个案子）", 960, BASE + 40, `24px ${SANS}`, `rgb(${DIM})`, a * sm(ramp(t, S.v6c + 0.6, S.v6c + 1.2)));
  }
  note(ctx, 1420, 520, ["约 9 倍", "被提醒过死亡的那一半"], a * win(t, S.v6c + 1.9, S.v6d + 0.2, 0.5, 0.4));
  note(ctx, 1420, 520, ["心理学叫它「恐惧管理」", "怕死，让人更死守自己的那套标准"], a * sm(ramp(t, S.v6d + 0.6, S.v6d + 1.2)));
};

// ================= 视角七 · 维度 =================
const DIM_A = (t: number) => win(t, S.v7a - 0.3, REF_S + 0.6, 0.6, 0.9);
const PLANE_Y = 480, SR = 105;
const sphereY = (t: number) => {
  const k0 = S.v7b + 0.6, k1 = S.v7c, k2 = E.v7c + 0.1, k3 = E.v7d;
  if (t < k0) return lerp(590, 290, eio(ramp(t, S.v7a + 3.2, k0)));
  if (t < k1) return lerp(290, PLANE_Y - SR, ramp(t, k0, k1));
  if (t < k2) return lerp(PLANE_Y - SR, PLANE_Y + SR, ramp(t, k1, k2));
  return lerp(PLANE_Y + SR, 700, eo3(ramp(t, k2, k3 + 1.5)));
};
const planePt = (u: number, v: number) => {
  // u ∈ [-1,1] 左右，v ∈ [0,1] 远到近
  const y = lerp(PLANE_Y - 100, PLANE_Y + 110, v);
  const half = lerp(420, 760, v);
  return { x: 960 + u * half, y };
};
const drawLayers = (ctx: C2, t: number) => {
  const a = win(t, S.v7a - 0.3, S.v7b + 1.0, 0.6, 0.6);
  if (a <= 0) return;
  if (!BUST) { BUST = bustPath(); BUST_OUT = bustOutline(); LUNG_L = lungPath(-1); LUNG_R = lungPath(1); HEART = heartShape(); }
  const cx = 960, cy = 590, s0 = 0.8;
  for (let k = 0; k < 6; k++) {
    const tp = S.v7a + 0.4 + k * 0.46;
    const p = eio(ramp(t, tp, tp + 1.1));
    if (p >= 1) continue;
    const s = s0 * (1 - k * 0.09) * (1 + 0.35 * p);
    ctx.save(); ctx.globalAlpha = a * (1 - p) * (0.85 - k * 0.08);
    ctx.translate(cx + (k % 2 ? 1 : -1) * 60 * p, cy - 80 * p); ctx.scale(s, s);
    ctx.fillStyle = `rgba(60,70,110,${0.06})`; ctx.fill(BUST!);
    ctx.strokeStyle = `rgb(${GOLD})`; ctx.lineWidth = (2 + 3 * p) / s; ctx.stroke(BUST_OUT!);
    ctx.restore();
  }
  // 剥到最后剩下的一点光
  const core = sm(ramp(t, S.v7a + 0.2, S.v7a + 1.0));
  const y = t < S.v7a + 3.2 ? cy : sphereY(t);
  const r = t < S.v7b + 0.2 ? 26 : lerp(26, SR, eo3(ramp(t, S.v7b + 0.2, S.v7b + 1.0)));
  const g = ctx.createRadialGradient(cx, y, 0, cx, y, r * 2.4);
  g.addColorStop(0, `rgba(255,250,240,${core * a})`); g.addColorStop(0.35, `rgba(230,215,255,${0.6 * core * a})`); g.addColorStop(1, "rgba(200,180,255,0)");
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, y, r * 2.4, 0, Math.PI * 2); ctx.fill();
};
const drawFlatland = (ctx: C2, t: number) => {
  const a = DIM_A(t) * sm(ramp(t, S.v7b, S.v7b + 0.8));
  if (a <= 0) return;
  const end = sm(ramp(t, S.v7g, S.v7g + 2.0));
  // 平面
  const pl = a * (1 - 0.55 * end);
  const c00 = planePt(-1, 0), c10 = planePt(1, 0), c11 = planePt(1, 1), c01 = planePt(-1, 1);
  ctx.save(); ctx.globalAlpha = pl;
  ctx.fillStyle = "rgba(120,125,200,0.10)";
  ctx.beginPath(); ctx.moveTo(c00.x, c00.y); ctx.lineTo(c10.x, c10.y); ctx.lineTo(c11.x, c11.y); ctx.lineTo(c01.x, c01.y); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(170,170,235,0.32)"; ctx.lineWidth = 1.2;
  const grow = eo3(ramp(t, S.v7b, S.v7b + 1.2));
  for (let i = 0; i <= 10; i++) { const u = -1 + (2 * i) / 10; const p0 = planePt(u, 0), p1 = planePt(u, grow); ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke(); }
  for (let j = 0; j <= 6; j++) { const v = (j / 6) * grow; const p0 = planePt(-1, v), p1 = planePt(1, v); ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke(); }
  ctx.restore();
  // 平面上别处的圆：别的生命，也是一个个切面
  const rings = win(t, S.v7f, REF_S, 0.4, 0.8);
  if (rings > 0) for (let k = 0; k < 14; k++) {
    const t0 = S.v7f + 0.1 + rand(k, 1101) * 4.5;
    const u = ramp(t, t0, t0 + 2.6);
    if (u <= 0 || u >= 1) continue;
    const rr = 46 * Math.sin(Math.PI * u) * (0.6 + 0.6 * rand(k, 1103));
    const pp = planePt(-0.85 + 1.7 * rand(k, 1105), 0.12 + 0.8 * rand(k, 1107));
    if (Math.abs(pp.x - 960) < 140 || (pp.x < 640 && pp.y > 500)) continue;
    ctx.strokeStyle = `rgba(230,215,255,${0.7 * rings * (1 - 0.5 * end)})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(pp.x, pp.y, rr, rr * 0.3, 0, 0, Math.PI * 2); ctx.stroke();
  }
  // 轨迹：在更高的地方看，球的整段路一直都在
  const trail = sm(ramp(t, S.v7e + 0.4, S.v7e + 1.8));
  if (trail > 0) {
    ctx.save();
    ctx.strokeStyle = `rgba(215,200,255,${0.5 * trail * a})`; ctx.lineWidth = 2; ctx.setLineDash([6, 10]);
    ctx.beginPath(); ctx.moveTo(960, 170); ctx.lineTo(960, 830); ctx.stroke(); ctx.setLineDash([]);
    for (let k = 0; k < 6; k++) {
      const yy = 290 + k * 82;
      if (Math.abs(yy - sphereY(t)) < 60) continue;
      const gg = ctx.createRadialGradient(960, yy, 0, 960, yy, SR);
      gg.addColorStop(0, `rgba(230,220,255,${0.14 * trail * a})`); gg.addColorStop(1, "rgba(200,180,255,0)");
      ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(960, yy, SR, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  // 球：平面以上看得清，平面以下隔着平面，淡一些
  const sy = sphereY(t);
  const sp = sm(ramp(t, S.v7b + 0.2, S.v7b + 1.0));
  if (sp > 0) {
    const ball = (al: number) => {
      const g = ctx.createRadialGradient(960 - SR * 0.35, sy - SR * 0.4, SR * 0.1, 960, sy, SR);
      g.addColorStop(0, `rgba(255,252,255,${al})`); g.addColorStop(0.5, `rgba(205,190,255,${0.85 * al})`); g.addColorStop(1, `rgba(110,90,190,${0.75 * al})`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(960, sy, SR, 0, Math.PI * 2); ctx.fill();
      const halo = ctx.createRadialGradient(960, sy, SR * 0.9, 960, sy, SR * 2.2);
      halo.addColorStop(0, `rgba(210,195,255,${0.3 * al})`); halo.addColorStop(1, "rgba(210,195,255,0)");
      ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(960, sy, SR * 2.2, 0, Math.PI * 2); ctx.fill();
    };
    const glowEnd = 1 + 0.3 * end;
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, PLANE_Y); ctx.clip(); ball(sp * a * Math.min(1, glowEnd)); ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.rect(0, PLANE_Y, W, H - PLANE_Y); ctx.clip(); ball(sp * a * 0.38 * glowEnd); ctx.restore();
    // 球和平面相交的那一圈
    const d = sy - PLANE_Y;
    if (Math.abs(d) < SR) {
      const rc = Math.sqrt(SR * SR - d * d);
      ctx.strokeStyle = `rgba(255,240,255,${0.95 * a})`; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(960, PLANE_Y, rc * 1.15, rc * 0.3, 0, 0, Math.PI * 2); ctx.stroke();
    }
  }
  // 长、宽、高
  const ax = win(t, S.v7e + 0.1, S.v7g + 0.5, 0.6, 0.8) * a;
  if (ax > 0) {
    const o = planePt(-0.82, 0.85);
    const arrow = (x: number, y: number, col: string, label: string) => {
      ctx.save(); ctx.globalAlpha = ax; ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.lineTo(x, y); ctx.stroke();
      const ang = Math.atan2(y - o.y, x - o.x);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 14 * Math.cos(ang - 0.4), y - 14 * Math.sin(ang - 0.4)); ctx.lineTo(x - 14 * Math.cos(ang + 0.4), y - 14 * Math.sin(ang + 0.4)); ctx.closePath(); ctx.fill();
      ctx.restore();
      text(ctx, label, x + 26 * Math.cos(ang), y + 26 * Math.sin(ang), `28px ${SERIF}`, col, ax);
    };
    arrow(o.x + 200, o.y, "rgba(180,195,220,0.95)", "长");
    const pv = planePt(-0.62, 0.45); arrow(pv.x, pv.y, "rgba(180,195,220,0.95)", "宽");
    arrow(o.x, o.y - 220 * sm(ramp(t, S.v7e + 0.5, S.v7e + 1.3)), "rgba(205,180,255,1)", "高");
  }
};
const drawDimPaper = (ctx: C2, t: number) => {
  const a = DIM_A(t);
  if (a <= 0) return;
  text(ctx, "Death is a stripping away of all that is not you.", 960, 196, `italic 32px ${GARA}`, "rgb(210,200,180)", win(t, S.v7a + 0.5, S.v7b - 0.1, 0.6, 0.5));
  text(ctx, "托利《当下的力量》第 2 章 · 1997", 960, 240, `22px ${SANS}`, `rgb(${DIM})`, win(t, S.v7a + 0.7, S.v7b - 0.1, 0.6, 0.5));
  // 《平面国》书影（示意）
  const ba = win(t, S.v7b + 0.4, S.v7d, 0.6, 0.6);
  paper(ctx, 300, 300, 300, 380, -0.04, ba, (c) => {
    c.strokeStyle = "rgba(110,85,55,0.6)"; c.lineWidth = 1.5; c.strokeRect(-130, -170, 260, 340);
    text(c, "FLATLAND", 0, -88, `500 40px ${GARA}`, "#2c2116", 1, "center", 4);
    text(c, "A Romance of", 0, -30, `italic 24px ${GARA}`, "#4a3a28", 1);
    text(c, "Many Dimensions", 0, 2, `italic 24px ${GARA}`, "#4a3a28", 1);
    c.strokeStyle = "rgba(110,85,55,0.8)"; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(-50, 70); c.lineTo(50, 70); c.lineTo(0, 120); c.closePath(); c.stroke();
    text(c, "1884", 0, 146, `18px ${GARA}`, "#6d5638", 1, "center", 3);
  });
  // 平面上的人看到的（俯视）
  const ia = win(t, S.v7c - 0.2, S.v7f + 0.2, 0.5, 0.6);
  if (ia > 0) {
    const x = 1610, y = 228, w = 280, h = 196;
    ctx.save(); ctx.globalAlpha = ia;
    ctx.fillStyle = "rgba(10,12,26,0.85)"; ctx.fillRect(x - w / 2, y - h / 2, w, h);
    ctx.strokeStyle = "rgba(170,170,235,0.5)"; ctx.lineWidth = 1.5; ctx.strokeRect(x - w / 2, y - h / 2, w, h);
    const d = sphereY(t) - PLANE_Y;
    if (Math.abs(d) < SR) {
      const rc = Math.sqrt(SR * SR - d * d) * 0.85;
      ctx.fillStyle = "rgba(230,215,255,0.25)"; ctx.strokeStyle = "rgba(245,235,255,0.95)"; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(x, y + 12, Math.max(1.5, rc * 0.78), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
    text(ctx, "平面上的人看到的", x, y - h / 2 + 24, `20px ${SANS}`, `rgb(${DIM})`, ia);
    const ph = (dd: number) => (dd < -0.55 * SR ? 0 : dd < 0.55 * SR ? 1 : 2);
    const cur = Math.abs(d0(t)) < SR ? ph(d0(t)) : d0(t) < 0 ? -1 : 3;
    ["出生", "长大", "死去"].forEach((l, i) => {
      const on = cur >= i ? 1 : 0;
      text(ctx, l, x - 84 + i * 84, y + h / 2 + 30, `500 26px ${SANS}`, on ? "rgb(240,230,255)" : "rgba(150,150,180,0.6)", ia * (0.4 + 0.6 * on));
    });
  }
  tag(ctx, 960 + SR * 0.7, sphereY(t) - SR * 0.7, 160, -70, "球：一直都在", win(t, S.v7d + 0.3, S.v7e + 0.3, 0.5, 0.4) * a, "220,205,255");
};
const d0 = (t: number) => sphereY(t) - PLANE_Y;

// ================= 顶部信息条、出处、字幕 =================
type Src = { s: number; e: number; l: string };
const SRCS: Src[] = [
  { s: S.h2, e: S.title - 0.3, l: "估算依据：每天约 3300 亿个细胞更替 · Sender & Milo, Nature Medicine 2021" },
  { s: S.v1c + 0.2, e: S.v2a, l: "Harvard Ad Hoc Committee · JAMA 205(6), 1968" },
  { s: S.v2b, e: S.v2d, l: "Borjigin 等 · PNAS 2013（大鼠）" },
  { s: S.v2d, e: S.v2f, l: "Xu, Borjigin 等 · PNAS 2023" },
  { s: S.v3a, e: S.v3d, l: "Pozhitkov 等 · Open Biology 2017" },
  { s: S.v4c, e: S.v4d, l: "人胚胎指缝细胞凋亡 · 发育第 7–8 周" },
  { s: S.v4d, e: S.v4e, l: "Kerr, Wyllie & Currie · Br J Cancer 1972" },
  { s: S.v4e, e: S.v5a, l: "Sender & Milo · Nature Medicine 2021" },
  { s: S.v5c, e: S.v6a, l: "恒星核合成：碳、氧、铁在恒星里形成" },
  { s: S.v6b, e: S.v7a, l: "Rosenblatt 等 · J Pers Soc Psychol 1989" },
  { s: S.v7b, e: S.v7e, l: "E. A. Abbott《平面国》1884 · 第 16 节" },
  { s: S.v7e, e: S.v7g, l: "刘丰讲座 · 良师雅集整理 2019" },
];
const drawHud = (ctx: C2, t: number) => {
  const ha = win(t, tb(7) - 0.4, REF_S + 0.2, 0.6, 0.5);
  if (ha > 0) {
    text(ctx, "死亡", 60, 62, `700 28px ${SERIF}`, `rgb(${GOLD})`, ha * 0.9, "left", 4);
    text(ctx, "DEATH", 132, 63, `500 17px ${GARA}`, `rgb(${DIM})`, ha * 0.9, "left", 5);
  }
  // 章节
  let cur = -1;
  CHAPTERS.forEach((c, i) => { if (t >= c.s - 0.2) cur = i; });
  const inVamp = t > S.w1 - 0.6 && t < S.v4a - 0.2;
  if (cur >= 0 && ha > 0 && !inVamp) {
    const c = CHAPTERS[cur];
    const ca = ha * sm(ramp(t, c.s - 0.2, c.s + 0.4));
    text(ctx, `视角${c.n}`, 900, 58, `500 22px ${SANS}`, `rgb(${GOLD})`, ca, "right", 3);
    text(ctx, c.zh, 918, 58, `500 28px ${SANS}`, `rgb(${INK})`, ca, "left", 3);
    text(ctx, c.en, 960, 94, `500 15px ${GARA}`, `rgb(${DIM})`, ca * 0.9, "center", 5);
    for (let k = 0; k < 7; k++) {
      ctx.fillStyle = k === cur ? `rgba(${GOLD},${ca})` : `rgba(${DIM},${0.4 * ca})`;
      ctx.beginPath(); ctx.arc(960 - 60 + k * 20, 120, k === cur ? 4 : 3, 0, Math.PI * 2); ctx.fill();
    }
  }
  for (const s of SRCS) {
    const a = win(t, s.s, s.e, 0.5, 0.5);
    text(ctx, s.l, 1860, 62, `20px ${SANS}`, `rgb(${DIM})`, a, "right");
  }
};
const drawSubs = (ctx: C2, t: number) => {
  for (const s of SUBS) {
    if (s.quote || !s.zh || t < s.s - 0.05 || t > s.e + 0.05) continue;
    const a = win(t, s.s, s.e, 0.22, 0.2);
    if (a <= 0) continue;
    const dy = 8 * (1 - sm(ramp(t, s.s, s.s + 0.35)));
    ctx.save();
    ctx.font = `500 46px ${SANS}`; (ctx as any).letterSpacing = "2px";
    ctx.textBaseline = "middle"; ctx.textAlign = "left";
    const parts: [string, boolean][] = [];
    if (s.hl && s.zh.includes(s.hl)) {
      const i = s.zh.indexOf(s.hl);
      parts.push([s.zh.slice(0, i), false], [s.hl, true], [s.zh.slice(i + s.hl.length), false]);
    } else parts.push([s.zh, false]);
    const widths = parts.map(([p]) => ctx.measureText(p).width);
    let x = 960 - widths.reduce((p, q) => p + q, 0) / 2;
    ctx.shadowColor = "rgba(0,0,0,0.85)"; ctx.shadowBlur = 10;
    parts.forEach(([p, hl], k) => {
      ctx.fillStyle = hl ? `rgba(242,198,128,${a})` : `rgba(240,240,246,${a})`;
      ctx.fillText(p, x, 950 + dy);
      x += widths[k];
    });
    ctx.restore();
    text(ctx, s.en, 960, 1004 + dy, `italic 30px ${GARA}`, "rgb(170,170,192)", a * sm(ramp(t, s.s + 0.1, s.s + 0.5)));
  }
};
const REFS = [
  "Harvard Ad Hoc Committee · JAMA · 1968",
  "Borjigin 等 · PNAS · 2013 ；Xu 等 · PNAS · 2023",
  "Pozhitkov 等 · Open Biology · 2017 ；Sender & Milo · Nature Medicine · 2021",
  "Kerr, Wyllie & Currie · British Journal of Cancer · 1972",
  "Rosenblatt 等 · Journal of Personality and Social Psychology · 1989",
  "《中阴闻教得度》伊文思-温慈英译 1927 ；《庄子·至乐》《庄子·知北游》",
  "托利《当下的力量》1997 ；E. A. Abbott《平面国》1884 ；刘丰讲座（良师雅集整理，2019）",
  "动物研究的结果不能直接套到人身上 · 画面为示意",
  "音乐：\"Gymnopedie No 1\" Kevin MacLeod (incompetech.com) · CC BY 4.0",
];
const drawRefs = (ctx: C2, t: number) => {
  const a = win(t, REF_S, OUTRO_S + 0.3, 0.9, 0.6);
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a;
  ctx.fillStyle = "#05060d"; ctx.fillRect(0, 0, W, H);
  ctx.restore();
  text(ctx, "死亡", 960, 200, `700 60px ${SERIF}`, `rgb(${GOLD})`, a, "center", 14);
  text(ctx, "参考", 960, 282, `24px ${SANS}`, `rgb(${DIM})`, a, "center", 6);
  REFS.forEach((r, i) => text(ctx, r, 960, 350 + i * 56, `26px ${SANS}`, i >= REFS.length - 2 ? "#8c96a8" : "#c6cfdd", a));
};

// ================= 一帧 =================
const drawFrame = (ctx: C2, t: number, frame: number, glow: HTMLCanvasElement) => {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over"; ctx.filter = "none";
  drawBg(ctx, t);
  // 发光层
  drawHookHand(ctx, t);
  drawMedical(ctx, t);
  drawNeuro(ctx, t);
  drawGenes(ctx, t);
  drawRoad(ctx, t);
  drawEmbryo(ctx, t);
  drawLeaves(ctx, t);
  drawAdultHand(ctx, t);
  drawBasin(ctx, t);
  drawStar(ctx, t);
  drawElems(ctx, t);
  drawJudgeGlow(ctx, t);
  drawLayers(ctx, t);
  drawFlatland(ctx, t);
  // 光晕：只让亮的东西发光
  const g = glow.getContext("2d")!;
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
  g.filter = "none"; g.clearRect(0, 0, glow.width, glow.height);
  g.filter = "blur(3px) brightness(0.85) contrast(2.4)";
  g.drawImage(ctx.canvas, 0, 0, glow.width, glow.height);
  g.filter = "none";
  ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.55;
  ctx.drawImage(glow, 0, 0, W, H);
  ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
  // 纸面层
  drawHookCounter(ctx, t);
  drawTitleCard(ctx, t);
  drawDeathLine(ctx, t);
  drawMedPaper(ctx, t);
  drawNeuroPaper(ctx, t);
  drawGenesPaper(ctx, t);
  drawRoadPaper(ctx, t);
  drawCellPaper(ctx, t);
  drawStarsPaper(ctx, t);
  drawJudgePaper(ctx, t);
  drawDimPaper(ctx, t);
  drawRefs(ctx, t);
  // 暗角和字幕区
  const vg = ctx.createRadialGradient(960, 540, 420, 960, 540, 1150);
  vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,0.5)");
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  const sb = ctx.createLinearGradient(0, 880, 0, H);
  sb.addColorStop(0, "rgba(4,5,12,0)"); sb.addColorStop(0.4, "rgba(4,5,12,0.8)"); sb.addColorStop(1, "rgba(4,5,12,0.92)");
  ctx.fillStyle = sb; ctx.fillRect(0, 880, W, H - 880);
  drawHud(ctx, t);
  drawSubs(ctx, t);
  drawFilm(ctx, frame, 0.04);
};

// ---------- 组件 ----------
const ALL_TEXT = SUBS.map((s) => s.zh).join("") + REFS.join("") + SRCS.map((s) => s.l).join("") + CHAPTERS.map((c) => c.zh + c.n).join("") +
  "开始播放以来，你身上死去的细胞（估算）概念视角七个看同一件事死亡呼吸机脑醒不过来心还在跳哈佛医学院特设委员会的报告版式为示意年以前以后心跳停止不可逆地死亡线大鼠的脑电后秒时间已压缩γ波同步涌起强过清醒的时候四位临终病人撤掉呼吸机以后两位大脑后部研究者认为和意识体验有关区域又名西藏度亡经伊文思温慈英译中文为自译死后小时分升高的基因小鼠斑马鱼转录本反而每个点是一个约才升起人们说走了内一些出生发育第周手板五条指芽中间连着指缝里按程序希腊语花瓣树叶飘落每天个换新每秒万庄子妻鼓盆而歌至乐知北游恒星碳氧铁美国位法官一半另不写先下想到自己会有什么感受平均保释金同案倍被提醒过那心理学叫它恐惧管理怕让人更守标准托利当下力量章平面国上看到长大去球一直都在宽高刘丰讲座良师雅集整理参考0123456789$,:";
const VibeCanvas: React.FC = () => {
  const ref = useRef<HTMLCanvasElement>(null);
  const glowRef = useRef<HTMLCanvasElement | null>(null);
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("第05期 vibe 版字体"));
  useLayoutEffect(() => {
    Promise.all([
      document.fonts.load(`46px ${SANS}`, ALL_TEXT),
      document.fonts.load(`500 46px ${SANS}`, ALL_TEXT),
      document.fonts.load(`700 52px ${SERIF}`, ALL_TEXT),
      document.fonts.load(`700 30px ${SERIF}`, "脑死亡细胞凋亡"),
      document.fonts.load(`italic 30px ${GARA}`, "Thy breathing ἀπόπτωσις Death"),
      document.fonts.load(`500 30px ${GARA}`, "FLATLAND DEATH MEDICINE"),
      document.fonts.load(`30px ${GARA}`, "Report"),
      document.fonts.load(`46px ${SLIP}`, "人之生气之聚也聚则为生散则为死"),
      document.fonts.load(`210px ${TITLE_FONT}`, "死亡"),
      document.fonts.load(`44px ${SUB_FONT}`, "七个视角，看同一件事"),
    ]).then(() => { setReady(true); continueRender(handle); });
  }, [handle]);
  useLayoutEffect(() => {
    if (!ready || !ref.current) return;
    if (!glowRef.current) { glowRef.current = document.createElement("canvas"); glowRef.current.width = W / 4; glowRef.current.height = H / 4; }
    const ctx = ref.current.getContext("2d")!;
    drawFrame(ctx, frame / fps, frame, glowRef.current);
  }, [frame, fps, ready]);
  return <canvas ref={ref} width={W} height={H} style={{ width: "100%", height: "100%" }} />;
};

export const Vibe: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#05060d" }}>
    <Sequence durationInFrames={Math.round(OUTRO_S * 30)}>
      <VibeCanvas />
    </Sequence>
    <Sequence from={Math.round(OUTRO_S * 30)} durationInFrames={Math.round(OUTRO_DUR * 30)}>
      <Outro />
    </Sequence>
  </AbsoluteFill>
);
