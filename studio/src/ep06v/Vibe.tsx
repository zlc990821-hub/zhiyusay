import { AbsoluteFill, Sequence, continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import { useLayoutEffect, useRef, useState } from "react";
import "../fonts";
import "../fontLibrary";
import "@fontsource/noto-sans-sc/500.css";
import "@fontsource/noto-sans-sc/700.css";
import "@fontsource/noto-serif-sc/700.css";
import "@fontsource/noto-serif-sc/900.css";
import "@fontsource/eb-garamond/400.css";
import "@fontsource/eb-garamond/400-italic.css";
import "@fontsource/eb-garamond/500.css";
import { SUB_FONT, TITLE_FONT, drawSubtitle, drawTitle } from "../brand/BrandCanvas";
import { Outro } from "../brand/Outro";
import { drawFilm } from "../brand/centrifuge";
import { BARS } from "./bars";
import { CHARS } from "./chars";
import { CHAPTERS, OUTRO_DUR, OUTRO_S, REF_S, S, SUBS, TOTAL, tb } from "./cues";
import {
  CEREBELLUM, DUST, EYE, FIBERS, GYRI, HEAD_LIGHT, HEMI_GYRI, NEURONS, RIVER, SEAT_HEAD, SPIRAL, STARS,
  brainPath, clamp, eio, eo3, headPath, lerp, nz, ramp, rand, seatPath, sm, win,
} from "./geo";

// 第 06 期「意识」vibe 版（2026-12-14）：无配音，五个视角，字幕双语，音乐是霓虹兔《Vibe知识大赏》（4/4）。
// 一点光贯穿全片：睡着时暗下去，科学家在脑子里找它，佛经说七处都不是，最后它在画外看着画。画面只由时间 t 决定。
export const VIBE_FRAMES = Math.ceil(TOTAL * 30);

const W = 1920, H = 1080;
const SANS = '"Noto Sans SC"';
const SERIF = '"Noto Serif SC"';
const GARA = '"EB Garamond"';
const MONO = '"JetBrains Mono", "Noto Sans SC", monospace';
const GOLD = "217,183,122";
const PAPER = "237,228,211";
const INK = "234,234,242";
const DIM = "138,138,160";
const CYAN = "120,222,240";
const SEAL = "181,58,47";
const WARM = "255,226,180";
const TAU = Math.PI * 2;

type C2 = CanvasRenderingContext2D;

// 拍点（成片时间）
const BEATS: number[] = [];
for (let b = 1; b <= BARS.length; b++) for (let k = 0; k < 4; k++) BEATS.push(tb(b, k));
const lastBeat = (t: number) => { let lb = -1e9; for (const x of BEATS) { if (x <= t) lb = x; else break; } return lb; };
const beatPulse = (t: number, d = 0.22) => Math.exp(-(t - lastBeat(t)) / d);

// ---------- 文字小工具 ----------
const text = (ctx: C2, s: string, x: number, y: number, font: string, color: string, a = 1, align: CanvasTextAlign = "center", ls = 0) => {
  if (a <= 0.003) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, a); ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = "middle";
  (ctx as any).letterSpacing = `${ls}px`;
  ctx.fillText(s, x + (align === "center" ? ls / 2 : 0), y);
  ctx.restore();
};
const note = (ctx: C2, x: number, y: number, lines: string[], a: number, align: "left" | "right" = "left") => {
  if (a <= 0.003) return;
  ctx.save(); ctx.globalAlpha = a;
  const dir = align === "left" ? 1 : -1;
  ctx.fillStyle = `rgba(${GOLD},0.9)`; ctx.fillRect(x - (align === "left" ? 0 : 3), y - 18, 3, 36 * lines.length + 4);
  lines.forEach((l, i) => text(ctx, l, x + dir * 16, y + i * 36, `${i === 0 ? 27 : 23}px ${SANS}`, i === 0 ? "#d6dae6" : `rgb(${DIM})`, 1, align));
  ctx.restore();
};
const tag = (ctx: C2, ax: number, ay: number, dx: number, dy: number, label: string, a: number, col = GOLD, size = 26) => {
  if (a <= 0.003) return;
  const p = sm(ramp(a, 0, 0.5)), q = sm(ramp(a, 0.4, 1));
  ctx.save();
  ctx.fillStyle = `rgba(${col},${p})`; ctx.beginPath(); ctx.arc(ax, ay, 4.5, 0, TAU); ctx.fill();
  ctx.strokeStyle = `rgba(${col},${0.75 * p})`; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax + dx * p, ay + dy * p); ctx.stroke();
  text(ctx, label, ax + dx + (dx >= 0 ? 12 : -12), ay + dy, `${size}px ${SANS}`, `rgb(${col})`, q, dx >= 0 ? "left" : "right");
  ctx.restore();
};
const glowDot = (ctx: C2, x: number, y: number, r: number, a: number, col = WARM, core = "255,255,255") => {
  if (a <= 0.003) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${core},${Math.min(1, a)})`); g.addColorStop(0.22, `rgba(${col},${0.85 * Math.min(1, a)})`);
  g.addColorStop(0.5, `rgba(${col},${0.22 * a})`); g.addColorStop(1, `rgba(${col},0)`);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
};

// ---------- 纸 ----------
const paper = (ctx: C2, cx: number, cy: number, w: number, h: number, rot: number, a: number, body: (c: C2) => void, tone = PAPER) => {
  if (a <= 0.003) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, a);
  ctx.translate(cx, cy); ctx.rotate(rot);
  ctx.shadowColor = "rgba(0,0,0,0.55)"; ctx.shadowBlur = 30; ctx.shadowOffsetY = 14;
  const g = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
  g.addColorStop(0, `rgb(${tone})`); g.addColorStop(1, "rgb(218,204,178)");
  ctx.fillStyle = g; ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.shadowColor = "transparent";
  ctx.globalAlpha = Math.min(1, a) * 0.06; ctx.strokeStyle = "#6b5535"; ctx.lineWidth = 1;
  for (let k = 0; k < 22; k++) {
    const y = -h / 2 + rand(k, 801) * h;
    ctx.beginPath(); ctx.moveTo(-w / 2 + rand(k, 803) * w * 0.3, y); ctx.lineTo(w / 2 - rand(k, 805) * w * 0.3, y + (rand(k, 807) - 0.5) * 6); ctx.stroke();
  }
  ctx.globalAlpha = Math.min(1, a);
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
  const cs = [...chars];
  if (cs.length <= 3) {
    ctx.font = `700 ${size * (cs.length === 2 ? 0.36 : 0.27)}px ${SERIF}`;
    cs.forEach((c, i) => ctx.fillText(c, 0, (i - (cs.length - 1) / 2) * size * (cs.length === 2 ? 0.4 : 0.29)));
  } else {
    ctx.font = `700 ${size * 0.36}px ${SERIF}`;
    ctx.fillText(cs[0], size * 0.2, -size * 0.2); ctx.fillText(cs[1], size * 0.2, size * 0.2);
    ctx.fillText(cs[2], -size * 0.2, -size * 0.2); ctx.fillText(cs[3], -size * 0.2, size * 0.2);
  }
  ctx.restore();
};
// 红色斜印：一行字
const stamp = (ctx: C2, x: number, y: number, s: string, p: number, size = 34, rot = -0.12) => {
  if (p <= 0) return;
  const k = 1 + 0.6 * (1 - eo3(p));
  ctx.save(); ctx.globalAlpha = sm(ramp(p, 0, 0.25)) * 0.9;
  ctx.translate(x, y); ctx.rotate(rot); ctx.scale(k, k);
  ctx.font = `700 ${size}px ${SERIF}`; (ctx as any).letterSpacing = "6px";
  const w = ctx.measureText(s).width + 36, h = size + 24;
  ctx.strokeStyle = `rgb(${SEAL})`; ctx.lineWidth = 4; ctx.strokeRect(-w / 2, -h / 2, w, h);
  ctx.lineWidth = 1.5; ctx.strokeRect(-w / 2 + 6, -h / 2 + 6, w - 12, h - 12);
  ctx.fillStyle = `rgb(${SEAL})`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(s, 3, 2);
  ctx.restore();
};

// ---------- 背景 ----------
const drawBg = (ctx: C2, t: number) => {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#060814"); g.addColorStop(1, "#0b0c1c");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const tint = (s: number, e: number) => win(t, s, e, 1.2, 1.2);
  const glow = (r: number, gg: number, b: number, a: number, x = 960, y = 520) => {
    if (a <= 0) return;
    const rg = ctx.createRadialGradient(x, y, 0, x, y, 900);
    rg.addColorStop(0, `rgba(${r},${gg},${b},${0.2 * a})`); rg.addColorStop(1, `rgba(${r},${gg},${b},0)`);
    ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
  };
  const dark = win(t, S.x1 + 0.4, tb(45) + 0.1, 1.4, 0.1);
  glow(34, 30, 70, tint(-1, S.n1));
  glow(20, 50, 70, tint(S.n1 - 0.5, S.p1));
  glow(60, 24, 30, tint(S.p2, S.b1) * 0.8);
  glow(70, 52, 24, tint(S.b1 - 0.5, S.x1 + 1));
  glow(45, 35, 80, tint(tb(45) - 0.2, S.o1));
  glow(52, 44, 30, tint(S.o1 - 0.5, REF_S + 1));
  glow(22, 24, 52, 1 - 0.8 * dark);
  const starA = (0.55 + 0.45 * win(t, tb(45), S.o1, 0.3, 2)) * (1 - 0.85 * dark);
  for (const s of STARS) {
    const tw = 0.6 + 0.4 * Math.sin(t * (0.6 + s.b) + s.ph);
    ctx.fillStyle = `rgba(220,225,255,${s.b * tw * 0.55 * starA})`;
    ctx.fillRect(s.x, s.y, s.r, s.r);
  }
  for (const d of DUST) {
    const x = ((d.x + d.vx * t) % (W + 200) + W + 200) % (W + 200) - 100;
    const y = ((d.y + d.vy * t) % (H + 200) + H + 200) % (H + 200) - 100;
    const rg = ctx.createRadialGradient(x, y, 0, x, y, d.r);
    rg.addColorStop(0, `rgba(200,190,255,${d.a * (1 - dark)})`); rg.addColorStop(1, "rgba(200,190,255,0)");
    ctx.fillStyle = rg; ctx.fillRect(x - d.r, y - d.r, d.r * 2, d.r * 2);
  }
};

// ---------- 侧面的脑（朝左），小脑可单独淡掉 ----------
let BRAIN_P: Path2D | null = null;
const drawBrain = (ctx: C2, cx: number, cy: number, s: number, a: number, live: number, cb = 1, edge = CYAN) => {
  if (a <= 0) return;
  if (!BRAIN_P) BRAIN_P = brainPath(1);
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
  const lw = 1 / s;
  if (cb > 0) {
    ctx.save(); ctx.translate(CEREBELLUM.x, CEREBELLUM.y); ctx.rotate(CEREBELLUM.rot);
    ctx.fillStyle = `rgba(60,72,100,${0.45 * a * cb})`; ctx.beginPath(); ctx.ellipse(0, 0, CEREBELLUM.rx, CEREBELLUM.ry, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = `rgba(150,170,200,${0.4 * a * cb})`; ctx.lineWidth = 1.5 * lw; ctx.stroke();
    for (let k = -3; k <= 3; k++) { ctx.beginPath(); ctx.ellipse(0, k * 0.04, CEREBELLUM.rx * 0.9, 0.012, 0, 0, Math.PI); ctx.stroke(); }
    ctx.restore();
  }
  ctx.fillStyle = `rgba(50,60,88,${0.5 * a})`;
  ctx.beginPath(); ctx.moveTo(0.27, 0.36); ctx.lineTo(0.43, 0.36); ctx.lineTo(0.37, 0.98); ctx.lineTo(0.25, 0.98); ctx.closePath(); ctx.fill();
  const g = ctx.createRadialGradient(-0.1, -0.3, 0, 0, 0, 1.1);
  g.addColorStop(0, `rgba(70,84,118,${0.75 * a})`); g.addColorStop(1, `rgba(34,40,64,${0.75 * a})`);
  ctx.fillStyle = g; ctx.fill(BRAIN_P);
  ctx.save(); ctx.clip(BRAIN_P);
  if (live > 0) {
    const lg = ctx.createRadialGradient(-0.1, -0.2, 0, -0.1, -0.2, 1.2);
    lg.addColorStop(0, `rgba(${CYAN},${0.35 * live * a})`); lg.addColorStop(1, `rgba(${CYAN},${0.08 * live * a})`);
    ctx.fillStyle = lg; ctx.fillRect(-1.2, -1, 2.4, 2);
  }
  const lv = Math.min(1, live);
  ctx.strokeStyle = `rgba(${lerp(150, 220, lv) | 0},${lerp(165, 245, lv) | 0},${lerp(195, 255, lv) | 0},${(0.28 + 0.3 * lv) * a})`;
  ctx.lineWidth = 1.6 * lw; ctx.lineCap = "round"; ctx.lineJoin = "round";
  for (const l of GYRI) {
    ctx.beginPath();
    l.forEach(([x, y], i) => { if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
    ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = `rgba(20,24,40,${0.75 * a})`; ctx.lineWidth = 4 * lw;
  ctx.beginPath(); ctx.moveTo(-0.45, 0.2); ctx.quadraticCurveTo(0.0, 0.05, 0.42, -0.1); ctx.stroke();
  ctx.lineWidth = 3 * lw; ctx.beginPath(); ctx.moveTo(0.08, -0.79); ctx.quadraticCurveTo(-0.1, -0.4, 0.0, 0.05); ctx.stroke();
  ctx.strokeStyle = `rgba(${edge},${(0.35 + 0.4 * lv) * a})`; ctx.lineWidth = 2.2 * lw; ctx.stroke(BRAIN_P);
  ctx.restore();
};

// ================= 片头：睡着的人 =================
const HX = 760, HY = 500, HS = 1.12;
let HEAD_P: Path2D | null = null;
const sleepAmt = (t: number) => sm(ramp(t, 2.6, 3.7)) * (1 - sm(ramp(t, S.h3 - 0.15, S.h3 + 0.2)));
const HOOK_A = (t: number) => 1 - sm(ramp(t, S.h5 + 0.2, S.h6 + 0.8));
const inHead = { x: HX + HEAD_LIGHT.x * HS, y: HY + HEAD_LIGHT.y * HS };
const hookLight = (t: number) => {
  const k = eio(ramp(t, S.h5 + 0.2, S.h6 + 0.6));
  const x = lerp(inHead.x, 960, k), y = lerp(inHead.y, 500, k) - 40 * Math.sin(Math.PI * k);
  const flash = t > S.h3 ? 0.9 * Math.exp(-(t - S.h3) / 0.35) : 0;
  const i = (1 - 0.96 * sleepAmt(t)) * sm(ramp(t, 0, 0.5)) + flash;
  return { x, y, i };
};
const eegAt = (tau: number) => {
  const s = sleepAmt(tau);
  const awake = 9 * (0.6 * Math.sin(TAU * 10.5 * tau) + 0.4 * Math.sin(TAU * 17.3 * tau + 1)) + 3 * nz(tau * 50, 3);
  const deep = 48 * Math.sin(TAU * 1.1 * tau + 0.4) + 12 * Math.sin(TAU * 2.6 * tau) + 4 * nz(tau * 30, 7);
  return lerp(awake, deep, s);
};
const drawHookGlow = (ctx: C2, t: number) => {
  if (t > S.title + 1.5) return;
  const a = HOOK_A(t) * sm(ramp(t, 0, 0.4));
  if (!HEAD_P) HEAD_P = headPath();
  const sl = sleepAmt(t);
  if (a > 0) {
    ctx.save(); ctx.translate(HX, HY); ctx.scale(HS, HS);
    const g = ctx.createLinearGradient(-200, -230, 220, 340);
    g.addColorStop(0, `rgba(44,52,88,${0.75 * a})`); g.addColorStop(1, `rgba(20,24,44,${0.75 * a})`);
    ctx.fillStyle = g; ctx.fill(HEAD_P);
    ctx.strokeStyle = `rgba(190,200,235,${0.55 * a})`; ctx.lineWidth = 2.2 / HS; ctx.stroke(HEAD_P);
    // 眼：醒着睁开，睡着闭上
    const open = 1 - sl;
    ctx.strokeStyle = `rgba(200,210,240,${0.7 * a})`; ctx.lineWidth = 2.4 / HS;
    ctx.beginPath(); ctx.moveTo(EYE.x - 16, EYE.y); ctx.quadraticCurveTo(EYE.x, EYE.y - 9 * open, EYE.x + 14, EYE.y + 1); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(EYE.x - 16, EYE.y); ctx.quadraticCurveTo(EYE.x, EYE.y + 5, EYE.x + 14, EYE.y + 1); ctx.stroke();
    ctx.restore();
    // 脑：睡着时仍有慢波在走
    const slow = sl * (0.5 + 0.5 * Math.sin(TAU * 1.1 * t + 0.4));
    ctx.save(); ctx.translate(HX - 12 * HS, HY - 80 * HS); ctx.scale(-1, 1);
    drawBrain(ctx, 0, 0, 158 * HS, a * 0.9, (1 - sl) * 0.35 + 0.75 * slow, 0.6);
    ctx.restore();
  }
  // 那一点光
  const L = hookLight(t);
  const la = L.i * (t < S.title ? 1 : 0);
  if (la > 0) glowDot(ctx, L.x, L.y, 90 + 30 * Math.min(1, la), la);
  if (t > S.h3 && t < S.h3 + 1.2) {
    const u = ramp(t, S.h3, S.h3 + 1.2);
    ctx.strokeStyle = `rgba(${WARM},${0.7 * (1 - u) * a})`; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(L.x, L.y, 30 + 240 * eo3(u), 0, TAU); ctx.stroke();
  }
  // 它去了哪里：一圈圈找
  for (let k = 0; k < 3; k++) {
    const u = ramp(t, S.h4 + 0.1 + k * 0.5, S.h4 + 1.5 + k * 0.5);
    if (u <= 0 || u >= 1) continue;
    ctx.strokeStyle = `rgba(${GOLD},${0.6 * (1 - u) * a})`; ctx.lineWidth = 2; ctx.setLineDash([6, 8]);
    ctx.beginPath(); ctx.arc(L.x, L.y, 40 + 300 * eo3(u), 0, TAU); ctx.stroke(); ctx.setLineDash([]);
  }
  // 脑电（示意）
  const ea = win(t, 0.3, S.h4 + 1.2, 0.6, 0.8);
  if (ea > 0) {
    const x0 = 1260, x1 = 1800, y0 = 520;
    ctx.save(); ctx.globalAlpha = ea;
    ctx.strokeStyle = "rgba(120,140,170,0.2)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y0); ctx.stroke();
    ctx.strokeStyle = `rgba(${CYAN},0.9)`; ctx.lineWidth = 2; ctx.beginPath();
    for (let x = x0; x <= x1; x += 1.5) {
      const tau = t - 3 + ((x - x0) / (x1 - x0)) * 3;
      const y = y0 + eegAt(tau);
      if (x === x0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  }
};
const clockMin = (t: number) => {
  if (t < 2.6) return 40 + t * 4.2;
  if (t < S.h3 - 0.15) return lerp(51, 460, eio(ramp(t, 2.6, S.h3 - 0.15)));
  if (t < S.h3) return lerp(460, 478, ramp(t, S.h3 - 0.15, S.h3));
  return 478 + (t - S.h3) * 1.2;
};
const drawHookPaper = (ctx: C2, t: number) => {
  const ca = win(t, 0.2, S.h4 + 1.0, 0.4, 0.7);
  if (ca > 0) {
    const m = clockMin(t);
    const hh = (23 + Math.floor(m / 60)) % 24, mm = Math.floor(m % 60);
    text(ctx, `${hh.toString().padStart(2, "0")}:${mm.toString().padStart(2, "0")}`, 960, 100, `500 64px ${MONO}`, `rgb(${GOLD})`, ca, "center", 4);
    const st = t < 2.9 ? "清醒" : t < S.h3 - 0.1 ? "深睡 · 无梦" : "醒来";
    text(ctx, st, 960, 152, `26px ${SANS}`, `rgb(${DIM})`, ca, "center", 6);
  }
  const ea = win(t, 0.3, S.h4 + 1.2, 0.6, 0.8);
  text(ctx, "脑电（示意）", 1260, 400, `24px ${SANS}`, `rgb(${DIM})`, ea, "left", 2);
  const sl = sleepAmt(t);
  text(ctx, "快而碎：清醒", 1800, 400, `24px ${SANS}`, `rgb(${CYAN})`, ea * (1 - sl), "right", 2);
  text(ctx, "慢而大：深睡", 1800, 400, `24px ${SANS}`, `rgb(${CYAN})`, ea * sl, "right", 2);
  tag(ctx, HX - 40, HY - 205, -150, -50, "大脑还在工作", win(t, 3.9, S.h3 - 0.1, 0.5, 0.3) * HOOK_A(t), CYAN, 24);
  const qa = win(t, S.h4 + 0.3, S.h5 + 0.3, 0.4, 0.5);
  const L = hookLight(t);
  text(ctx, "?", L.x + 120, L.y - 90, `500 70px ${GARA}`, `rgb(${GOLD})`, qa * (0.75 + 0.25 * Math.sin(t * 4)));
};

// ================= 标题卡 =================
const drawTitleCard = (ctx: C2, t: number) => {
  const t5 = S.title;
  const alpha = win(t, t5 - 0.6, tb(11, 0.6), 0.3, 0.9);
  if (alpha <= 0) return;
  const rev = ramp(t, t5, t5 + 1.1);
  const L = 725, R = 1195, TY = 420;
  let px: number, py: number, pa = 1;
  if (t < t5) { const k = sm(ramp(t, t5 - 0.6, t5)); px = lerp(960, L, k); py = lerp(500, TY, k); }
  else if (rev < 1) { px = lerp(L, R, sm(rev)); py = TY; }
  else { const k = ramp(t, t5 + 1.1, t5 + 1.8); px = R + 400 * k * k; py = TY - 120 * k * k; pa = 1 - k; }
  if (pa > 0) glowDot(ctx, px, py, 46, alpha * pa, "255,232,196");
  text(ctx, "概念 · 02      CONCEPT  No.02", 960, 285, `500 22px ${SANS}`, `rgb(${GOLD})`, alpha * sm(ramp(t, t5 + 0.3, t5 + 1.0)) * 0.85, "center", 6);
  if (rev > 0) drawTitle(ctx, { x: 960, y: TY, reveal: sm(rev) * 1.02, sweep: rev < 1 ? sm(rev) : null, alpha, text: "意识", size: 210, spacing: 60 });
  drawSubtitle(ctx, "它到底在哪里？", 960, 565, 44, alpha * sm(ramp(t, t5 + 1.2, t5 + 1.9)), "220, 205, 180", 10);
  text(ctx, "Consciousness: where is it, really?", 960, 625, `italic 32px ${GARA}`, `rgb(${DIM})`, alpha * sm(ramp(t, t5 + 1.6, t5 + 2.3)), "center", 1);
};

// ================= 视角一 · 脑科学：一场赌 =================
const yearAt = (t: number) => (t < S.n4 ? 1998 : t < S.n14 ? lerp(1998, 2021, (t - S.n4) / (S.n14 - S.n4)) : lerp(2021, 2023, eo3(ramp(t, S.n14, S.n14 + 0.9))));
const drawTimeline = (ctx: C2, t: number) => {
  const a = win(t, S.n1 + 0.4, S.n15 + 0.3, 0.6, 0.6);
  if (a <= 0) return;
  const bw = clamp(1 - sm(ramp(t, S.n4 - 0.3, S.n4 + 0.5)) + sm(ramp(t, S.n14 - 0.3, S.n14 + 0.4)));
  const y = lerp(172, 214, bw), x0 = lerp(700, 560, bw), x1 = lerp(1220, 1360, bw);
  const grow = eo3(ramp(t, S.n1 + 0.4, S.n1 + 1.4));
  ctx.save(); ctx.globalAlpha = a;
  ctx.strokeStyle = `rgba(${DIM},0.6)`; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(lerp(x0, x1, grow), y); ctx.stroke();
  for (let yr = 1998; yr <= 2023; yr++) {
    const x = lerp(x0, x1, (yr - 1998) / 25);
    if (x > lerp(x0, x1, grow) + 1) continue;
    const big = (yr - 1998) % 5 === 0;
    ctx.strokeStyle = `rgba(${DIM},${big ? 0.8 : 0.4})`; ctx.lineWidth = big ? 2 : 1;
    ctx.beginPath(); ctx.moveTo(x, y - (big ? 9 : 5)); ctx.lineTo(x, y + (big ? 9 : 5)); ctx.stroke();
    if (big || yr === 2023) text(ctx, `${yr}`, x, y + 30, `${Math.round(lerp(17, 20, bw))}px ${MONO}`, `rgb(${DIM})`, bw * (yr === 2023 || yr === 1998 ? 1 : 0.8) + (1 - bw) * (yr === 1998 || yr === 2023 ? 0.9 : 0));
  }
  const yr = yearAt(t);
  const mx = lerp(x0, x1, (yr - 1998) / 25);
  ctx.fillStyle = `rgb(${GOLD})`; ctx.beginPath(); ctx.arc(mx, y, 7, 0, TAU); ctx.fill();
  ctx.strokeStyle = `rgba(${GOLD},0.9)`; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(mx, y); ctx.stroke();
  ctx.restore();
  text(ctx, "赌约", x0 - 22, y + 1, `20px ${SANS}`, `rgb(${GOLD})`, a * (1 - bw), "right", 3);
  text(ctx, "1998 · 德国不来梅 · 意识科学年会", x0, y - 30, `22px ${SANS}`, `rgb(${DIM})`, a * win(t, S.n1 + 0.8, S.n4 - 0.2, 0.5, 0.4), "left", 1);
  text(ctx, "2023 · 纽约 · 意识科学年会", x1, y - 30, `22px ${SANS}`, `rgb(${DIM})`, a * win(t, S.n14 + 0.6, S.n15, 0.5, 0.4), "right", 1);
};
const betCard = (ctx: C2, x: number, y: number, rot: number, a: number, name: string, zh: string, bet: string, betA: number) => {
  paper(ctx, x, y, 440, 280, rot, a, (c) => {
    c.strokeStyle = "rgba(110,85,55,0.45)"; c.lineWidth = 1.5; c.strokeRect(-204, -124, 408, 248);
    text(c, name, 0, -70, `500 42px ${GARA}`, "#2c2116", 1, "center", 1);
    text(c, zh, 0, -20, `26px ${SANS}`, "#5a4630", 1, "center", 2);
    c.strokeStyle = "rgba(110,85,55,0.35)"; c.beginPath(); c.moveTo(-150, 14); c.lineTo(150, 14); c.stroke();
    text(c, bet, 0, 66, `700 34px ${SERIF}`, "#3a2717", betA, "center", 3);
  });
};
const crate = (ctx: C2, x: number, y: number, a: number, rot = 0) => {
  if (a <= 0.003) return;
  ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.rotate(rot);
  // 瓶颈
  for (let k = 0; k < 3; k++) {
    const bx = -50 + k * 50;
    ctx.fillStyle = "#1e3a2c"; ctx.fillRect(bx - 11, -100, 22, 50);
    ctx.fillStyle = `rgb(${GOLD})`; ctx.fillRect(bx - 12, -110, 24, 22);
  }
  ctx.shadowColor = "rgba(0,0,0,0.5)"; ctx.shadowBlur = 20; ctx.shadowOffsetY = 10;
  const g = ctx.createLinearGradient(0, -60, 0, 60);
  g.addColorStop(0, "#9a6d42"); g.addColorStop(1, "#6e4a2a");
  ctx.fillStyle = g; ctx.fillRect(-110, -60, 220, 120);
  ctx.shadowColor = "transparent";
  ctx.strokeStyle = "rgba(40,24,10,0.6)"; ctx.lineWidth = 2;
  for (let k = 1; k < 3; k++) { ctx.beginPath(); ctx.moveTo(-110, -60 + k * 40); ctx.lineTo(110, -60 + k * 40); ctx.stroke(); }
  ctx.strokeRect(-110, -60, 220, 120);
  ctx.fillStyle = "rgba(30,18,8,0.7)"; ctx.font = `500 22px ${GARA}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText("VIN  ·  1998", 0, 2);
  ctx.restore();
};
const drawBetPaper = (ctx: C2, t: number) => {
  // 1998：两张名片和一箱酒
  const a1 = win(t, S.n1 - 0.1, S.n4 + 0.3, 0.4, 0.6);
  const a2 = win(t, S.n14 - 0.2, S.n15 + 0.3, 0.4, 0.5);
  const a = Math.max(a1, a2);
  if (a > 0) {
    const inL = t < S.n4 + 1 ? eo3(ramp(t, S.n1, S.n1 + 0.7)) : eo3(ramp(t, S.n14 - 0.2, S.n14 + 0.4));
    const inR = t < S.n4 + 1 ? eo3(ramp(t, S.n1 + 0.25, S.n1 + 0.95)) : eo3(ramp(t, S.n14 - 0.1, S.n14 + 0.5));
    betCard(ctx, 560 - 300 * (1 - inL), 520, -0.02, a, "Christof Koch", "科赫 · 神经科学家", "赌：能找到", sm(ramp(t, S.n2 + 0.3, S.n2 + 0.8)));
    betCard(ctx, 1360 + 300 * (1 - inR), 520, 0.02, a, "David Chalmers", "查默斯 · 哲学家", "赌：找不到", sm(ramp(t, S.n2 + 1.0, S.n2 + 1.5)));
    if (t > S.n14) stamp(ctx, 668, 574, "认输", ramp(t, S.n14 + 0.9, S.n14 + 1.3), 44);
    // 酒箱：1998 落在中间，2023 滑到哲学家那边
    const drop = t < S.n4 + 1 ? ramp(t, S.n3, S.n3 + 0.45) : 1;
    const by = 640 - 260 * (1 - eo3(drop)) - 18 * Math.sin(Math.PI * ramp(t, S.n3 + 0.45, S.n3 + 0.7));
    const slide = eio(ramp(t, S.n14 + 1.4, S.n14 + 2.4));
    const cx = lerp(960, 1360, slide), cy = lerp(by, 780, slide);
    const ca = t < S.n4 + 1 ? a1 * sm(ramp(t, S.n3, S.n3 + 0.15)) : a2;
    crate(ctx, cx, cy, ca, 0.03 * Math.sin(Math.PI * slide));
  }
  // 2025：两大理论对决
  const ta = win(t, S.n15 - 0.1, S.p1 + 0.2, 0.5, 0.5);
  if (ta > 0) {
    const th = (x: number, zh: string, en: string, abbr: string, k: number) => {
      const p = eo3(ramp(t, S.n15 + k * 0.2, S.n15 + 0.6 + k * 0.2));
      paper(ctx, x, 500 + 40 * (1 - p), 520, 300, k ? 0.015 : -0.015, ta * p, (c) => {
        c.strokeStyle = "rgba(110,85,55,0.45)"; c.lineWidth = 1.5; c.strokeRect(-244, -134, 488, 268);
        text(c, abbr, 0, -78, `500 50px ${GARA}`, "#2c2116", 1, "center", 6);
        text(c, zh, 0, -12, `700 34px ${SERIF}`, "#3a2717", 1, "center", 3);
        text(c, en, 0, 36, `italic 24px ${GARA}`, "#5a4630", 1);
      });
      stamp(ctx, x + 90, 600, "部分预测落空", ramp(t, S.n15 + 1.6 + k * 0.53, S.n15 + 2.0 + k * 0.53), 28, -0.1 + k * 0.06);
    };
    th(620, "全局工作空间理论", "Global Neuronal Workspace", "GNWT", 0);
    th(1300, "整合信息理论", "Integrated Information Theory", "IIT", 1);
    text(ctx, "VS", 960, 500, `500 64px ${GARA}`, `rgb(${GOLD})`, ta * sm(ramp(t, S.n15 + 0.5, S.n15 + 0.9)), "center", 4);
    text(ctx, "256 名受试者 · fMRI / MEG / 颅内脑电 · 结果事先登记", 960, 730, `24px ${SANS}`, `rgb(${DIM})`, ta * sm(ramp(t, S.n15 + 0.9, S.n15 + 1.4)), "center", 2);
  }
};

// ================= 视角一 · 脑科学：神经元、小脑、松果体 =================
const BX = 760, BY = 500, BS = 300;
const PIN = { x: 0.3, y: 0.12 };
const BRAIN1_A = (t: number) => win(t, S.n4 - 0.2, S.n10 + 0.5, 0.6, 0.6);
const brainXf = (t: number) => {
  const k = eio(ramp(t, S.n8 - 0.2, S.n8 + 1.0));
  const z = 1 + 0.3 * k;
  const ax = lerp(BX + PIN.x * BS, 700, k), ay = lerp(BY + PIN.y * BS, 520, k);
  const s = BS * z;
  return { cx: ax - PIN.x * s, cy: ay - PIN.y * s, s };
};
const cbGone = (t: number) => sm(ramp(t, S.n6 + 0.2, S.n6 + 1.8));
const drawNeuroGlow = (ctx: C2, t: number) => {
  const a = BRAIN1_A(t);
  if (a <= 0) return;
  const { cx, cy, s } = brainXf(t);
  const dim = 1 - 0.45 * sm(ramp(t, S.n8 - 0.2, S.n8 + 0.6));
  const gone = cbGone(t);
  drawBrain(ctx, cx, cy, s, a * dim, 0.25, 1 - gone);
  // 神经元在闪
  const gold = sm(ramp(t, S.n5 + 0.2, S.n5 + 0.9));
  for (const n of NEURONS) {
    const ap = sm(ramp(t, S.n4 + n.o * 1.6, S.n4 + n.o * 1.6 + 0.3));
    if (ap <= 0) continue;
    let x = cx + n.x * s, y = cy + n.y * s, al = ap;
    if (n.cb) {
      const f0 = S.n6 + 0.2 + n.o * 1.3;
      const tau = Math.max(0, t - f0);
      y += 0.5 * 900 * tau * tau; x += (n.o - 0.5) * 60 * tau;
      al *= 1 - sm(ramp(t, f0, f0 + 0.7));
      if (al <= 0) continue;
    }
    const fire = Math.pow(0.5 + 0.5 * Math.sin(t * n.f * 5 + n.ph), 14);
    const c = n.cb ? (gold > 0 ? `${lerp(120, 240, gold) | 0},${lerp(222, 200, gold) | 0},${lerp(240, 140, gold) | 0}` : CYAN) : CYAN;
    ctx.fillStyle = `rgba(${c},${(0.35 + 0.65 * fire) * al * a * dim})`;
    const r = n.cb ? 1.7 : 2.4;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // 小脑的位置：拿掉以后只剩虚线
  if (gone > 0) {
    ctx.save(); ctx.translate(cx + CEREBELLUM.x * s, cy + CEREBELLUM.y * s); ctx.rotate(CEREBELLUM.rot);
    ctx.strokeStyle = `rgba(${GOLD},${0.7 * gone * a * dim})`; ctx.lineWidth = 2; ctx.setLineDash([7, 7]);
    ctx.beginPath(); ctx.ellipse(0, 0, CEREBELLUM.rx * s, CEREBELLUM.ry * s, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    ctx.restore();
  }
  // 意识那一点光：小脑没了，它还在
  const la = win(t, S.n7 - 0.2, S.n8 + 0.3, 0.6, 0.6) * a;
  if (la > 0) glowDot(ctx, cx - 0.15 * s, cy - 0.3 * s, 70 + 12 * beatPulse(t), la);
  // 松果体
  const pa = win(t, S.n8 + 0.2, S.n10 + 0.3, 0.5, 0.6) * a;
  if (pa > 0) {
    const px = cx + PIN.x * s, py = cy + PIN.y * s;
    const moon = sm(ramp(t, S.n9 + 0.2, S.n9 + 0.9));
    const col = moon > 0 ? `${lerp(240, 170, moon) | 0},${lerp(200, 200, moon) | 0},${lerp(130, 255, moon) | 0}` : "240,200,130";
    glowDot(ctx, px, py, 50 + 10 * beatPulse(t), pa * 0.8, col);
    ctx.save(); ctx.translate(px, py); ctx.rotate(-0.5);
    ctx.fillStyle = `rgba(${col},${pa})`; ctx.beginPath(); ctx.ellipse(0, 0, 10, 15, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = `rgba(80,60,30,${0.6 * pa})`; ctx.lineWidth = 1.2;
    for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(-9, k * 5); ctx.lineTo(9, k * 5 + 3); ctx.stroke(); }
    ctx.restore();
  }
};
const NEURON_N = (t: number) => Math.round(860 * eo3(ramp(t, S.n4 + 0.1, S.n4 + 1.8)));
const drawNeuroPaper = (ctx: C2, t: number) => {
  const a = BRAIN1_A(t);
  if (a <= 0) return;
  // 860 亿
  const ca = a * win(t, S.n4 + 0.1, S.n6 + 0.2, 0.4, 0.5);
  text(ctx, `${NEURON_N(t)} 亿`, 1520, 330, `500 76px ${MONO}`, `rgb(${CYAN})`, ca, "center", 2);
  text(ctx, "大脑里的神经元（约）", 1520, 395, `24px ${SANS}`, `rgb(${DIM})`, ca, "center", 3);
  // 比例条
  const ba = a * win(t, S.n5 + 0.1, S.n6 + 0.2, 0.5, 0.5);
  if (ba > 0) {
    const x0 = 1260, x1 = 1780, y = 500, h = 34;
    const g = eo3(ramp(t, S.n5 + 0.1, S.n5 + 1.0));
    const segs: [number, string, string][] = [[16.3, CYAN, "大脑皮层 约 160 亿"], [69, "240,200,140", "小脑 约 690 亿 · 八成"], [0.7, DIM, ""]];
    let x = x0;
    ctx.save(); ctx.globalAlpha = ba;
    for (const [v, c] of segs) {
      const w = ((x1 - x0) * v) / 86 * g;
      ctx.fillStyle = `rgba(${c},0.85)`; ctx.fillRect(x, y - h / 2, Math.max(0, w - 3), h);
      x += w;
    }
    ctx.restore();
    text(ctx, segs[0][2], x0, y + 50, `22px ${SANS}`, `rgb(${CYAN})`, ba * sm(ramp(t, S.n5 + 0.6, S.n5 + 1.1)), "left");
    text(ctx, segs[1][2], x1, y + 50, `500 26px ${SANS}`, "rgb(240,200,140)", ba * sm(ramp(t, S.n5 + 0.8, S.n5 + 1.3)), "right");
    tag(ctx, BX + CEREBELLUM.x * BS + 40, BY + CEREBELLUM.y * BS + 30, 120, 70, "小脑", ba, "240,200,140", 26);
  }
  // 2014 · 济南
  const ka = a * win(t, S.n6 + 0.1, S.n8 + 0.2, 0.5, 0.6);
  paper(ctx, 1500, 500, 520, 330, 0.015, ka, (c) => {
    c.strokeStyle = "rgba(110,85,55,0.45)"; c.lineWidth = 1.5; c.strokeRect(-244, -149, 488, 298);
    text(c, "2014 · 济南", 0, -100, `700 40px ${SERIF}`, "#2c2116", 1, "center", 4);
    text(c, "24 岁女子 · 天生没有小脑", 0, -42, `28px ${SANS}`, "#3a2717", 1, "center", 2);
    const l = (s: string, y: number, k: number, col = "#5a4630") => text(c, s, -170, y, `26px ${SANS}`, col, sm(ramp(t, S.n7 + k * 0.4, S.n7 + 0.4 + k * 0.4)), "left", 1);
    l("·  走路不稳", 22, 0);
    l("·  六岁才能把话说清楚", 66, 1);
    l("·  意识：清清楚楚", 110, 2, "#8a5a14");
  });
  tag(ctx, BX + CEREBELLUM.x * BS, BY + CEREBELLUM.y * BS + 70, 0, 80, "空的", a * win(t, S.n6 + 1.4, S.n8, 0.5, 0.5), GOLD, 24);
  // 笛卡尔
  const da = a * win(t, S.n8 + 0.2, S.n9 + 0.4, 0.5, 0.6);
  paper(ctx, 1440, 480, 600, 340, -0.012, da, (c) => {
    c.strokeStyle = "rgba(110,85,55,0.45)"; c.lineWidth = 1.5; c.strokeRect(-284, -154, 568, 308);
    text(c, "René Descartes", 0, -105, `500 30px ${GARA}`, "#5a4630", 1, "center", 3);
    text(c, "Les Passions de l'âme", 0, -48, `italic 46px ${GARA}`, "#2c2116", 1);
    text(c, "《论灵魂的激情》 · 1649", 0, 16, `28px ${SANS}`, "#3a2717", 1, "center", 2);
    text(c, "第 31–32 条：这颗小腺体，是灵魂的主座", 0, 74, `22px ${SANS}`, "#5a4630", 1, "center", 1);
    seal(c, 236, -112, 70, "灵魂之座", ramp(t, S.n8 + 1.0, S.n8 + 1.5));
  });
  const { cx, cy, s } = brainXf(t);
  tag(ctx, cx + PIN.x * s, cy + PIN.y * s - 16, -40, -150, "松果体", a * win(t, S.n8 + 0.4, S.n10 + 0.2, 0.5, 0.5), GOLD, 26);
  // 褪黑素的一天
  const ma = a * win(t, S.n9 + 0.2, S.n10 + 0.4, 0.5, 0.6);
  if (ma > 0) {
    const x0 = 1180, x1 = 1780, y0 = 640, hh = 260;
    const mel = (h: number) => 0.05 + 0.95 * Math.exp(-Math.pow((h - 15) / 2.6, 2));
    const grow = eo3(ramp(t, S.n9 + 0.3, S.n9 + 1.6));
    ctx.save(); ctx.globalAlpha = ma;
    // 夜里那一段的底色
    const nx0 = lerp(x0, x1, 9 / 24), nx1 = lerp(x0, x1, 19 / 24);
    ctx.fillStyle = "rgba(60,70,140,0.25)"; ctx.fillRect(nx0, y0 - hh, nx1 - nx0, hh);
    ctx.strokeStyle = `rgba(${DIM},0.6)`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y0); ctx.stroke();
    ctx.strokeStyle = "rgba(170,200,255,0.95)"; ctx.lineWidth = 3; ctx.beginPath();
    for (let k = 0; k <= 96 * grow; k++) {
      const h = (k / 96) * 24;
      const x = lerp(x0, x1, h / 24), y = y0 - mel(h) * (hh - 30);
      if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    // 月亮
    const mx = lerp(x0, x1, 15 / 24), my = y0 - hh - 4;
    ctx.fillStyle = "rgba(220,230,255,0.9)"; ctx.beginPath(); ctx.arc(mx, my, 16, 0, TAU); ctx.fill();
    ctx.fillStyle = "rgba(12,14,30,1)"; ctx.beginPath(); ctx.arc(mx + 7, my - 5, 14, 0, TAU); ctx.fill();
    ctx.restore();
    ["12:00", "18:00", "0:00", "6:00", "12:00"].forEach((l, i) => text(ctx, l, lerp(x0, x1, i / 4), y0 + 26, `18px ${MONO}`, `rgb(${DIM})`, ma));
    text(ctx, "褪黑素 · 一天里的分泌（示意）", x0, y0 - hh - 46, `24px ${SANS}`, "#d6dae6", ma, "left", 2);
    text(ctx, "天一黑，它就多起来", lerp(x0, x1, 15 / 24) + 30, y0 - hh + 40, `22px ${SANS}`, "rgb(170,200,255)", ma * sm(ramp(t, S.n9 + 1.2, S.n9 + 1.7)), "left");
  }
};

// ================= 视角一 · 裂脑 =================
const SPLIT_A = (t: number) => win(t, S.n10 - 0.1, S.n14 + 0.2, 0.7, 0.6);
const HM = { y: 645, dx: 215, rx: 178, ry: 190 };
const CUT_T = () => S.n10 + 0.9;
const cutY = (t: number) => lerp(HM.y - 230, HM.y + 230, eio(ramp(t, CUT_T(), CUT_T() + 0.9)));
const drawHemi = (ctx: C2, cx: number, a: number) => {
  ctx.save(); ctx.translate(cx, HM.y);
  const p = new Path2D(); p.ellipse(0, 0, HM.rx, HM.ry, 0, 0, TAU);
  const g = ctx.createRadialGradient(0, -40, 0, 0, 0, HM.ry * 1.1);
  g.addColorStop(0, `rgba(70,84,118,${0.75 * a})`); g.addColorStop(1, `rgba(34,40,64,${0.75 * a})`);
  ctx.fillStyle = g; ctx.fill(p);
  ctx.save(); ctx.clip(p);
  ctx.strokeStyle = `rgba(170,190,225,${0.38 * a})`; ctx.lineWidth = 1.8; ctx.lineCap = "round";
  for (const l of HEMI_GYRI) {
    ctx.beginPath();
    l.forEach(([x, y], i) => { if (i === 0) ctx.moveTo(x * HM.rx, y * HM.ry); else ctx.lineTo(x * HM.rx, y * HM.ry); });
    ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = `rgba(${CYAN},${0.55 * a})`; ctx.lineWidth = 2.4; ctx.stroke(p);
  ctx.restore();
};
const drawSplitGlow = (ctx: C2, t: number) => {
  const a = SPLIT_A(t);
  if (a <= 0) return;
  // 胼胝体：连着左右脑的纤维，一刀切开（先画纤维，再画左右脑盖住两头）
  const cy = cutY(t);
  for (const f of FIBERS) {
    const y = HM.y + f.y * 160;
    const cut = t > CUT_T() && y < cy;
    const back = cut ? eo3(ramp(t, CUT_T() + ((y - (HM.y - 230)) / 460) * 0.9, CUT_T() + ((y - (HM.y - 230)) / 460) * 0.9 + 0.5)) : 0;
    const al = (0.75 - 0.5 * back) * a;
    ctx.strokeStyle = `rgba(${CYAN},${al})`; ctx.lineWidth = 2;
    const gap = 36 * back;
    ctx.beginPath(); ctx.moveTo(960 - 95, y); ctx.quadraticCurveTo(960 - 50, y + f.bow * 80, 960 - 3 - gap, y + f.bow * 30); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(960 + 95, y); ctx.quadraticCurveTo(960 + 50, y + f.bow * 80, 960 + 3 + gap, y + f.bow * 30); ctx.stroke();
  }
  drawHemi(ctx, 960 - HM.dx, a);
  drawHemi(ctx, 960 + HM.dx, a);
  if (t > CUT_T() - 0.1 && t < CUT_T() + 1.4) {
    const fa = win(t, CUT_T() - 0.1, CUT_T() + 1.4, 0.1, 0.4);
    ctx.strokeStyle = `rgba(255,120,100,${0.95 * fa * a})`; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(960, HM.y - 215); ctx.lineTo(960, cy); ctx.stroke();
    glowDot(ctx, 960, cy, 24, fa * a, "255,140,120");
  }
  // 只给右脑看：从屏幕左半边，交叉到右脑
  const pa = win(t, S.n11 + 0.4, S.n13 + 0.2, 0.3, 0.5) * a;
  if (pa > 0) {
    const pr = eo3(ramp(t, S.n11 + 0.4, S.n11 + 1.1));
    const pts: [number, number][] = [[850, 290], [960, 420], [960 + HM.dx - 10, HM.y - 40]];
    ctx.strokeStyle = `rgba(${GOLD},${0.9 * pa})`; ctx.lineWidth = 3; ctx.setLineDash([10, 8]); ctx.lineDashOffset = -t * 40;
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    const L1 = Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]), L2 = Math.hypot(pts[2][0] - pts[1][0], pts[2][1] - pts[1][1]);
    const d = pr * (L1 + L2);
    if (d <= L1) ctx.lineTo(lerp(pts[0][0], pts[1][0], d / L1), lerp(pts[0][1], pts[1][1], d / L1));
    else { ctx.lineTo(pts[1][0], pts[1][1]); ctx.lineTo(lerp(pts[1][0], pts[2][0], (d - L1) / L2), lerp(pts[1][1], pts[2][1], (d - L1) / L2)); }
    ctx.stroke(); ctx.setLineDash([]);
  }
  // 左手：右脑管左手，摸出钥匙
  const ha = win(t, S.n12 - 0.1, S.n13 + 0.3, 0.3, 0.5) * a;
  if (ha > 0) {
    const pr = eo3(ramp(t, S.n12, S.n12 + 0.6));
    const x0 = 960 + HM.dx - 30, y0 = HM.y + 120, x1 = 340, y1 = 760;
    ctx.strokeStyle = `rgba(${GOLD},${0.85 * ha})`; ctx.lineWidth = 3; ctx.setLineDash([10, 8]); ctx.lineDashOffset = -t * 40;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(960, 860, lerp(x0, x1, pr), lerp(y0, y1, pr) + (1 - pr) * 60); ctx.stroke(); ctx.setLineDash([]);
  }
  // 物件：钥匙、杯子、笔、球
  const oa = win(t, S.n11 + 1.6, S.n13 + 0.3, 0.5, 0.5) * a;
  if (oa > 0) {
    const lift = eo3(ramp(t, S.n12 + 0.6, S.n12 + 1.1));
    const items = [250, 340, 430, 520];
    items.forEach((x, k) => {
      const y = 790 - (k === 1 ? 40 * lift : 0);
      const key = k === 1;
      ctx.strokeStyle = key && lift > 0 ? `rgba(${GOLD},${oa})` : `rgba(180,190,215,${0.7 * oa})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      if (k === 0) { ctx.moveTo(x - 18, y - 22); ctx.lineTo(x + 18, y - 22); ctx.lineTo(x + 14, y + 20); ctx.lineTo(x - 14, y + 20); ctx.closePath(); ctx.moveTo(x + 18, y - 10); ctx.arc(x + 18, y, 10, -Math.PI / 2, Math.PI / 2); }
      else if (k === 1) { ctx.arc(x - 14, y, 12, 0, TAU); ctx.moveTo(x - 2, y); ctx.lineTo(x + 26, y); ctx.moveTo(x + 18, y); ctx.lineTo(x + 18, y + 10); ctx.moveTo(x + 26, y); ctx.lineTo(x + 26, y + 8); }
      else if (k === 2) { ctx.moveTo(x - 26, y + 14); ctx.lineTo(x + 22, y - 18); ctx.moveTo(x + 22, y - 18); ctx.lineTo(x + 28, y - 22); }
      else { ctx.arc(x, y, 18, 0, TAU); }
      ctx.stroke();
      if (key && lift > 0) glowDot(ctx, x, y, 50, lift * oa * 0.8, "255,220,150");
    });
  }
  // 两个人？
  const la = win(t, S.n13 + 0.1, S.n14 + 0.2, 0.5, 0.5) * a;
  if (la > 0) {
    glowDot(ctx, 960 - HM.dx, HM.y, 70 + 10 * beatPulse(t), la);
    glowDot(ctx, 960 + HM.dx, HM.y, 70 + 10 * beatPulse(t + 0.27), la);
  }
};
const drawSplitPaper = (ctx: C2, t: number) => {
  const a = SPLIT_A(t);
  if (a <= 0) return;
  text(ctx, "左脑", 960 - HM.dx, HM.y - HM.ry - 46, `500 28px ${SANS}`, "#d6dae6", a, "center", 4);
  text(ctx, "右脑", 960 + HM.dx, HM.y - HM.ry - 46, `500 28px ${SANS}`, "#d6dae6", a, "center", 4);
  text(ctx, "管说话", 960 - HM.dx, HM.y - HM.ry - 16, `22px ${SANS}`, `rgb(${DIM})`, a * sm(ramp(t, S.n11 + 1.0, S.n11 + 1.5)), "center", 2);
  text(ctx, "管左手", 960 + HM.dx, HM.y - HM.ry - 16, `22px ${SANS}`, `rgb(${DIM})`, a * sm(ramp(t, S.n12, S.n12 + 0.5)), "center", 2);
  const cc = win(t, S.n10 + 0.2, S.n11 + 0.2, 0.5, 0.5) * a;
  text(ctx, "胼胝体", 960, HM.y - HM.ry - 50, `500 24px ${SANS}`, `rgb(${CYAN})`, cc, "center", 3);
  text(ctx, "左右脑之间的桥", 960, HM.y - HM.ry - 20, `20px ${SANS}`, `rgb(${DIM})`, cc, "center", 2);
  // 屏幕
  const sa = win(t, S.n11 - 0.2, S.n13 + 0.2, 0.4, 0.5) * a;
  if (sa > 0) {
    ctx.save(); ctx.globalAlpha = sa;
    ctx.fillStyle = "rgba(10,12,26,0.92)"; ctx.fillRect(960 - 220, 290 - 54, 440, 108);
    ctx.strokeStyle = "rgba(170,170,235,0.5)"; ctx.lineWidth = 1.5; ctx.strokeRect(960 - 220, 290 - 54, 440, 108);
    ctx.strokeStyle = "rgba(220,220,240,0.9)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(950, 290); ctx.lineTo(970, 290); ctx.moveTo(960, 280); ctx.lineTo(960, 300); ctx.stroke();
    ctx.restore();
    const fl = win(t, S.n11 + 0.25, S.n11 + 1.6, 0.05, 0.3);
    text(ctx, "钥匙", 850, 290, `700 44px ${SERIF}`, `rgb(${GOLD})`, sa * fl, "center", 6);
    text(ctx, "屏幕：只闪在左半边", 1200, 290, `22px ${SANS}`, `rgb(${DIM})`, sa * sm(ramp(t, S.n11 + 0.4, S.n11 + 0.9)), "left", 2);
  }
  // 嘴说
  const ba = win(t, S.n11 + 1.3, S.n13 + 0.2, 0.3, 0.5) * a;
  paper(ctx, 470, 470, 290, 84, -0.03, ba, (c) => {
    text(c, "「什么也没看见。」", 0, 2, `500 30px ${SANS}`, "#2c2116", 1, "center", 1);
    c.fillStyle = "rgb(224,212,190)"; c.beginPath(); c.moveTo(110, 40); c.lineTo(150, 72); c.lineTo(70, 40); c.closePath(); c.fill();
  });
  text(ctx, "左手", 340, 846, `22px ${SANS}`, `rgb(${GOLD})`, win(t, S.n12 + 0.3, S.n13 + 0.2, 0.4, 0.4) * a, "center", 2);
  text(ctx, "?", 960, HM.y - 10, `500 96px ${GARA}`, `rgb(${GOLD})`, win(t, S.n13 + 0.3, S.n14 + 0.1, 0.4, 0.4) * a * (0.8 + 0.2 * Math.sin(t * 4)));
};

// ================= 视角二 · 哲学：困难问题 =================
const HARD_A = (t: number) => win(t, S.p1 - 0.2, S.b1 + 0.2, 0.6, 0.6);
const hardBrain = (t: number) => {
  const k = eio(ramp(t, S.p2 - 0.1, S.p2 + 0.8));
  return { x: lerp(960, 1450, k), y: lerp(520, 560, k), s: lerp(240, 175, k) };
};
const PINS: { x: number; y: number; l: string }[] = [
  { x: 0.62, y: 0.47, l: "小脑" }, { x: 0.3, y: 0.12, l: "松果体" }, { x: -0.62, y: -0.3, l: "前额叶" }, { x: 0.52, y: -0.42, l: "后部皮层" },
];
const SPX0 = 200, SPX1 = 800, SPY = 330;
const nmX = (nm: number) => lerp(SPX0, SPX1, (nm - 380) / 370);
const nmRGB = (nm: number): [number, number, number] => {
  const st: [number, [number, number, number]][] = [[380, [110, 40, 160]], [440, [60, 70, 230]], [490, [40, 180, 230]], [530, [70, 210, 90]], [580, [240, 230, 60]], [620, [250, 140, 40]], [680, [235, 40, 40]], [750, [120, 10, 10]]];
  for (let i = 0; i < st.length - 1; i++) {
    const [a0, c0] = st[i], [a1, c1] = st[i + 1];
    if (nm <= a1) { const u = (nm - a0) / (a1 - a0); return [lerp(c0[0], c1[0], u), lerp(c0[1], c1[1], u), lerp(c0[2], c1[2], u)]; }
  }
  return st[st.length - 1][1];
};
const markNm = (t: number) => lerp(540, 700, eio(ramp(t, S.p2 + 0.2, S.p2 + 1.2)));
const drawHardGlow = (ctx: C2, t: number) => {
  const a = HARD_A(t);
  if (a <= 0) return;
  const b = hardBrain(t);
  drawBrain(ctx, b.x, b.y, b.s, a, 0.35 + 0.4 * win(t, S.p2 + 2.0, S.p4 + 1, 0.4, 0.6) * (0.6 + 0.4 * Math.sin(t * 9)));
  // 光谱
  const sa = win(t, S.p2 - 0.1, S.p4 + 0.4, 0.5, 0.6) * a;
  if (sa > 0) {
    ctx.save(); ctx.globalAlpha = sa;
    for (let x = SPX0; x < SPX1; x += 2) {
      const [r, g, bb] = nmRGB(380 + ((x - SPX0) / (SPX1 - SPX0)) * 370);
      ctx.fillStyle = `rgb(${r | 0},${g | 0},${bb | 0})`; ctx.fillRect(x, SPY - 18, 2.5, 36);
    }
    ctx.restore();
    // 一束红光：波，从左走到眼睛
    const nm = markNm(t);
    const [r, g, bb] = nmRGB(nm);
    const wa = sa * sm(ramp(t, S.p2 + 1.0, S.p2 + 1.5));
    if (wa > 0) {
      const y0 = 560, xa = 240, xb = 1020, lam = 46;
      const head = lerp(xa, xb, eo3(ramp(t, S.p2 + 1.0, S.p2 + 2.0)));
      ctx.strokeStyle = `rgba(${r | 0},${g | 0},${bb | 0},${wa})`; ctx.lineWidth = 3.5;
      ctx.beginPath();
      for (let x = xa; x <= head; x += 3) { const y = y0 + 22 * Math.sin(((x - t * 300) / lam) * TAU); if (x === xa) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
      ctx.stroke();
      // 眼睛
      ctx.strokeStyle = `rgba(200,210,240,${sa})`; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(1030, 560); ctx.quadraticCurveTo(1080, 510, 1130, 560); ctx.quadraticCurveTo(1080, 610, 1030, 560); ctx.stroke();
      ctx.fillStyle = `rgba(200,210,240,${sa})`; ctx.beginPath(); ctx.arc(1084, 560, 13, 0, TAU); ctx.fill();
      // 神经信号：一串脉冲走到脑
      const na = sa * sm(ramp(t, S.p2 + 1.9, S.p2 + 2.3));
      if (na > 0) {
        ctx.strokeStyle = `rgba(${CYAN},${0.4 * na})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(1140, 560); ctx.lineTo(b.x - b.s * 0.6, b.y); ctx.stroke();
        for (let k = 0; k < 4; k++) {
          const u = ((t * 1.4 + k / 4) % 1);
          glowDot(ctx, lerp(1140, b.x - b.s * 0.6, u), lerp(560, b.y, u), 16, na, CYAN, "230,255,255");
        }
      }
    }
  }
  // 「红」看起来的样子
  const ra = win(t, S.p3 + 0.2, S.b1 + 0.2, 0.6, 0.6) * a;
  if (ra > 0) {
    const x = 1560, y = 260, R = 80 + 6 * beatPulse(t);
    const g = ctx.createRadialGradient(x, y, 0, x, y, R * 1.8);
    g.addColorStop(0, `rgba(255,110,90,${ra})`); g.addColorStop(0.45, `rgba(225,40,40,${0.85 * ra})`); g.addColorStop(1, "rgba(200,20,20,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R * 1.8, 0, TAU); ctx.fill();
  }
};
const drawHardPaper = (ctx: C2, t: number) => {
  const a = HARD_A(t);
  if (a <= 0) return;
  const b = hardBrain(t);
  // 一个个图钉：位置
  PINS.forEach((p, k) => {
    const t0 = S.p1 + 0.15 + k * 0.53;
    const pa = win(t, t0, S.p2 + 0.1, 0.25, 0.5) * a;
    if (pa <= 0) return;
    const dim = 1 - 0.6 * sm(ramp(t, S.p1 + 2.4, S.p1 + 2.9));
    const x = b.x + p.x * b.s, y = b.y + p.y * b.s - 40 * (1 - eo3(ramp(t, t0, t0 + 0.35)));
    ctx.save(); ctx.globalAlpha = pa * dim;
    ctx.fillStyle = `rgb(${GOLD})`; ctx.beginPath(); ctx.arc(x, y - 26, 11, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - 9, y - 21); ctx.lineTo(x, y); ctx.lineTo(x + 9, y - 21); ctx.closePath(); ctx.fill();
    ctx.restore();
    text(ctx, p.l, x, y - 54, `22px ${SANS}`, `rgb(${GOLD})`, pa * dim, "center", 2);
  });
  const sa = win(t, S.p2 - 0.1, S.p4 + 0.4, 0.5, 0.6) * a;
  if (sa > 0) {
    [400, 500, 600, 700].forEach((nm) => text(ctx, `${nm}`, nmX(nm), SPY + 40, `18px ${MONO}`, `rgb(${DIM})`, sa));
    text(ctx, "可见光 · 波长（纳米）", SPX0, SPY - 46, `22px ${SANS}`, `rgb(${DIM})`, sa, "left", 2);
    const nm = markNm(t), mx = nmX(nm);
    ctx.save(); ctx.globalAlpha = sa; ctx.strokeStyle = "rgba(255,255,255,0.95)"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(mx, SPY - 26); ctx.lineTo(mx, SPY + 26); ctx.stroke(); ctx.restore();
    text(ctx, `${Math.round(nm)} nm`, mx, SPY - 52, `500 30px ${MONO}`, "#ffffff", sa * sm(ramp(t, S.p2 + 0.2, S.p2 + 0.5)));
    text(ctx, "能测：波长", 620, 630, `24px ${SANS}`, "#d6dae6", sa * sm(ramp(t, S.p2 + 1.4, S.p2 + 1.9)), "center", 2);
    text(ctx, "能测：神经信号", (1140 + b.x - b.s * 0.6) / 2, 620, `24px ${SANS}`, "#d6dae6", sa * sm(ramp(t, S.p2 + 2.2, S.p2 + 2.7)), "center", 2);
  }
  const ra = win(t, S.p3 + 0.2, S.b1 + 0.2, 0.6, 0.6) * a;
  if (ra > 0) {
    ctx.save(); ctx.globalAlpha = ra; ctx.strokeStyle = `rgba(${GOLD},0.8)`; ctx.lineWidth = 2; ctx.setLineDash([3, 10]); ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(b.x, b.y - b.s * 0.85); ctx.lineTo(1540, 350); ctx.stroke(); ctx.setLineDash([]); ctx.restore();
    text(ctx, "?", 1478, 400, `500 72px ${GARA}`, `rgb(${GOLD})`, ra * sm(ramp(t, S.p3 + 0.7, S.p3 + 1.1)) * (0.8 + 0.2 * Math.sin(t * 4)));
    text(ctx, "「红」看起来的样子", 1700, 160, `24px ${SANS}`, "rgb(255,150,140)", ra * sm(ramp(t, S.p3 + 0.5, S.p3 + 1.0)), "right", 2);
    text(ctx, "测不出", 1700, 352, `24px ${SANS}`, `rgb(${DIM})`, ra * sm(ramp(t, S.p3 + 1.0, S.p3 + 1.5)), "left", 2);
  }
  const ca = win(t, S.p4 - 0.1, S.b1 + 0.2, 0.5, 0.6) * a;
  paper(ctx, 620, 470, 680, 330, -0.015, ca, (c) => {
    c.strokeStyle = "rgba(110,85,55,0.45)"; c.lineWidth = 1.5; c.strokeRect(-324, -149, 648, 298);
    text(c, "Facing Up to the Problem", 0, -84, `italic 42px ${GARA}`, "#2c2116", 1);
    text(c, "of Consciousness", 0, -34, `italic 42px ${GARA}`, "#2c2116", 1);
    text(c, "David Chalmers · 1995", 0, 30, `28px ${SANS}`, "#3a2717", 1, "center", 2);
    text(c, "Journal of Consciousness Studies 2(3)", 0, 76, `24px ${GARA}`, "#6d5638", 1, "center", 1);
    seal(c, 250, 104, 86, "困难问题", ramp(t, S.p4 + 0.8, S.p4 + 1.3));
  });
};

// ================= 视角三 · 佛经：七处征心 =================
const SUTRA_A = (t: number) => win(t, S.b1 - 0.3, tb(45) + 0.1, 0.8, 0.2);
const SEAT_X = 960, SEAT_Y = 800;
let SEAT_P: Path2D | null = null;
const SEVEN: { x: number; y: number; l: string; dx: number; dy: number }[] = [
  { x: 960, y: 570, l: "一 · 身内", dx: 150, dy: 40 },
  { x: 1420, y: 470, l: "二 · 身外", dx: 60, dy: -50 },
  { x: 980, y: 402, l: "三 · 眼睛里", dx: 150, dy: -70 },
  { x: 940, y: 402, l: "四 · 闭眼的黑暗里", dx: -150, dy: -70 },
  { x: 560, y: 560, l: "五 · 随处而生", dx: -40, dy: -60 },
  { x: 1300, y: 250, l: "六 · 中间", dx: 60, dy: -40 },
  { x: 960, y: 205, l: "七 · 无所著", dx: 120, dy: 0 },
];
const sevenT = (k: number) => (k < 4 ? S.b2 + 0.1 + k * 0.62 : S.b3 + (k - 4) * 0.27);
const crossT = (k: number) => S.b3 + 0.9 + k * 0.266;
const drawSutraGlow = (ctx: C2, t: number) => {
  const a0 = SUTRA_A(t);
  if (a0 <= 0) return;
  const fade = 1 - sm(ramp(t, S.x1 + 0.1, S.x1 + 1.8));
  const a = a0 * fade * sm(ramp(t, S.b1 - 0.3, S.b1 + 0.8));
  if (!SEAT_P) SEAT_P = seatPath();
  if (a > 0) {
    ctx.save(); ctx.translate(SEAT_X, SEAT_Y);
    const g = ctx.createLinearGradient(0, -440, 0, 0);
    g.addColorStop(0, `rgba(60,50,40,${0.7 * a})`); g.addColorStop(1, `rgba(30,26,30,${0.7 * a})`);
    ctx.fillStyle = g; ctx.fill(SEAT_P);
    ctx.beginPath(); ctx.arc(SEAT_HEAD.x, SEAT_HEAD.y, SEAT_HEAD.r, 0, TAU); ctx.fill();
    ctx.strokeStyle = `rgba(${GOLD},${0.6 * a})`; ctx.lineWidth = 2.2; ctx.stroke(SEAT_P);
    ctx.beginPath(); ctx.arc(SEAT_HEAD.x, SEAT_HEAD.y, SEAT_HEAD.r, 0, TAU); ctx.stroke();
    // 手臂和合在一起的手
    ctx.strokeStyle = `rgba(${GOLD},${0.35 * a})`; ctx.lineWidth = 2;
    for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sd * 112, -312); ctx.quadraticCurveTo(sd * 150, -170, sd * 40, -96); ctx.stroke(); }
    ctx.beginPath(); ctx.ellipse(0, -92, 44, 16, 0, 0, TAU); ctx.stroke();
    ctx.restore();
  }
  SEVEN.forEach((m, k) => {
    const ma = sm(ramp(t, sevenT(k), sevenT(k) + 0.3)) * a;
    if (ma <= 0) return;
    const crossed = sm(ramp(t, crossT(k), crossT(k) + 0.15));
    glowDot(ctx, m.x, m.y, 34, ma * (1 - 0.6 * crossed), "240,200,130");
  });
  // 七处都不是之后，只剩一点光
  const la = win(t, S.x1 + 0.5, tb(45) + 0.3, 1.2, 0.05);
  if (la > 0) glowDot(ctx, 960, 470, 60 + 14 * Math.sin(t * 2.2), la);
};
const drawSutraPaper = (ctx: C2, t: number) => {
  const a0 = SUTRA_A(t);
  if (a0 <= 0) return;
  const fade = 1 - sm(ramp(t, S.x1 + 0.1, S.x1 + 1.4));
  const a = a0 * fade;
  text(ctx, "阿难", SEAT_X, SEAT_Y + 40, `24px ${SANS}`, `rgb(${DIM})`, a * sm(ramp(t, S.b1 + 0.6, S.b1 + 1.2)), "center", 6);
  SEVEN.forEach((m, k) => {
    const ma = sm(ramp(t, sevenT(k), sevenT(k) + 0.3)) * a;
    if (ma <= 0) return;
    const crossed = ramp(t, crossT(k), crossT(k) + 0.18);
    tag(ctx, m.x, m.y, m.dx, m.dy, m.l, ma * (1 - 0.45 * sm(crossed)), GOLD, 24);
    if (crossed > 0) {
      ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = `rgb(${SEAL})`; ctx.lineWidth = 5; ctx.lineCap = "round";
      const r = 20, p1 = clamp(crossed * 2), p2 = clamp(crossed * 2 - 1);
      ctx.beginPath(); ctx.moveTo(m.x - r, m.y - r); ctx.lineTo(m.x - r + 2 * r * p1, m.y - r + 2 * r * p1); ctx.stroke();
      if (p2 > 0) { ctx.beginPath(); ctx.moveTo(m.x + r, m.y - r); ctx.lineTo(m.x + r - 2 * r * p2, m.y - r + 2 * r * p2); ctx.stroke(); }
      ctx.restore();
    }
  });
  seal(ctx, 1560, 700, 120, "无有是处", ramp(t, crossT(6) + 0.4, crossT(6) + 0.9) * fade);
};

// ================= 视角四 · 维度：灯条、画、高维球、看画的那一个 =================
const RV_A = (t: number) => win(t, tb(45) - 0.15, S.o1 + 0.2, 0.15, 0.8);
const DR = 330;
const OM0 = 1.2, OM1 = 44;
const spinT0 = () => tb(45) - 0.1, spinT1 = () => S.r2 + 0.3;
const omega = (t: number) => (t < spinT0() ? 0 : t < spinT1() ? lerp(OM0, OM1, (t - spinT0()) / (spinT1() - spinT0())) : OM1);
const theta = (t: number) => {
  const t0 = spinT0(), t1 = spinT1();
  if (t < t0) return -Math.PI / 2;
  const T = t1 - t0;
  if (t < t1) { const u = t - t0; return -Math.PI / 2 + OM0 * u + ((OM1 - OM0) * u * u) / (2 * T); }
  return -Math.PI / 2 + OM0 * T + ((OM1 - OM0) * T) / 2 + OM1 * (t - t1);
};
// 画盘的位置：先在正中，然后侧过去，最后转正变成玻璃
const discXf = (t: number) => {
  const k1 = eio(ramp(t, S.r4 - 0.1, S.r4 + 1.2));
  const k2 = eio(ramp(t, S.r9 - 0.2, S.r9 + 1.0));
  const x = lerp(lerp(960, 900, k1), 1000, k2);
  const y = lerp(lerp(470, 500, k1), 480, k2);
  const sc = lerp(lerp(1, 0.86, k1), 0.92, k2);
  const sx = lerp(lerp(1, 0.46, k1), 1, k2);
  return { x, y, sc, sx };
};
let PIC: HTMLCanvasElement | null = null;
const MTN = [0, 1, 2].map((L) => Array.from({ length: 41 }, (_, i) => -(0.55 + nz(i * 0.35 + L * 7, 31 + L)) * (150 - L * 38)));
const drawWorld = (c: C2, t: number) => {
  const R = DR;
  c.save(); c.translate(R + 10, R + 10);
  c.beginPath(); c.arc(0, 0, R, 0, TAU); c.clip();
  const g = c.createLinearGradient(0, -R, 0, R);
  g.addColorStop(0, "#141c46"); g.addColorStop(0.42, "#4a3a78"); g.addColorStop(0.56, "#e49a6c"); g.addColorStop(0.565, "#2a3a5c"); g.addColorStop(1, "#121834");
  c.fillStyle = g; c.fillRect(-R, -R, 2 * R, 2 * R);
  for (let k = 0; k < 46; k++) {
    const x = (rand(k, 1601) - 0.5) * 2 * R, y = -R + rand(k, 1603) * R * 0.9;
    c.fillStyle = `rgba(255,255,255,${0.3 + 0.5 * rand(k, 1605) * (0.6 + 0.4 * Math.sin(t * 3 + k))})`; c.fillRect(x, y, 2, 2);
  }
  // 太阳沿着弧线走：时间
  const sa = -2.5 + 0.05 * (t - tb(45));
  const sunX = Math.cos(sa) * R * 0.62, sunY = 40 + Math.sin(sa) * R * 0.62;
  const sg = c.createRadialGradient(sunX, sunY, 0, sunX, sunY, 70);
  sg.addColorStop(0, "rgba(255,245,220,1)"); sg.addColorStop(0.3, "rgba(255,200,140,0.9)"); sg.addColorStop(1, "rgba(255,160,100,0)");
  c.fillStyle = sg; c.beginPath(); c.arc(sunX, sunY, 70, 0, TAU); c.fill();
  c.strokeStyle = "rgba(255,220,170,0.25)"; c.lineWidth = 1.5; c.setLineDash([4, 8]);
  c.beginPath(); c.arc(0, 40, R * 0.62, Math.PI, TAU); c.stroke(); c.setLineDash([]);
  // 山：三层
  const cols = ["#3c3566", "#2a2850", "#1a1c3a"];
  MTN.forEach((row, L) => {
    c.fillStyle = cols[L]; c.beginPath(); c.moveTo(-R, R);
    row.forEach((h, i) => c.lineTo(-R + (i / 40) * 2 * R, 40 + h + L * 22));
    c.lineTo(R, R); c.closePath(); c.fill();
  });
  // 河
  c.fillStyle = "rgba(150,170,230,0.35)";
  c.beginPath(); c.moveTo(-10, 60); c.bezierCurveTo(40, 120, -120, 200, -60, R); c.lineTo(80, R); c.bezierCurveTo(10, 210, 120, 120, 10, 60); c.closePath(); c.fill();
  for (let k = 0; k < 14; k++) {
    const u = (k / 14 + t * 0.08) % 1;
    const y = 70 + u * (R - 70), x = lerp(0, 10, u) + 40 * Math.sin(u * 5);
    c.fillStyle = `rgba(230,240,255,${0.5 * Math.sin(Math.PI * u)})`; c.fillRect(x - 6, y, 12, 2);
  }
  // 树
  c.fillStyle = "#151528"; c.fillRect(-182, 80, 10, 60);
  c.beginPath(); c.arc(-177, 70, 34, 0, TAU); c.fill();
  // 人
  const px = 120, py = 150;
  c.fillStyle = "#f2e6d0"; c.beginPath(); c.arc(px, py - 52, 9, 0, TAU); c.fill();
  c.fillRect(px - 7, py - 42, 14, 30); c.fillRect(px - 7, py - 12, 5, 26); c.fillRect(px + 2, py - 12, 5, 26);
  // 鸟
  for (let k = 0; k < 3; k++) {
    const bx = -R + ((t * 40 + k * 90) % (2 * R)), by = -120 + k * 22 + 6 * Math.sin(t * 3 + k);
    c.strokeStyle = "rgba(20,20,40,0.8)"; c.lineWidth = 2;
    c.beginPath(); c.moveTo(bx - 8, by - 4); c.lineTo(bx, by); c.lineTo(bx + 8, by - 4); c.stroke();
  }
  c.restore();
  return { sun: { x: sunX, y: sunY }, person: { x: px, y: py - 30 }, mtn: { x: -100, y: 0 } };
};
let WORLD_PTS = { sun: { x: 0, y: 0 }, person: { x: 0, y: 0 }, mtn: { x: 0, y: 0 } };
const discToScreen = (t: number, p: { x: number; y: number }) => {
  const d = discXf(t);
  return { x: d.x + p.x * d.sc * d.sx + (-0.12 * (1 - d.sx)) * p.y * 0, y: d.y + p.y * d.sc + (0.16 * (1 - d.sx)) * p.x * d.sc };
};
let GLASS_P: Path2D | null = null;
const glassAmt = (t: number) => sm(ramp(t, S.r9 + 0.2, S.r9 + 1.2));
const darkAmt = (t: number) => sm(ramp(t, S.r11 + 0.2, S.r11 + 1.1));
const OBS = (t: number) => ({ x: 330, y: lerp(560, 480, eio(ramp(t, S.r9 - 0.2, S.r9 + 1.0))) });
const drawRevealGlow = (ctx: C2, t: number) => {
  const a = RV_A(t);
  if (a <= 0) return;
  const d = discXf(t);
  const th = theta(t), om = omega(t);
  const span = Math.min(TAU, om * 0.16);
  const picA = 1 - glassAmt(t);
  // 画（盘）
  if (picA > 0.003) {
    if (!PIC) { PIC = document.createElement("canvas"); PIC.width = 2 * DR + 20; PIC.height = 2 * DR + 20; }
    const pc = PIC.getContext("2d")!;
    pc.clearRect(0, 0, PIC.width, PIC.height);
    WORLD_PTS = drawWorld(pc, t);
    ctx.save(); ctx.translate(d.x, d.y);
    ctx.transform(d.sc * d.sx, 0.16 * (1 - d.sx) * d.sc, 0, d.sc, 0, 0);
    const full = sm(ramp(span, 5.4, TAU));
    const N = 30;
    if (full < 1) for (let k = 0; k < N; k++) {
      const a1 = th - (span * k) / N, a2 = th - (span * (k + 1)) / N;
      ctx.save(); ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, DR, a2, a1 + 0.01); ctx.closePath(); ctx.clip();
      ctx.globalAlpha = a * picA * (1 - full) * Math.pow(1 - k / N, 0.7);
      ctx.drawImage(PIC, -DR - 10, -DR - 10);
      ctx.restore();
    }
    if (full > 0) { ctx.globalAlpha = a * picA * full * (0.94 + 0.06 * Math.sin(th * 3)); ctx.drawImage(PIC, -DR - 10, -DR - 10); ctx.globalAlpha = 1; }
    // 盘边
    ctx.strokeStyle = `rgba(200,190,255,${0.35 * a * picA})`; ctx.lineWidth = 2 / d.sc; ctx.beginPath(); ctx.arc(0, 0, DR, 0, TAU); ctx.stroke();
    // 灯条
    const barA = a * picA * (1 - 0.65 * sm(ramp(t, S.r3, S.r3 + 1.2))) * (1 - 0.75 * sm(ramp(t, S.r4, S.r4 + 1.0)));
    if (barA > 0) {
      for (let gh = 3; gh >= 0; gh--) {
        const ang = th - gh * Math.min(0.12, om * 0.006);
        ctx.strokeStyle = `rgba(255,245,225,${barA * (gh === 0 ? 1 : 0.25 / gh)})`; ctx.lineWidth = (gh === 0 ? 6 : 4) / d.sc;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(ang) * DR, Math.sin(ang) * DR); ctx.stroke();
      }
      for (let k = 1; k <= 22; k++) {
        const r = (k / 22) * DR;
        ctx.fillStyle = `rgba(255,255,255,${barA})`; ctx.beginPath(); ctx.arc(Math.cos(th) * r, Math.sin(th) * r, 3.2 / d.sc, 0, TAU); ctx.fill();
      }
    }
    // 大脑 = 屏
    const bra = win(t, S.r8 + 0.2, S.r9 + 0.6, 0.6, 0.5) * a;
    if (bra > 0) drawBrain(ctx, 0, 30, 230, bra * 0.85, 0.6, 1, CYAN);
    // 在画里找：一道扫描线
    const sc = ramp(t, S.r6 + 0.1, S.r6 + 1.4);
    if (sc > 0 && sc < 1) {
      ctx.save(); ctx.beginPath(); ctx.arc(0, 0, DR, 0, TAU); ctx.clip();
      const x = lerp(-DR, DR, sc);
      const sg = ctx.createLinearGradient(x - 60, 0, x, 0);
      sg.addColorStop(0, `rgba(${GOLD},0)`); sg.addColorStop(1, `rgba(${GOLD},${0.5 * a})`);
      ctx.fillStyle = sg; ctx.fillRect(x - 60, -DR, 60, 2 * DR);
      ctx.fillStyle = `rgba(${GOLD},${0.95 * a})`; ctx.fillRect(x - 1.5, -DR, 3, 2 * DR);
      ctx.restore();
    }
    ctx.restore();
  }
  // 中心那点光（灯条的轴）
  if (t < S.r3 + 1) glowDot(ctx, d.x, d.y, 40, a * (1 - sm(ramp(t, S.r2, S.r3 + 1))));
  // 更高维的球：几个大圆一起高速转，整体在抖
  const sphA = win(t, S.r4 + 0.1, S.r9 + 0.5, 0.8, 0.8) * a;
  if (sphA > 0) {
    const SX = 1480 + 4 * nz(t * 22, 41), SY = 430 + 4 * nz(t * 22, 43), SR = 150;
    const cg = ctx.createRadialGradient(SX, SY, 0, SX, SY, SR * 1.5);
    cg.addColorStop(0, `rgba(255,250,255,${0.9 * sphA})`); cg.addColorStop(0.25, `rgba(215,195,255,${0.45 * sphA})`); cg.addColorStop(1, "rgba(190,170,255,0)");
    ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(SX, SY, SR * 1.5, 0, TAU); ctx.fill();
    for (let k = 0; k < 7; k++) {
      const ax = 0.7 + k * 0.9 + t * (1.4 + 0.35 * k), ay = k * 1.3 + t * (0.9 + 0.22 * k);
      const ca = Math.cos(ax), sa = Math.sin(ax), cb = Math.cos(ay), sb = Math.sin(ay);
      let px = 0, py = 0;
      for (let j = 0; j <= 48; j++) {
        const ph = (j / 48) * TAU;
        let x = Math.cos(ph), y = Math.sin(ph), z = 0;
        let y2 = y * ca - z * sa, z2 = y * sa + z * ca; y = y2; z = z2;
        const x2 = x * cb + z * sb; z2 = -x * sb + z * cb; x = x2; z = z2;
        const X = SX + x * SR, Y = SY + y * SR;
        if (j > 0) {
          ctx.strokeStyle = `rgba(220,205,255,${sphA * (0.25 + 0.6 * (z + 1) / 2)})`; ctx.lineWidth = 1.6 + (z + 1);
          ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(X, Y); ctx.stroke();
        }
        px = X; py = Y;
      }
    }
    // 光线：从球投到画上
    const ra = win(t, S.r4 + 0.8, S.r9 + 0.3, 0.8, 0.6) * a;
    if (ra > 0) {
      for (let k = 0; k < 9; k++) {
        const v = -0.8 + (1.6 * k) / 8;
        const tgt = discToScreen(t, { x: DR * 0.15, y: v * DR });
        ctx.strokeStyle = `rgba(215,200,255,${0.32 * ra})`; ctx.lineWidth = 2; ctx.setLineDash([16, 14]); ctx.lineDashOffset = t * 60;
        ctx.beginPath(); ctx.moveTo(SX - SR * 0.7, SY + v * SR * 0.6); ctx.lineTo(tgt.x, tgt.y); ctx.stroke(); ctx.setLineDash([]);
      }
    }
  }
  // 看画的那一个
  const oa = win(t, S.r7 + 0.1, S.o1 + 0.2, 0.6, 0.8) * a;
  if (oa > 0) {
    const o = OBS(t);
    const boost = 1 + 0.5 * sm(ramp(t, S.r12, S.r12 + 1.0));
    // 视线（只在画还在的时候）
    const va = oa * win(t, S.r7 + 0.4, S.r9 + 0.4, 0.6, 0.5);
    if (va > 0) {
      const top = discToScreen(t, { x: 0, y: -DR }), bot = discToScreen(t, { x: 0, y: DR });
      const sg = ctx.createLinearGradient(o.x, 0, top.x, 0);
      sg.addColorStop(0, `rgba(${WARM},${0.32 * va})`); sg.addColorStop(1, `rgba(${WARM},${0.06 * va})`);
      ctx.fillStyle = sg; ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.lineTo(top.x, top.y); ctx.lineTo(bot.x, bot.y); ctx.closePath(); ctx.fill();
    }
    glowDot(ctx, o.x, o.y, (70 + 10 * beatPulse(t)) * boost, oa * Math.min(1.3, boost));
  }
  // 彩色玻璃：光从左边来，透过大脑形状的玻璃，染上颜色
  const ga = glassAmt(t) * a * (1 - sm(ramp(t, S.o1 - 0.4, S.o1 + 0.3)));
  if (ga > 0) {
    if (!GLASS_P) GLASS_P = brainPath(1);
    const o = OBS(t);
    const gs = 300 * d.sc;
    const dk = darkAmt(t);
    // 入射的白光
    const ba = ga * sm(ramp(t, S.r9 + 0.6, S.r9 + 1.4));
    const wg = ctx.createLinearGradient(o.x, 0, d.x - gs * 0.6, 0);
    wg.addColorStop(0, `rgba(255,250,240,${0.45 * ba})`); wg.addColorStop(1, `rgba(255,250,240,${0.22 * ba})`);
    ctx.fillStyle = wg; ctx.beginPath(); ctx.moveTo(o.x, o.y - 10); ctx.lineTo(d.x - gs * 0.5, d.y - gs * 0.55); ctx.lineTo(d.x - gs * 0.5, d.y + gs * 0.3); ctx.lineTo(o.x, o.y + 10); ctx.closePath(); ctx.fill();
    // 出射的彩光
    const ea = ba * (1 - dk) * sm(ramp(t, S.r9 + 1.0, S.r9 + 1.8));
    if (ea > 0) {
      const hues: [number, number, number][] = [[240, 90, 90], [245, 170, 70], [230, 220, 90], [90, 210, 140], [90, 160, 240], [170, 110, 230]];
      hues.forEach((c, k) => {
        const y0 = d.y - gs * 0.5 + (k / 6) * gs * 0.8, y1 = y0 + gs * 0.8 / 6;
        const spread = 1 + 0.25 * (k - 2.5) / 2.5;
        const fg = ctx.createLinearGradient(d.x + gs * 0.5, 0, 1920, 0);
        fg.addColorStop(0, `rgba(${c[0]},${c[1]},${c[2]},${0.4 * ea})`); fg.addColorStop(1, `rgba(${c[0]},${c[1]},${c[2]},0)`);
        ctx.fillStyle = fg; ctx.beginPath();
        ctx.moveTo(d.x + gs * 0.5, y0); ctx.lineTo(1920, d.y + (y0 - d.y) * spread * 1.6); ctx.lineTo(1920, d.y + (y1 - d.y) * spread * 1.6); ctx.lineTo(d.x + gs * 0.5, y1); ctx.closePath(); ctx.fill();
      });
    }
    // 玻璃本身
    ctx.save(); ctx.translate(d.x, d.y); ctx.scale(gs, gs);
    ctx.save(); ctx.clip(GLASS_P);
    const blobs: [number, number, string][] = [[-0.6, -0.3, "240,90,90"], [-0.1, -0.55, "245,170,70"], [0.45, -0.4, "90,160,240"], [0.7, 0.05, "170,110,230"], [0.0, 0.1, "90,210,140"], [-0.55, 0.15, "230,220,90"]];
    for (const [bx, by, c] of blobs) {
      const bg = ctx.createRadialGradient(bx, by, 0, bx, by, 0.65);
      bg.addColorStop(0, `rgba(${c},${0.75 * ga * (1 - 0.9 * dk)})`); bg.addColorStop(1, `rgba(${c},0)`);
      ctx.fillStyle = bg; ctx.fillRect(-1.2, -1, 2.4, 2);
    }
    ctx.fillStyle = `rgba(4,5,12,${0.97 * dk * ga})`; ctx.fillRect(-1.2, -1, 2.4, 2);
    ctx.strokeStyle = `rgba(20,16,30,${0.9 * ga})`; ctx.lineWidth = 3 / gs;
    for (const l of GYRI) { ctx.beginPath(); l.forEach(([x, y], i) => { if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }); ctx.stroke(); }
    ctx.restore();
    ctx.strokeStyle = `rgba(230,220,255,${0.7 * ga * (1 - 0.6 * dk)})`; ctx.lineWidth = 3 / gs; ctx.stroke(GLASS_P);
    ctx.restore();
  }
};
const drawRevealPaper = (ctx: C2, t: number) => {
  const a = RV_A(t);
  if (a <= 0) return;
  // 标签：身体、时间、万物
  const ta = win(t, S.r5 + 0.1, S.r6 + 1.2, 0.4, 0.6) * a;
  if (ta > 0) {
    const off = (p: { x: number; y: number }) => discToScreen(t, p);
    const per = off(WORLD_PTS.person), sun = off(WORLD_PTS.sun), mt = off(WORLD_PTS.mtn);
    tag(ctx, per.x, per.y, 140, 40, "身体", ta * sm(ramp(t, S.r5 + 0.1, S.r5 + 0.6)), GOLD, 26);
    tag(ctx, sun.x, sun.y, -150, -60, "时间", ta * sm(ramp(t, S.r5 + 0.5, S.r5 + 1.0)), GOLD, 26);
    tag(ctx, mt.x, mt.y, -170, 70, "万物", ta * sm(ramp(t, S.r5 + 0.9, S.r5 + 1.4)), GOLD, 26);
  }
  text(ctx, "LED 旋转屏：一根灯条 + 视觉暂留", 960, 840, `22px ${SANS}`, `rgb(${DIM})`, win(t, S.r2 + 0.4, S.r3 + 1.6, 0.5, 0.5) * a, "center", 2);
  tag(ctx, 1480 + 110, 430 - 110, 70, -50, "更高维的球", win(t, S.r4 + 1.0, S.r6, 0.5, 0.5) * a, "220,205,255", 26);
  const o = OBS(t);
  tag(ctx, o.x, o.y + 40, 0, 90, "意识", win(t, S.r7 + 0.6, S.r9 - 0.1, 0.5, 0.4) * a, GOLD, 30);
  const d = discXf(t);
  tag(ctx, d.x + 40, d.y + 250, 120, 40, "大脑 = 屏", win(t, S.r8 + 0.6, S.r9 - 0.1, 0.5, 0.4) * a, CYAN, 28);
  // 詹姆斯
  const ja = win(t, S.r9 + 0.3, S.r11 + 0.4, 0.5, 0.6) * a;
  paper(ctx, 470, 735, 560, 200, -0.015, ja, (c) => {
    c.strokeStyle = "rgba(110,85,55,0.45)"; c.lineWidth = 1.5; c.strokeRect(-264, -84, 528, 168);
    text(c, "William James · Human Immortality · 1898", 0, -46, `500 26px ${GARA}`, "#2c2116", 1, "center", 1);
    text(c, "大脑的功能，也许不是「产生」，", 0, 4, `26px ${SANS}`, "#3a2717", 1, "center", 1);
    text(c, "而是「透射」", 0, 46, `700 28px ${SERIF}`, "#7a3a1a", 1, "center", 3);
  });
  const ga = glassAmt(t) * a * (1 - sm(ramp(t, S.o1 - 0.4, S.o1 + 0.2)));
  tag(ctx, o.x, o.y - 50, 0, -90, "光", win(t, S.r10 - 0.1, S.o1, 0.5, 0.5) * a, GOLD, 32);
  tag(ctx, d.x - 100, d.y - 190, -120, -70, "玻璃（大脑）", win(t, S.r10 + 0.4, S.r11 + 0.2, 0.5, 0.4) * ga, "230,220,255", 26);
  // 睡着 · 麻醉
  const sa = win(t, S.r11 + 0.4, S.o1, 0.5, 0.5) * ga;
  if (sa > 0) {
    const mx = d.x, my = d.y - 30;
    ctx.save(); ctx.globalAlpha = sa;
    ctx.fillStyle = "rgba(220,230,255,0.9)"; ctx.beginPath(); ctx.arc(mx, my - 40, 26, 0, TAU); ctx.fill();
    ctx.fillStyle = "rgba(6,7,16,1)"; ctx.beginPath(); ctx.arc(mx + 11, my - 48, 23, 0, TAU); ctx.fill();
    ctx.restore();
    text(ctx, "睡着 · 麻醉", mx, my + 30, `500 28px ${SANS}`, "rgb(200,210,240)", sa, "center", 4);
  }
};

// ================= 视角五 · 观察者：观河 =================
const RIVER_A = (t: number) => win(t, S.o1 - 0.3, S.o4 + 0.2, 0.8, 0.8);
const RY0 = 380, RY1 = 560;
const figure = (ctx: C2, x: number, base: number, h: number, a: number, crown: boolean) => {
  if (a <= 0) return;
  const hr = h * 0.11, top = base - h;
  ctx.save(); ctx.globalAlpha = a;
  const g = ctx.createLinearGradient(0, top, 0, base);
  g.addColorStop(0, "rgba(58,52,74,1)"); g.addColorStop(1, "rgba(22,20,32,1)");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, top + hr, hr, 0, TAU); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - hr * 0.6, top + hr * 1.9); ctx.quadraticCurveTo(x - hr * 2.6, top + hr * 2.2, x - hr * 2.4, top + hr * 4.5);
  ctx.lineTo(x - hr * 2.8, base); ctx.lineTo(x + hr * 2.8, base); ctx.lineTo(x + hr * 2.4, top + hr * 4.5);
  ctx.quadraticCurveTo(x + hr * 2.6, top + hr * 2.2, x + hr * 0.6, top + hr * 1.9); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = `rgba(${GOLD},0.45)`; ctx.lineWidth = 2; ctx.stroke();
  ctx.strokeStyle = `rgba(${GOLD},0.55)`;
  ctx.beginPath(); ctx.arc(x, top + hr, hr, 0, TAU); ctx.stroke();
  if (crown) {
    ctx.fillStyle = `rgba(${GOLD},0.85)`; ctx.beginPath();
    ctx.moveTo(x - hr * 0.8, top + hr * 0.2); ctx.lineTo(x - hr * 0.8, top - hr * 0.5); ctx.lineTo(x - hr * 0.3, top - hr * 0.1);
    ctx.lineTo(x, top - hr * 0.7); ctx.lineTo(x + hr * 0.3, top - hr * 0.1); ctx.lineTo(x + hr * 0.8, top - hr * 0.5); ctx.lineTo(x + hr * 0.8, top + hr * 0.2); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
};
const KING = { x: 800, base: 900, h: 300 }, CHILD = { x: 1110, base: 900, h: 165 };
const SUN_X = 1480;
const drawRiverGlow = (ctx: C2, t: number) => {
  const a = RIVER_A(t);
  if (a <= 0) return;
  const q = 1 - 0.8 * win(t, S.q1 - 0.1, S.o4, 0.6, 0.6);
  ctx.save(); ctx.globalAlpha = a * q;
  // 天边的余晖、落日
  const sky = ctx.createLinearGradient(0, 140, 0, RY0);
  sky.addColorStop(0, "rgba(60,40,80,0)"); sky.addColorStop(1, "rgba(170,100,80,0.42)");
  ctx.fillStyle = sky; ctx.fillRect(0, 140, W, RY0 - 140);
  ctx.restore();
  glowDot(ctx, SUN_X, RY0 - 26, 120, a * q * 0.9, "255,170,110", "255,236,200");
  ctx.save(); ctx.globalAlpha = a * q;
  // 对岸：树和塔的剪影
  ctx.fillStyle = "rgb(12,12,22)";
  ctx.beginPath(); ctx.moveTo(0, RY0 + 2);
  for (let x = 0; x <= W; x += 12) {
    let h = 16 + 34 * (0.5 + nz(x * 0.012, 51)) + 14 * (0.5 + nz(x * 0.05, 53));
    const sp = Math.abs(x - 560), sp2 = Math.abs(x - 1210);
    if (sp < 40) h += 70 * (1 - sp / 40); if (sp2 < 28) h += 50 * (1 - sp2 / 28);
    ctx.lineTo(x, RY0 + 2 - h);
  }
  ctx.lineTo(W, RY0 + 2); ctx.closePath(); ctx.fill();
  // 水面
  const wg = ctx.createLinearGradient(0, RY0, 0, RY1);
  wg.addColorStop(0, "rgba(90,70,100,0.75)"); wg.addColorStop(1, "rgba(28,36,70,0.85)");
  ctx.fillStyle = wg; ctx.fillRect(0, RY0 + 2, W, RY1 - RY0);
  // 近岸
  const bank = ctx.createLinearGradient(0, RY1, 0, H);
  bank.addColorStop(0, "rgba(26,24,34,1)"); bank.addColorStop(1, "rgba(10,10,16,1)");
  ctx.fillStyle = bank; ctx.fillRect(0, RY1, W, H - RY1);
  ctx.restore();
  // 水
  for (const p of RIVER) {
    const v = p.v, y = lerp(RY0, RY1, v) + 3 * Math.sin(t * 2 + p.ph);
    const sp = (0.04 + 0.08 * v) * p.sp;
    const x = (((p.u - t * sp) % 1) + 1) % 1 * (W + 100) - 50;
    const sunK = Math.exp(-Math.pow((x - SUN_X) / 90, 2));
    const al = (0.3 + 0.6 * v + 0.6 * sunK) * (0.55 + 0.45 * Math.sin(t * 3 + p.ph)) * a * q;
    ctx.fillStyle = `rgba(${lerp(170, 255, Math.max(v, sunK)) | 0},${lerp(180, 210, v) | 0},${lerp(230, 150, Math.max(v, sunK)) | 0},${Math.min(1, al)})`;
    ctx.fillRect(x, y, p.r * (2 + 4 * v), p.r * 0.7);
  }
  // 两个人的「看」：一模一样的两束光
  const king = sm(ramp(t, S.o1 + 0.2, S.o1 + 1.0)), child = sm(ramp(t, S.o2 + 0.2, S.o2 + 1.0));
  const beam = (x: number, y: number, tx: number, al: number) => {
    if (al <= 0) return;
    ctx.strokeStyle = `rgba(${WARM},${0.75 * al})`; ctx.lineWidth = 3; ctx.setLineDash([12, 10]); ctx.lineDashOffset = -t * 50;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(tx, 470); ctx.stroke(); ctx.setLineDash([]);
    glowDot(ctx, x, y, 34, al * 0.9);
  };
  figure(ctx, KING.x, KING.base, KING.h, a * king * q, true);
  figure(ctx, CHILD.x, CHILD.base, CHILD.h, a * child * q * 0.85, false);
  const eq = 1 + 0.4 * sm(ramp(t, S.o3 + 0.2, S.o3 + 0.8));
  beam(KING.x, KING.base - KING.h + 30, 900, king * a * q * eq);
  beam(CHILD.x, CHILD.base - CHILD.h + 18, 1040, child * a * q * eq);
};
const drawRiverPaper = (ctx: C2, t: number) => {
  const a = RIVER_A(t);
  if (a <= 0) return;
  const q = 1 - win(t, S.q1 - 0.1, S.o4, 0.6, 0.6);
  const king = sm(ramp(t, S.o1 + 0.2, S.o1 + 1.0)), child = sm(ramp(t, S.o2 + 0.2, S.o2 + 1.0));
  text(ctx, "恒河", 1700, RY0 - 80, `500 30px ${SERIF}`, `rgb(${GOLD})`, a * q * sm(ramp(t, S.o1, S.o1 + 0.8)), "center", 8);
  text(ctx, "波斯匿王 · 六十二岁", KING.x - 190, KING.base - KING.h + 10, `24px ${SANS}`, "#d6dae6", a * king * q, "right", 2);
  text(ctx, "三岁的他", CHILD.x + 120, CHILD.base - CHILD.h + 10, `24px ${SANS}`, "#d6dae6", a * child * q, "left", 2);
  text(ctx, "=", 955, 640, `500 64px ${GARA}`, `rgb(${GOLD})`, a * q * sm(ramp(t, S.o3 + 0.2, S.o3 + 0.7)));
  // 引文
  const qa = win(t, S.q1 - 0.1, S.o4 + 0.2, 0.6, 0.6);
  if (qa > 0) {
    const cols = SUBS.find((x) => x.id === "q1")!.zh.split("|");
    paper(ctx, 960, 420, 520, 440, -0.008, qa, (c) => {
      c.strokeStyle = "rgba(140,100,50,0.7)"; c.lineWidth = 2; c.strokeRect(-236, -196, 472, 392);
      c.lineWidth = 1; c.strokeRect(-224, -184, 448, 368);
      cols.forEach((col, i) => {
        const x = 130 - i * 130;
        const ca = sm(ramp(t, S.q1 + 0.2 + i * 0.8, S.q1 + 0.9 + i * 0.8));
        [...col].forEach((ch, j) => text(c, ch, x, -126 + j * 82, `700 62px ${SERIF}`, "#3a2717", ca));
      });
    }, "240,231,212");
    text(ctx, "你的脸虽然皱了，这个「看见」，从来没有皱过。", 960, 700, `500 34px ${SANS}`, "#e8e2d4", qa * sm(ramp(t, S.q1 + 2.4, S.q1 + 3.0)), "center", 2);
    text(ctx, "Your face has wrinkled. This seeing never has.", 960, 752, `italic 30px ${GARA}`, "rgb(190,185,200)", qa * sm(ramp(t, S.q1 + 2.8, S.q1 + 3.4)));
    text(ctx, "《楞严经》卷二", 960, 800, `22px ${SANS}`, `rgb(${DIM})`, qa * sm(ramp(t, S.q1 + 3.0, S.q1 + 3.6)), "center", 4);
  }
};

// ================= 视角五 · 向内：漩涡、胶片、那一个 =================
const IN_A = (t: number) => win(t, S.o4 - 0.2, REF_S + 0.3, 0.8, 0.6);
const LC = { x: 960, y: 470 };
const FRAME_W = 250, FRAME_G = 26;
const FILM_COLS: [string, string][] = [["#f2c79a", "#d0806a"], ["#9ad0f2", "#4a78c0"], ["#2a2c58", "#7a5ab0"], ["#a8e0b0", "#3c8a6a"], ["#f0e0c0", "#c09060"], ["#1c2448", "#e07a5a"], ["#cfd6e6", "#7d8aa8"], ["#3a2a40", "#d0a060"]];
const filmX = (t: number) => -(t - S.o5) * 210;
const drawInwardGlow = (ctx: C2, t: number) => {
  const a = IN_A(t);
  if (a <= 0) return;
  // 向内的漩涡
  const sa = win(t, S.o4 - 0.2, S.o5 + 0.5, 0.6, 0.8) * a;
  if (sa > 0) {
    for (const p of SPIRAL) {
      const r = (((p.r - (t - S.o4) * 0.22 * p.sp) % 1) + 1) % 1;
      const ang = p.a + (1 - r) * 4 + t * 0.3;
      const r2 = r + 0.03, ang2 = p.a + (1 - r2) * 4 + t * 0.3;
      const x = LC.x + Math.cos(ang) * r * 820, y = LC.y + Math.sin(ang) * r * 520;
      const x2 = LC.x + Math.cos(ang2) * r2 * 820, y2 = LC.y + Math.sin(ang2) * r2 * 520;
      const al = sa * (0.35 + 0.65 * (1 - r)) * sm(ramp(r, 0, 0.1));
      ctx.strokeStyle = `rgba(${WARM},${Math.min(1, al)})`; ctx.lineWidth = p.s * 0.9; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x, y); ctx.stroke();
    }
  }
  // 胶片：一格格是看见的东西，光一直在
  const fa = win(t, S.o5 - 0.2, S.o6 + 1.6, 0.6, 1.2) * a;
  if (fa > 0) {
    const y0 = 600, fh = 170;
    ctx.save(); ctx.globalAlpha = fa;
    ctx.fillStyle = "rgba(14,14,22,0.95)"; ctx.fillRect(0, y0 - fh / 2 - 34, W, fh + 68);
    const off = filmX(t);
    for (let k = -2; k < 14; k++) {
      const x = 960 + off + k * (FRAME_W + FRAME_G) - FRAME_W / 2 + 600;
      if (x > W || x + FRAME_W < 0) continue;
      const [c0, c1] = FILM_COLS[((k % 8) + 8) % 8];
      const g = ctx.createLinearGradient(0, y0 - fh / 2, 0, y0 + fh / 2);
      g.addColorStop(0, c0); g.addColorStop(1, c1);
      ctx.fillStyle = g; ctx.fillRect(x, y0 - fh / 2, FRAME_W, fh);
      // 每格一个小图
      ctx.fillStyle = "rgba(20,20,34,0.55)";
      const m = ((k % 4) + 4) % 4;
      if (m === 0) { ctx.beginPath(); ctx.arc(x + 80, y0 + 10, 30, 0, TAU); ctx.fill(); ctx.fillRect(x + 140, y0 - 20, 60, 90); }
      else if (m === 1) { for (let j = 0; j < 5; j++) ctx.fillRect(x + 20 + j * 45, y0 + 30 - (j % 3) * 30, 34, 60 + (j % 3) * 30); }
      else if (m === 2) { ctx.beginPath(); ctx.moveTo(x, y0 + 60); ctx.lineTo(x + 90, y0 - 30); ctx.lineTo(x + 160, y0 + 30); ctx.lineTo(x + 250, y0 - 50); ctx.lineTo(x + 250, y0 + 85); ctx.lineTo(x, y0 + 85); ctx.fill(); }
      else { ctx.beginPath(); ctx.arc(x + 90, y0 + 20, 22, 0, TAU); ctx.arc(x + 160, y0 + 30, 16, 0, TAU); ctx.fill(); }
    }
    ctx.fillStyle = "rgba(220,220,230,0.5)";
    for (let x = ((off % 60) + 60) % 60; x < W; x += 60) { ctx.fillRect(x, y0 - fh / 2 - 24, 26, 14); ctx.fillRect(x, y0 + fh / 2 + 10, 26, 14); }
    ctx.restore();
    // 片门
    ctx.strokeStyle = `rgba(${GOLD},${0.9 * fa})`; ctx.lineWidth = 3; ctx.strokeRect(960 - FRAME_W / 2 - 8, y0 - fh / 2 - 8, FRAME_W + 16, fh + 16);
    const cone = ctx.createLinearGradient(0, 330, 0, y0 - fh / 2);
    cone.addColorStop(0, `rgba(${WARM},${0.35 * fa})`); cone.addColorStop(1, `rgba(${WARM},${0.08 * fa})`);
    ctx.fillStyle = cone; ctx.beginPath(); ctx.moveTo(960, 330); ctx.lineTo(960 - FRAME_W / 2, y0 - fh / 2 - 8); ctx.lineTo(960 + FRAME_W / 2, y0 - fh / 2 - 8); ctx.closePath(); ctx.fill();
  }
  // 那一点光
  const ly = lerp(LC.y, 330, eio(ramp(t, S.o5 - 0.2, S.o5 + 0.8))) + (LC.y - 330) * eio(ramp(t, S.o6 + 1.0, S.o6 + 2.4));
  const grow = 1 + 0.5 * sm(ramp(t, S.o6 + 1.0, S.o6 + 2.6));
  glowDot(ctx, LC.x, ly, (60 + 14 * beatPulse(t)) * grow, a * sm(ramp(t, S.o4, S.o4 + 1.0)));
  // 最后：光周围睁开一只眼
  const ea = sm(ramp(t, S.o6 + 1.6, S.o6 + 3.2)) * a;
  if (ea > 0) {
    const w = 260 * ea, h = 110 * ea;
    ctx.strokeStyle = `rgba(${GOLD},${0.8 * ea})`; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(LC.x - w, LC.y); ctx.quadraticCurveTo(LC.x, LC.y - 2 * h, LC.x + w, LC.y); ctx.quadraticCurveTo(LC.x, LC.y + 2 * h, LC.x - w, LC.y); ctx.stroke();
    ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(LC.x, LC.y, 82 * ea, 0, TAU); ctx.stroke();
  }
};
const drawInwardPaper = (ctx: C2, t: number) => {
  const fa = win(t, S.o5 - 0.2, S.o6 + 1.6, 0.6, 1.2) * IN_A(t);
  if (fa <= 0) return;
  text(ctx, "← 三岁", 150, 768, `22px ${SANS}`, `rgb(${DIM})`, fa, "left", 4);
  text(ctx, "此刻", 960, 768, `500 24px ${SANS}`, `rgb(${GOLD})`, fa * sm(ramp(t, S.o5 + 1.4, S.o5 + 2.0)), "center", 6);
};

// ================= 顶部信息条、出处、字幕 =================
type Src = { s: number; e: number; l: string };
const SRCS: Src[] = [
  { s: S.n1, e: S.n4, l: "Koch 与 Chalmers 的赌约 · Scientific American 2023" },
  { s: S.n4, e: S.n6, l: "Azevedo 等 · J Comp Neurol 2009" },
  { s: S.n6, e: S.n8, l: "Yu 等 · Brain 2015" },
  { s: S.n8, e: S.n9, l: "Descartes《论灵魂的激情》1649 · 第 31–32 条" },
  { s: S.n9, e: S.n10, l: "松果体分泌褪黑素，调节昼夜节律" },
  { s: S.n10, e: S.n14, l: "Sperry、Gazzaniga 裂脑研究 · Sperry 获 1981 年诺贝尔奖" },
  { s: S.n14, e: S.n15, l: "Nature 新闻 · 2023 年 6 月" },
  { s: S.n15, e: S.p1, l: "Cogitate Consortium · Nature 642, 2025" },
  { s: S.p2, e: S.p4, l: "可见光波长约 380–750 纳米" },
  { s: S.p4, e: S.b1, l: "Chalmers · J Conscious Stud 2(3), 1995" },
  { s: S.b1, e: S.x1, l: "《楞严经》卷一 · 七处征心" },
  { s: S.r9, e: S.r11, l: "W. James《Human Immortality》1898" },
  { s: S.o1, e: S.o4, l: "《楞严经》卷二 · 观河见性" },
];
const drawHud = (ctx: C2, t: number) => {
  const ha = win(t, tb(11) - 0.4, REF_S + 0.2, 0.6, 0.5) * (1 - 0.85 * win(t, S.x1 + 0.4, tb(45), 1.0, 0.1));
  if (ha > 0) {
    text(ctx, "意识", 60, 62, `700 28px ${SERIF}`, `rgb(${GOLD})`, ha * 0.9, "left", 4);
    text(ctx, "CONSCIOUSNESS", 132, 63, `500 17px ${GARA}`, `rgb(${DIM})`, ha * 0.9, "left", 5);
  }
  let cur = -1;
  CHAPTERS.forEach((c, i) => { if (t >= c.s - 0.2) cur = i; });
  if (cur >= 0 && ha > 0) {
    const c = CHAPTERS[cur];
    const ca = ha * sm(ramp(t, c.s - 0.2, c.s + 0.4));
    text(ctx, `视角${c.n}`, 900, 58, `500 22px ${SANS}`, `rgb(${GOLD})`, ca, "right", 3);
    text(ctx, c.zh, 918, 58, `500 28px ${SANS}`, `rgb(${INK})`, ca, "left", 3);
    text(ctx, c.en, 960, 94, `500 15px ${GARA}`, `rgb(${DIM})`, ca * 0.9, "center", 5);
    for (let k = 0; k < CHAPTERS.length; k++) {
      ctx.fillStyle = k === cur ? `rgba(${GOLD},${ca})` : `rgba(${DIM},${0.4 * ca})`;
      ctx.beginPath(); ctx.arc(960 - 40 + k * 20, 120, k === cur ? 4 : 3, 0, TAU); ctx.fill();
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
  "Koch 与 Chalmers 的赌约 · Scientific American · 2023",
  "Azevedo 等 · Journal of Comparative Neurology · 2009 ；Yu 等 · Brain · 2015",
  "Descartes《论灵魂的激情》1649 ；Sperry、Gazzaniga 裂脑研究（1960 年代起）",
  "Cogitate Consortium · Nature · 2025 ；Chalmers · Journal of Consciousness Studies · 1995",
  "《楞严经》卷一「七处征心」、卷二「观河见性」 ；W. James《Human Immortality》1898",
  "画面为示意",
];
const drawRefs = (ctx: C2, t: number) => {
  const a = win(t, REF_S, OUTRO_S + 0.3, 0.9, 0.6);
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a;
  ctx.fillStyle = "#05060d"; ctx.fillRect(0, 0, W, H);
  ctx.restore();
  text(ctx, "意识", 960, 230, `700 60px ${SERIF}`, `rgb(${GOLD})`, a, "center", 14);
  text(ctx, "参考", 960, 312, `24px ${SANS}`, `rgb(${DIM})`, a, "center", 6);
  REFS.forEach((r, i) => text(ctx, r, 960, 390 + i * 62, `26px ${SANS}`, i >= REFS.length - 1 ? "#8c96a8" : "#c6cfdd", a));
};

// ================= 一帧 =================
const drawFrame = (ctx: C2, t: number, frame: number, glow: HTMLCanvasElement) => {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over"; ctx.filter = "none";
  drawBg(ctx, t);
  // 发光层
  drawHookGlow(ctx, t);
  drawNeuroGlow(ctx, t);
  drawSplitGlow(ctx, t);
  drawHardGlow(ctx, t);
  drawSutraGlow(ctx, t);
  drawRevealGlow(ctx, t);
  drawRiverGlow(ctx, t);
  drawInwardGlow(ctx, t);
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
  drawHookPaper(ctx, t);
  drawTitleCard(ctx, t);
  drawTimeline(ctx, t);
  drawBetPaper(ctx, t);
  drawNeuroPaper(ctx, t);
  drawSplitPaper(ctx, t);
  drawHardPaper(ctx, t);
  drawSutraPaper(ctx, t);
  drawRevealPaper(ctx, t);
  drawRiverPaper(ctx, t);
  drawInwardPaper(ctx, t);
  drawRefs(ctx, t);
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
const VibeCanvas: React.FC = () => {
  const ref = useRef<HTMLCanvasElement>(null);
  const glowRef = useRef<HTMLCanvasElement | null>(null);
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("第06期 vibe 版字体"));
  useLayoutEffect(() => {
    Promise.all([
      document.fonts.load(`24px ${SANS}`, CHARS),
      document.fonts.load(`500 46px ${SANS}`, CHARS),
      document.fonts.load(`700 52px ${SERIF}`, CHARS),
      document.fonts.load(`italic 30px ${GARA}`, "Your face has wrinkled. Consciousness Facing Up of Śūraṅgama Ānanda"),
      document.fonts.load(`500 30px ${GARA}`, "René Descartes CONSCIOUSNESS GNWT IIT VS VIN William James"),
      document.fonts.load(`30px ${GARA}`, "Journal of Consciousness Studies"),
      document.fonts.load(`500 30px ${MONO}`, "0123456789:nm 亿"),
      document.fonts.load(`210px ${TITLE_FONT}`, "意识"),
      document.fonts.load(`44px ${SUB_FONT}`, "它到底在哪里？"),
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
