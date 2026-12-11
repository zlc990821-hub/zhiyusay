import { AbsoluteFill, Sequence, continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import { useLayoutEffect, useRef, useState } from "react";
import "../fonts";
import "../fontLibrary";
import { SUB_FONT, TITLE_FONT, drawSubtitle, drawTitle } from "../brand/BrandCanvas";
import { Outro } from "../brand/Outro";
import { drawFilm, rand } from "../brand/centrifuge";
import { BARS } from "./bars";
import { NOTES, OUTRO_DUR, OUTRO_S, PRE, QUOTES, REFS, REF_E, REF_S, TOTAL, VO_SUBS, tb, toNew, toOld } from "./timeline";

// 第 05 期「死亡」：vibe 知识短片。无配音，字幕就是解说；整片一个世界——一栋亮着灯的楼。
export const DEATH_FRAMES = Math.ceil(TOTAL * 30);

const W = 1920, H = 1080;
const SANS = '"Noto Sans SC"';
const SERIF = '"Noto Serif SC"';

// ---------- 小工具 ----------
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ramp = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const sm = (x: number) => { const c = clamp(x); return c * c * (3 - 2 * c); };
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
const win = (t: number, s: number, e: number, fi = 0.3, fo = 0.3) => Math.min(sm(ramp(t, s, s + fi)), 1 - sm(ramp(t, e - fo, e)));

// 所有拍点（成片时间）
const BEATS: number[] = [];
for (let b = 1; b <= BARS.length; b++) for (let k = 0; k < 3; k++) BEATS.push(tb(b, k));
const lastBeat = (t: number) => { let lb = -1e9; for (const x of BEATS) { if (x <= t) lb = x; else break; } return lb; };

// ---------- 楼 ----------
const F = 22, C = 6, BX = 810, BW = 300, FH = 30, GROUND = 830, WW = 30, WH = 15;
const GAP = (BW - 42 - C * WW) / (C - 1);
const BRAIN = (f: number) => f >= 19;
const HEART = (f: number) => f >= 12 && f <= 14;
const floorY = (f: number) => GROUND - (f + 1) * FH + (FH - WH) / 2;
type Win = { f: number; c: number; x: number; y: number; r1: number; r2: number; r3: number; i: number; tOff: number; tOn: number };
const T_R0 = tb(7, 1.5), T_R1 = tb(9);
const WINS: Win[] = [];
for (let f = 0; f < F; f++) for (let c = 0; c < C; c++) {
  const i = f * C + c;
  const r1 = rand(i, 3), r2 = rand(i, 7), r3 = rand(i, 11);
  const tWave = tb(46) + ((F - 1 - f) / (F - 1)) * (tb(47, 2) - tb(46)) + r3 * 0.12;
  const tRand = r1 < 0.55 ? tb(40) + (r1 / 0.55) * (tb(45, 2) - tb(40)) : 1e9;
  const tOn = T_R0 + ((f + 0.3 + 0.4 * r1) / F) * (T_R1 - T_R0) * 0.95;
  WINS.push({ f, c, x: BX + 21 + c * (WW + GAP), y: floorY(f), r1, r2, r3, i, tOff: Math.min(tWave, tRand), tOn });
}

// 窗的亮度与颜色：0 暖黄（活着的光） 1 白青（脑的最后一亮） 2 青绿（死后反而活跃的基因）
const windowLight = (w: Win, t: number): [number, number] => {
  let b = ramp(t, w.tOn, w.tOn + 0.25);
  if (b <= 0) return [0, 0];
  b *= 0.9 + 0.1 * Math.sin(t * 2.1 + w.r2 * 40) * Math.sin(t * 0.7 + w.r3 * 20);
  let kind = 0;
  // 心跳：13–22 小节心的楼层随拍子跳
  if (HEART(w.f) && t > tb(13) && t < tb(22, 1)) b *= 1 + 0.5 * Math.exp(-(t - lastBeat(t)) / 0.22);
  // 呼吸机：脑先黑，心还亮；21 小节脑重新亮起（换一个场景）
  if (BRAIN(w.f)) b *= 1 - 0.95 * ramp(t, tb(15, 0.5), tb(15, 2.5)) * (1 - ramp(t, tb(21, 1), tb(21, 2.5)));
  // 22 小节：心跳停
  if (HEART(w.f)) b *= 1 - 0.97 * ramp(t, tb(22, 1), tb(22, 2.5));
  else if (!BRAIN(w.f)) b *= 1 - 0.3 * ramp(t, tb(22, 2), tb(24));
  // 脑的最后一亮（28 小节最响的那一下），2023 年那一次在大脑后部
  if (BRAIN(w.f)) {
    const t0 = tb(28);
    const fl = t < t0 ? sm(ramp(t, tb(27, 1.5), t0)) : Math.exp(-(t - t0) / 1.1);
    const t2 = tb(30, 0.5);
    const fl2 = w.c >= 3 ? (t < t2 ? sm(ramp(t, t2 - 0.5, t2)) : Math.exp(-(t - t2) / 0.9)) * 0.8 : 0;
    const flare = Math.max(fl, fl2) * (0.82 + 0.18 * Math.sin(t * 57 + w.r2 * 30));
    b = b * (1 - 0.9 * ramp(t, tb(28, 1), tb(30))) + 1.4 * flare;
    if (flare > 0.18) kind = 1;
  }
  // 一盏一盏地灭
  if (t > w.tOff - 0.45 && t < w.tOff) b *= Math.sin(t * 43 + w.r3 * 9) > 0 ? 1 : 0.45;
  const off = ramp(t, w.tOff, w.tOff + 0.35);
  b *= 1 - off;
  // 死后反而更活跃的基因：已经灭掉的窗，短暂亮起青绿色
  if (off >= 1 && w.r2 < 0.16 && !BRAIN(w.f)) {
    const g0 = tb(41) + w.r3 * 1.6;
    const g = sm(ramp(t, g0, g0 + 0.4)) * (1 - sm(ramp(t, tb(43, 1) + w.r1 * 2.2, tb(43, 1) + w.r1 * 2.2 + 0.6)));
    if (g > 0) return [0.6 * g * (0.75 + 0.25 * Math.sin(t * 3 + w.r1 * 10)), 2];
  }
  return [Math.max(0, b), kind];
};

// ---------- 光点（灭掉的窗升起的光） ----------
const moteState = (w: Win, t: number) => {
  if (w.tOff > 1e8 || t < w.tOff) return null;
  const dur = 5 + w.r3 * 3;
  const p = sm(ramp(t, w.tOff, w.tOff + dur));
  const sx = w.x + WW / 2, sy = w.y + WH / 2;
  let tx = 180 + rand(w.i, 23) * 1560, ty = 60 + rand(w.i, 29) * 330;
  const spread = 1 + 0.35 * sm(ramp(t, tb(58), tb(60)));
  tx = 960 + (tx - 960) * spread; ty = 250 + (ty - 250) * spread;
  const wob = Math.sin(t * 1.3 + w.r1 * 20) * 18 * (1 - p);
  const x = lerp(sx, tx, p) + wob;
  const y = lerp(sy, ty, Math.pow(p, 0.8));
  const a = ramp(t, w.tOff, w.tOff + 0.4) * (p < 1 ? 1 : 0.65 + 0.35 * Math.sin(t * 2 + w.r2 * 30));
  return { x, y, a };
};
const STARS = Array.from({ length: 170 }, (_, i) => ({ x: rand(i, 41) * W, y: rand(i, 43) * 520, r: 0.6 + rand(i, 47) * 1.3, ph: rand(i, 53) * 40 }));
const ELEMENTS: [number, string][] = [[17, "C"], [53, "O"], [98, "Fe"], [70, "C"]];

// ---------- 世界（楼、地平线、心电图、光点），在世界坐标里画 ----------
const drawWorld = (ctx: CanvasRenderingContext2D, t: number) => {
  // 背景
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#04060c"); bg.addColorStop(0.75, "#090e1b"); bg.addColorStop(1, "#06080f");
  ctx.fillStyle = bg; ctx.fillRect(-W, -H, W * 3, H * 3);

  // 远处的星（光散开以后）
  const starA = sm(ramp(t, tb(48), tb(52)));
  if (starA > 0) {
    for (const s of STARS) {
      const a = starA * (0.25 + 0.25 * Math.sin(t * 1.1 + s.ph));
      ctx.fillStyle = `rgba(210,220,255,${a})`;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    }
  }

  // 线：先是心电图，后来变成地平线
  const lineY = lerp(600, GROUND, sm(ramp(t, tb(7), tb(8))));
  const cyanToGround = sm(ramp(t, tb(7), tb(9)));
  if (t < tb(9)) drawECG(ctx, t, lineY, 1 - cyanToGround);
  const gA = 0.55 * cyanToGround;
  if (gA > 0) {
    const g = ctx.createLinearGradient(260, 0, 1660, 0);
    g.addColorStop(0, "rgba(120,140,170,0)"); g.addColorStop(0.5, `rgba(120,140,170,${gA})`); g.addColorStop(1, "rgba(120,140,170,0)");
    ctx.strokeStyle = g; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(260, lineY); ctx.lineTo(1660, lineY); ctx.stroke();
  }

  // 楼的轮廓
  const hp = ramp(t, T_R0, T_R1);
  if (hp > 0) {
    const top = GROUND - F * FH * hp;
    ctx.fillStyle = "rgba(14,20,34,0.95)";
    ctx.fillRect(BX, top, BW, GROUND - top);
    ctx.strokeStyle = "rgba(110,130,165,0.35)"; ctx.lineWidth = 1.5;
    ctx.strokeRect(BX + 0.5, top + 0.5, BW - 1, GROUND - top - 1);
    for (const w of WINS) {
      if (w.y < top) continue;
      const [b, kind] = windowLight(w, t);
      ctx.fillStyle = "rgba(30,38,55,0.9)";
      ctx.fillRect(w.x, w.y, WW, WH);
      if (b > 0.01) {
        const warm = w.r2 < 0.5 ? "255,200,120" : w.r2 < 0.85 ? "255,214,150" : "255,232,190";
        const col = kind === 1 ? "235,248,255" : kind === 2 ? "120,240,210" : warm;
        const bb = kind === 0 ? b * (0.72 + 0.28 * w.r3) : b;
        ctx.fillStyle = `rgba(${col},${Math.min(1, bb)})`;
        ctx.fillRect(w.x, w.y, WW, WH);
        if (b > 1) { ctx.fillStyle = `rgba(255,255,255,${Math.min(0.8, (b - 1) * 0.8)})`; ctx.fillRect(w.x - 2, w.y - 2, WW + 4, WH + 4); }
      }
    }
  }

  // 楼层标注：脑、心
  const fl = win(t, tb(13), tb(32), 0.6, 0.8);
  if (fl > 0 && hp >= 1) {
    ctx.font = `24px ${SANS}`; ctx.textAlign = "right"; ctx.textBaseline = "middle";
    ctx.fillStyle = `rgba(150,165,190,${0.85 * fl})`;
    ctx.fillText("脑", BX - 16, GROUND - 20 * FH - FH / 2);
    // 「心」只在呼吸机出现前标一下，之后那里是呼吸机的管子
    const ha = fl * (1 - sm(ramp(t, tb(14, 2), tb(15, 0.5))));
    if (ha > 0) { ctx.fillStyle = `rgba(150,165,190,${0.85 * ha})`; ctx.fillText("心", BX - 16, GROUND - 13 * FH - FH / 2); }
  }

  // 一扇窗放大：里面是一个个细胞
  drawCells(ctx, t);

  // 1968：死亡线与呼吸机
  drawHarvard(ctx, t);

  // 敲盆：地面一圈圈的涟漪
  for (const bt of BEATS) {
    if (bt < tb(52) || bt >= tb(54)) continue;
    const k = (t - bt) / 1.4;
    if (k <= 0 || k >= 1) continue;
    ctx.strokeStyle = `rgba(255,205,140,${0.35 * (1 - k)})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(960, GROUND, 40 + 260 * k, (40 + 260 * k) * 0.12, 0, 0, Math.PI * 2); ctx.stroke();
  }

  // 光点
  const elemA = win(t, tb(56, 0.5), tb(59, 1), 0.6, 0.8);
  for (const w of WINS) {
    const m = moteState(w, t);
    if (!m || m.a <= 0.01) continue;
    ctx.fillStyle = `rgba(255,214,150,${m.a})`;
    ctx.beginPath(); ctx.arc(m.x, m.y, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = `rgba(255,190,110,${0.18 * m.a})`;
    ctx.beginPath(); ctx.arc(m.x, m.y, 9, 0, Math.PI * 2); ctx.fill();
    if (elemA > 0) {
      const el = ELEMENTS.find(([i]) => i === w.i);
      if (el) {
        ctx.font = `24px ${SANS}`; ctx.textAlign = "left"; ctx.textBaseline = "middle";
        ctx.fillStyle = `rgba(255,225,180,${elemA})`;
        ctx.fillText(el[1], m.x + 12, m.y - 12);
      }
    }
  }
};

// 心电图：写头从左往右扫，四次心跳后拉平
const SPIKES = [0.55, 1.42, 2.36, 3.42];
const AMPS = [1, 0.92, 0.8, 0.62];
const pqrst = (d: number) =>
  12 * Math.exp(-(((d + 0.16) / 0.03) ** 2)) - 10 * Math.exp(-(((d + 0.025) / 0.008) ** 2)) + 150 * Math.exp(-((d / 0.012) ** 2)) -
  45 * Math.exp(-(((d - 0.03) / 0.012) ** 2)) + 26 * Math.exp(-(((d - 0.22) / 0.06) ** 2));
const ECG_X0 = 160, ECG_V = 300;
const drawECG = (ctx: CanvasRenderingContext2D, t: number, y0: number, alpha: number) => {
  if (alpha <= 0) return;
  const head = Math.min(W - 160, ECG_X0 + t * ECG_V);
  // 第二遍扫描：写头回到左边，用一条平线把之前的心跳一点点抹掉
  const T2 = 5.4;
  const head2 = t > T2 ? ECG_X0 + (t - T2) * ECG_V : -1;
  ctx.lineWidth = 3; ctx.lineCap = "round"; ctx.lineJoin = "round";
  const step = 3;
  let px = ECG_X0, py = y0, gap = false;
  for (let x = ECG_X0 + step; x <= head; x += step) {
    const tau = (x - ECG_X0) / ECG_V;
    let y: number, a: number;
    if (x < head2) {
      y = y0;
      const age = t - T2 - tau;
      a = alpha * (0.38 + 0.5 * Math.exp(-age / 1.6));
    } else if (head2 > 0 && x < head2 + 45) {
      gap = true; continue;
    } else {
      let v = 0;
      SPIKES.forEach((s, k) => { v += AMPS[k] * pqrst(tau - s); });
      y = y0 - v;
      const age = Math.max(0, Math.min(t, T2) - tau);
      a = alpha * (0.32 + 0.68 * Math.exp(-age / 1.6)) * (head2 > 0 ? 0.75 : 1);
    }
    ctx.strokeStyle = `rgba(120,225,255,${a})`;
    if (gap) { px = x; py = y; gap = false; continue; }
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(x, y); ctx.stroke();
    px = x; py = y;
  }
  const dot = (hx: number, hy: number, k: number) => {
    const g = ctx.createRadialGradient(hx, hy, 0, hx, hy, 22);
    g.addColorStop(0, `rgba(230,250,255,${alpha * k})`); g.addColorStop(1, "rgba(120,225,255,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(hx, hy, 22, 0, Math.PI * 2); ctx.fill();
  };
  if (t < T2) dot(head, y0 - SPIKES.reduce((v, s, k) => v + AMPS[k] * pqrst((head - ECG_X0) / ECG_V - s), 0), 1);
  else if (head2 < W - 160) dot(head2, y0, 0.55);
};

// 放大镜：一扇窗里是许许多多的细胞
const CELLS = Array.from({ length: 190 }, (_, i) => ({ x: rand(i, 61) * 2 - 1, y: rand(i, 67) * 2 - 1, r: 5 + rand(i, 71) * 5, ph: rand(i, 73) * 30 }));
const drawCells = (ctx: CanvasRenderingContext2D, t: number) => {
  const a = win(t, tb(11), tb(13, 0.5), 0.7, 0.6);
  if (a <= 0) return;
  const w = WINS[8 * C + 5];
  const wx = w.x + WW, wy = w.y + WH / 2;
  const cx = 1430, cy = 470, R = 150 * sm(ramp(t, tb(11), tb(11, 1.5)));
  ctx.save(); ctx.globalAlpha = a;
  ctx.strokeStyle = "rgba(255,214,150,0.45)"; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(wx, w.y); ctx.lineTo(cx - R * 0.5, cy - R * 0.87); ctx.moveTo(wx, w.y + WH); ctx.lineTo(cx - R * 0.5, cy + R * 0.87); ctx.stroke();
  ctx.strokeStyle = "rgba(255,214,150,0.8)"; ctx.lineWidth = 2; ctx.strokeRect(w.x - 3, w.y - 3, WW + 6, WH + 6);
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fillStyle = "rgba(8,11,20,0.96)"; ctx.fill(); ctx.stroke();
  ctx.clip();
  for (const c of CELLS) {
    const x = cx + c.x * 160 + Math.sin(t * 0.8 + c.ph) * 2, y = cy + c.y * 160 + Math.cos(t * 0.7 + c.ph) * 2;
    const pul = 0.65 + 0.35 * Math.sin(t * 1.7 + c.ph);
    ctx.fillStyle = `rgba(255,200,120,${0.16 * pul})`; ctx.beginPath(); ctx.arc(x, y, c.r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = `rgba(255,222,170,${0.85 * pul})`; ctx.beginPath(); ctx.arc(x, y, c.r * 0.32, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
};

// 1968：一条虚线标出「死」，呼吸机让心继续跳；委员会把线从心挪到脑
const HEART_Y = GROUND - 13.5 * FH, BRAIN_Y = GROUND - 20.5 * FH;
const drawHarvard = (ctx: CanvasRenderingContext2D, t: number) => {
  const la = win(t, tb(13), tb(22), 0.5, 0.8);
  if (la > 0) {
    const mv = sm(ramp(t, tb(19), tb(19, 1.6)));
    const y = lerp(HEART_Y, BRAIN_Y, mv);
    ctx.save();
    ctx.setLineDash([14, 10]);
    ctx.strokeStyle = `rgba(120,225,255,${0.75 * la})`; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(690, y); ctx.lineTo(1230, y); ctx.stroke();
    ctx.restore();
    // 20 小节：一支笔把这条线重新画一遍——线是人画的
    const nib = ramp(t, tb(20), tb(20, 2.2));
    if (nib > 0) {
      const xe = lerp(690, 1230, sm(nib));
      ctx.strokeStyle = `rgba(200,245,255,${0.95 * la})`; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(690, y); ctx.lineTo(xe, y + Math.sin(xe * 0.05) * 1.5); ctx.stroke();
      if (nib < 1) {
        const g = ctx.createRadialGradient(xe, y, 0, xe, y, 16);
        g.addColorStop(0, `rgba(255,255,255,${la})`); g.addColorStop(1, "rgba(120,225,255,0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(xe, y, 16, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.font = `26px ${SANS}`; ctx.textAlign = "left"; ctx.textBaseline = "middle";
    ctx.fillStyle = `rgba(160,225,250,${la * (1 - mv)})`; ctx.fillText("死亡 = 心跳停止", 1245, y);
    ctx.fillStyle = `rgba(160,225,250,${la * mv})`; ctx.fillText("死亡 = 脑不可逆地停止", 1245, y);
  }
  // 呼吸机：风箱随拍子一收一放
  const va = win(t, tb(15), tb(22), 0.6, 0.8);
  if (va > 0) {
    const ph = ((t - tb(15)) / (BEATS[1] - BEATS[0])) * Math.PI;
    const k = 0.55 + 0.45 * (0.5 + 0.5 * Math.cos(ph));
    const cx = 690, cy = HEART_Y, h = 90 * k;
    ctx.strokeStyle = `rgba(150,170,205,${0.8 * va})`; ctx.lineWidth = 2;
    ctx.strokeRect(cx - 45, cy - 60, 90, 16);
    ctx.beginPath();
    const n = 6;
    for (let i = 0; i <= n; i++) {
      const yy = cy - 44 + (h * i) / n;
      ctx.lineTo(cx + (i % 2 ? -40 : 40), yy);
    }
    ctx.stroke();
    ctx.strokeRect(cx - 45, cy - 44 + h, 90, 10);
    ctx.beginPath(); ctx.moveTo(cx + 45, cy - 52); ctx.bezierCurveTo(760, cy - 70, 780, cy - 10, BX, cy - 6); ctx.stroke();
    ctx.font = `22px ${SANS}`; ctx.textAlign = "center"; ctx.fillStyle = `rgba(150,170,205,${0.9 * va})`;
    ctx.fillText("呼吸机", cx, cy + 80);
  }
};

// ---------- 镜头 ----------
const camera = (t: number) => {
  const pin = sm(ramp(t, tb(24), tb(25, 2)));
  const pout = sm(ramp(t, tb(39), tb(41)));
  const p = pin * (1 - pout);
  const z = Math.exp(lerp(0, Math.log(2.0), p));
  return { z, cx: 960, cy: lerp(540, 250, p) };
};

// ---------- 平面国：把整个世界变成一张纸 ----------
const D = 2000;
const tiltState = (t: number) => {
  const p = sm(ramp(t, tb(59, 2), tb(61, 1)));
  return { p, th: (62 * Math.PI / 180) * p, s: 1 - 0.4 * p, cy0: 540 + 80 * p };
};
const proj = (st: ReturnType<typeof tiltState>, X: number, Y: number, Z: number) => ({ x: 960 + (D * X) / Z, y: st.cy0 + (D * Y) / Z, k: D / Z });
const planePt = (st: ReturnType<typeof tiltState>, u: number, v: number) => {
  const X = (u - 960) * st.s, Y = (v - 540) * st.s * Math.cos(st.th), Z = D - (v - 540) * st.s * Math.sin(st.th);
  return { X, Y, Z, ...proj(st, X, Y, Z) };
};
const SPH_R = 150, SPH_U = 1330, SPH_V = 520;
const sphereH = (t: number) => {
  const R = SPH_R;
  if (t < tb(63)) return lerp(-2.0 * R, -1.05 * R, sm(ramp(t, tb(62), tb(63))));
  if (t < tb(65)) return lerp(-1.05 * R, 1.05 * R, ramp(t, tb(63), tb(65)));
  if (t < tb(72)) return lerp(1.05 * R, 1.7 * R, sm(ramp(t, tb(65), tb(66)))) + 0.08 * R * Math.sin((Math.min(t, tb(68)) - tb(66)) * 1.3) * ramp(t, tb(66), tb(67));
  return lerp(1.7 * R, 3.4 * R, sm(ramp(t, tb(72), tb(74))));
};
const sphereA = (t: number) => {
  const a = t < tb(63) ? 0.55 * sm(ramp(t, tb(62), tb(63))) : t < tb(65) ? lerp(0.55, 1, ramp(t, tb(64), tb(65))) : 1;
  return a * (1 - 0.55 * sm(ramp(t, tb(72), tb(74)))) * (1 - sm(ramp(t, tb(74, 1), tb(75, 2))));
};
const drawSphere = (ctx: CanvasRenderingContext2D, st: ReturnType<typeof tiltState>, t: number, h: number, a: number) => {
  if (a <= 0.005) return null;
  const P0 = planePt(st, SPH_U, SPH_V);
  const ax = 0, ay = -Math.sin(st.th), az = -Math.cos(st.th);
  const X = P0.X + h * ax, Y = P0.Y + h * ay, Z = P0.Z + h * az;
  const c = proj(st, X, Y, Z);
  const r = SPH_R * c.k;
  const g = ctx.createRadialGradient(c.x - r * 0.3, c.y - r * 0.35, r * 0.05, c.x, c.y, r);
  g.addColorStop(0, `rgba(245,240,255,${0.95 * a})`);
  g.addColorStop(0.45, `rgba(185,165,255,${0.55 * a})`);
  g.addColorStop(1, `rgba(120,95,230,${0.05 * a})`);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c.x, c.y, r, 0, Math.PI * 2); ctx.fill();
  const halo = ctx.createRadialGradient(c.x, c.y, r * 0.8, c.x, c.y, r * 1.9);
  halo.addColorStop(0, `rgba(170,140,255,${0.25 * a})`); halo.addColorStop(1, "rgba(170,140,255,0)");
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(c.x, c.y, r * 1.9, 0, Math.PI * 2); ctx.fill();
  return c;
};

// ---------- 屏幕上的字 ----------
const drawSub = (ctx: CanvasRenderingContext2D, t: number) => {
  for (const s of VO_SUBS) {
    if (s.hidden || t < s.s - 0.05 || t > s.e + 0.05) continue;
    const a = win(t, s.s, s.e, 0.22, 0.2);
    if (a <= 0) continue;
    const dy = 8 * (1 - sm(ramp(t, s.s, s.s + 0.35)));
    ctx.save();
    ctx.font = `46px ${SANS}`; (ctx as any).letterSpacing = "3px";
    ctx.textBaseline = "middle"; ctx.textAlign = "left";
    const parts: [string, boolean][] = [];
    if (s.hl && s.text.includes(s.hl)) {
      const i = s.text.indexOf(s.hl);
      parts.push([s.text.slice(0, i), false], [s.hl, true], [s.text.slice(i + s.hl.length), false]);
    } else parts.push([s.text, false]);
    const widths = parts.map(([p]) => ctx.measureText(p).width);
    let x = 960 - widths.reduce((a2, b2) => a2 + b2, 0) / 2;
    ctx.shadowColor = "rgba(0,0,0,0.85)"; ctx.shadowBlur = 12;
    parts.forEach(([p, hl], k) => {
      ctx.fillStyle = hl ? `rgba(242,194,123,${a})` : `rgba(236,239,244,${a})`;
      ctx.fillText(p, x, 978 + dy);
      x += widths[k];
    });
    ctx.restore();
  }
};

const drawNotes = (ctx: CanvasRenderingContext2D, t: number) => {
  for (const n of NOTES) {
    const a = win(t, toNew(n.s), toNew(n.e), 0.45, 0.45);
    if (a <= 0) continue;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = "rgba(242,194,123,0.9)"; ctx.fillRect(n.x, n.y - 16, 3, 38 * n.lines.length + 34);
    ctx.textAlign = "left"; ctx.textBaseline = "middle";
    ctx.font = `27px ${SANS}`; ctx.fillStyle = "#c6cfdd";
    n.lines.forEach((l, i) => ctx.fillText(l, n.x + 18, n.y + i * 38));
    ctx.font = `21px ${SANS}`; ctx.fillStyle = "#7d889b";
    ctx.fillText(n.src, n.x + 18, n.y + n.lines.length * 38 + 4);
    ctx.restore();
  }
};

const drawQuotes = (ctx: CanvasRenderingContext2D, t: number) => {
  for (const q0 of QUOTES) {
    // 旧画面时间换成成片时间；第二行跟着配音念到它的时候出来（WARP 里对过）
    const q = { ...q0, s: toNew(q0.s), e: toNew(q0.e) };
    const lineT = (i: number) => toNew(q0.s + i * 0.7);
    const a = win(t, q.s, q.e, 0.6, 0.6);
    if (a <= 0) continue;
    ctx.save();
    ctx.fillStyle = `rgba(3,5,10,${0.55 * a})`; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.font = `66px ${SERIF}`; (ctx as any).letterSpacing = "6px";
    q.lines.forEach((l, i) => {
      const la = a * sm(ramp(t, lineT(i), lineT(i) + 0.6));
      ctx.fillStyle = `rgba(244,235,221,${la})`;
      ctx.shadowColor = "rgba(0,0,0,0.8)"; ctx.shadowBlur = 16;
      ctx.fillText(l, 963, 420 + i * 100);
    });
    (ctx as any).letterSpacing = "2px";
    ctx.font = `25px ${SANS}`; ctx.fillStyle = `rgba(150,160,178,${a * sm(ramp(t, q.s + 1.2, q.s + 2))})`;
    ctx.fillText(q.src, 960, 420 + q.lines.length * 100 + 10);
    ctx.restore();
  }
};

// 心电图写头之后的标题：一点光从线上挣脱，扫出「死亡」
const drawTitleCard = (ctx: CanvasRenderingContext2D, t: number) => {
  const t5 = tb(5);
  const alpha = win(t, t5 - 0.8, tb(7, 1.5), 0.3, 0.9);
  if (alpha <= 0) return;
  const rev = ramp(t, t5, t5 + 1.1);
  const L = 725, R = 1195, TY = 395;
  let px: number, py: number, pa = 1;
  if (t < t5) { const k = sm(ramp(t, t5 - 0.8, t5)); px = lerp(960, L, k); py = lerp(600, TY, k); }
  else if (rev < 1) { px = lerp(L, R, sm(rev)); py = TY; }
  else { const k = ramp(t, t5 + 1.1, t5 + 1.8); px = R + 400 * k * k; py = TY - 120 * k * k; pa = 1 - k; }
  if (pa > 0) {
    const g = ctx.createRadialGradient(px, py, 0, px, py, 46);
    g.addColorStop(0, `rgba(255,255,255,${alpha * pa})`); g.addColorStop(0.3, `rgba(255,232,196,${0.85 * alpha * pa})`); g.addColorStop(1, "rgba(255,196,120,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, 46, 0, Math.PI * 2); ctx.fill();
  }
  if (rev > 0) drawTitle(ctx, { x: 960, y: TY, reveal: sm(rev) * 1.02, sweep: rev < 1 ? sm(rev) : null, alpha, text: "死亡", size: 210, spacing: 60 });
  drawSubtitle(ctx, "一瞬间，还是一段路？", 960, 530, 44, alpha * sm(ramp(t, t5 + 1.2, t5 + 1.9)), "220, 205, 180", 10);
};

// 脑电面板（示意）
const eegSig = (tau: number) => {
  const pre = tau < tb(22, 2) ? 1 : 0;
  const b1 = tau > tb(27, 2) && tau < tb(29, 1) ? Math.sin(Math.PI * ramp(tau, tb(27, 2), tb(29, 1))) : 0;
  const b2 = tau > tb(30) && tau < tb(31, 1) ? Math.sin(Math.PI * ramp(tau, tb(30), tb(31, 1))) : 0;
  const amp = 4 + 16 * pre + 60 * b1 + 34 * b2;
  const fq = b1 > 0 || b2 > 0 ? 34 : 9;
  return amp * (0.6 * Math.sin(2 * Math.PI * fq * tau) + 0.4 * Math.sin(2 * Math.PI * fq * 1.37 * tau + 1.3)) + 3 * Math.sin(tau * 211.7) * Math.sin(tau * 37.1);
};
const drawEEG = (ctx: CanvasRenderingContext2D, t: number) => {
  const a = win(t, tb(24), tb(31, 2), 0.6, 0.8);
  if (a <= 0) return;
  const x0 = 1300, x1 = 1840, yc = 745;
  ctx.save(); ctx.globalAlpha = a;
  ctx.fillStyle = "rgba(6,10,20,0.75)"; ctx.fillRect(x0 - 20, yc - 110, x1 - x0 + 40, 200);
  ctx.strokeStyle = "rgba(120,150,190,0.35)"; ctx.lineWidth = 1; ctx.strokeRect(x0 - 20, yc - 110, x1 - x0 + 40, 200);
  ctx.font = `21px ${SANS}`; ctx.fillStyle = "#7d889b"; ctx.textAlign = "left"; ctx.textBaseline = "middle";
  ctx.fillText("脑电（示意）", x0 - 6, yc - 88);
  ctx.strokeStyle = "rgba(150,230,255,0.95)"; ctx.lineWidth = 1.8; ctx.beginPath();
  for (let x = x0; x <= x1; x += 1) {
    const tau = t - 3 + ((x - x0) / (x1 - x0)) * 3;
    const y = yc + eegSig(tau);
    if (x === x0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke(); ctx.restore();
};

const drawClock = (ctx: CanvasRenderingContext2D, t: number) => {
  const a = win(t, tb(40), tb(47), 0.5, 0.8);
  if (a <= 0) return;
  const h = Math.round(48 * sm(ramp(t, tb(40, 1), tb(43, 2))));
  ctx.save(); ctx.globalAlpha = a; ctx.textAlign = "right"; ctx.textBaseline = "middle";
  ctx.font = `30px ${SANS}`; ctx.fillStyle = "#c6cfdd"; ctx.fillText(`死后 ${h} 小时`, 1840, 95);
  ctx.font = `21px ${SANS}`; ctx.fillStyle = "#7d889b"; ctx.fillText("示意", 1840, 132);
  ctx.restore();
};

const drawRefs = (ctx: CanvasRenderingContext2D, t: number) => {
  const a = win(t, REF_S, REF_E, 0.9, 0.6);
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a;
  ctx.fillStyle = "#04060c"; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.font = `64px ${SERIF}`; (ctx as any).letterSpacing = "14px"; ctx.fillStyle = "#f2c27b"; ctx.fillText("死亡", 967, 230);
  (ctx as any).letterSpacing = "1px";
  ctx.font = `24px ${SANS}`; ctx.fillStyle = "#7d889b"; ctx.fillText("出处", 960, 320);
  ctx.font = `27px ${SANS}`;
  REFS.forEach((r, i) => { ctx.fillStyle = i >= REFS.length - 2 ? "#8c96a8" : "#c6cfdd"; ctx.fillText(r, 960, 390 + i * 58); });
  ctx.restore();
};

// ---------- 一帧 ----------
const drawFrame = (ctx: CanvasRenderingContext2D, tNew: number, frame: number, off: HTMLCanvasElement, glow: HTMLCanvasElement) => {
  const t = toOld(tNew);   // 画面按旧画面时间画
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = "#03050a"; ctx.fillRect(0, 0, W, H);

  const st = tiltState(t);
  const tilting = t >= tb(59, 2);
  const planeA = 1 - sm(ramp(t, tb(74, 0.5), tb(75, 2)));
  let sphereScreen: { x: number; y: number; k: number } | null = null;

  if (!tilting) {
    const cam = camera(t);
    ctx.setTransform(cam.z, 0, 0, cam.z, 960 - cam.cx * cam.z, 540 - cam.cy * cam.z);
    drawWorld(ctx, t);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  } else if (planeA > 0.003) {
    const o = off.getContext("2d")!;
    o.setTransform(1, 0, 0, 1, 0, 0); o.globalAlpha = 1; o.globalCompositeOperation = "source-over";
    drawWorld(o, t);
    const h = sphereH(t), sa = sphereA(t);
    if (h < 0) sphereScreen = drawSphere(ctx, st, t, h, sa * 0.8);
    // 一条条横带，把整张世界画成一张向后倒的纸
    ctx.globalAlpha = planeA * (h < 0 && sa > 0 ? 0.86 : 1);
    const rows = 4;
    for (let v = 0; v < H; v += rows) {
      const a = planePt(st, 0, v), b = planePt(st, 0, v + rows);
      const x0 = a.x, w = W * st.s * a.k;
      ctx.drawImage(off, 0, v, W, rows, x0, a.y, w, Math.max(0.6, b.y - a.y + 0.6));
    }
    ctx.globalAlpha = 1;
    // 纸的边
    const e = sm(ramp(t, tb(59, 2), tb(61)));
    if (e > 0) {
      const cs = [planePt(st, 0, 0), planePt(st, W, 0), planePt(st, W, H), planePt(st, 0, H)];
      ctx.strokeStyle = `rgba(140,160,200,${0.5 * e * planeA})`; ctx.lineWidth = 1.5;
      ctx.beginPath(); cs.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath(); ctx.stroke();
    }
    // 球与平面相交的圆
    if (Math.abs(h) < SPH_R && sa > 0) {
      const r = Math.sqrt(SPH_R * SPH_R - h * h) / st.s;
      ctx.beginPath();
      for (let k = 0; k <= 64; k++) {
        const ph = (k / 64) * Math.PI * 2;
        const p = planePt(st, SPH_U + r * Math.cos(ph), SPH_V + r * Math.sin(ph));
        if (k === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
      }
      ctx.closePath();
      ctx.fillStyle = `rgba(170,140,255,${0.22 * sa})`; ctx.fill();
      ctx.strokeStyle = `rgba(200,180,255,${0.95 * sa})`; ctx.lineWidth = 3; ctx.stroke();
    }
    if (h >= 0) sphereScreen = drawSphere(ctx, st, t, h, sa);
    drawAxes(ctx, st, t, planeA);
  }

  // 光晕：只让亮的东西发光
  const g = glow.getContext("2d")!;
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
  g.filter = "none"; g.clearRect(0, 0, glow.width, glow.height);
  g.filter = "blur(3px) brightness(0.85) contrast(2.4)";
  g.drawImage(ctx.canvas, 0, 0, glow.width, glow.height);
  g.filter = "none";
  ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.6;
  ctx.drawImage(glow, 0, 0, W, H);
  ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;

  // 中阴的明光（屏幕空间，从脑的位置亮起）
  const ml = win(t, tb(34), tb(39, 1.5), 2.0, 1.4);
  if (ml > 0) {
    const cam = camera(t);
    const sx = 960, sy = 540 + (GROUND - 21 * FH - cam.cy) * cam.z;
    const r = 220 + 520 * sm(ramp(t, tb(34), tb(37)));
    const gg = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
    gg.addColorStop(0, `rgba(255,252,240,${0.55 * ml})`); gg.addColorStop(0.4, `rgba(240,235,220,${0.18 * ml})`); gg.addColorStop(1, "rgba(240,235,220,0)");
    ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
  }

  // 三魂段 2026-12-11 用户要求去掉：不再画地魂、人魂、天魂的标签
  drawLastLight(ctx, t);
  drawTitleCard(ctx, t);
  drawEEG(ctx, t);
  drawClock(ctx, t);
  drawNotes(ctx, tNew);
  drawQuotes(ctx, tNew);
  drawRefs(ctx, t);

  // 暗角
  const vg = ctx.createRadialGradient(960, 540, 420, 960, 540, 1150);
  vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,0.55)");
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  // 字幕区保持干净：底部压暗
  const sb = ctx.createLinearGradient(0, 870, 0, H);
  sb.addColorStop(0, "rgba(3,5,10,0)"); sb.addColorStop(0.45, "rgba(3,5,10,0.82)"); sb.addColorStop(1, "rgba(3,5,10,0.92)");
  ctx.fillStyle = sb; ctx.fillRect(0, 870, W, H - 870);
  drawSub(ctx, tNew);
  drawFilm(ctx, frame, 0.045);
};

// 长、宽、高：平面只有前两个
const drawAxes = (ctx: CanvasRenderingContext2D, st: ReturnType<typeof tiltState>, t: number, planeA: number) => {
  const a = win(t, tb(66), tb(68, 2), 0.6, 0.8) * planeA;
  if (a <= 0) return;
  const o = planePt(st, 260, 960);
  const ux = planePt(st, 260 + 220, 960), vy = planePt(st, 260, 960 - 260);
  const L = 150 * o.k;
  const up = { x: o.x, y: o.y - L * Math.sin(st.th) - 0 };
  const arrow = (p: { x: number; y: number }, col: string, label: string) => {
    ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.lineTo(p.x, p.y); ctx.stroke();
    const ang = Math.atan2(p.y - o.y, p.x - o.x);
    ctx.beginPath(); ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x - 14 * Math.cos(ang - 0.4), p.y - 14 * Math.sin(ang - 0.4));
    ctx.lineTo(p.x - 14 * Math.cos(ang + 0.4), p.y - 14 * Math.sin(ang + 0.4)); ctx.closePath(); ctx.fill();
    ctx.font = `28px ${SERIF}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(label, p.x + 26 * Math.cos(ang), p.y + 26 * Math.sin(ang));
  };
  ctx.save(); ctx.globalAlpha = a;
  arrow(ux, "rgba(180,195,220,0.9)", "长");
  arrow(vy, "rgba(180,195,220,0.9)", "宽");
  arrow(up, "rgba(195,175,255,1)", "高");
  ctx.restore();
};

// 三魂的标注（天元的眼光）
const drawSoulLabels = (ctx: CanvasRenderingContext2D, st: ReturnType<typeof tiltState>, t: number, sph: { x: number; y: number; k: number } | null) => {
  if (t < tb(68, 2) || t > tb(75)) return;
  const out = 1 - sm(ramp(t, tb(74), tb(74, 2)));
  const label = (ax: number, ay: number, lx: number, ly: number, text: string, col: string, a: number) => {
    if (a <= 0) return;
    ctx.save(); ctx.globalAlpha = a;
    ctx.strokeStyle = `rgba(${col},0.6)`; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(lx, ly); ctx.stroke();
    ctx.fillStyle = `rgba(${col},1)`; ctx.beginPath(); ctx.arc(ax, ay, 4, 0, Math.PI * 2); ctx.fill();
    ctx.font = `40px ${SERIF}`; (ctx as any).letterSpacing = "6px"; ctx.textAlign = lx < ax ? "right" : "left"; ctx.textBaseline = "middle";
    ctx.shadowColor = "rgba(0,0,0,0.9)"; ctx.shadowBlur = 10;
    ctx.fillText(text, lx + (lx < ax ? -10 : 12), ly);
    ctx.restore();
  };
  const base = planePt(st, 960, GROUND - 40);
  label(base.x, base.y, base.x - 230, base.y + 70, "地魂", "255,200,120", out * sm(ramp(t, tb(69), tb(69, 1))));
  const top = planePt(st, 960, GROUND - 21 * FH);
  const sp = sm(ramp(t, tb(70), tb(70, 0.6)));
  if (sp > 0 && out > 0) {
    const pulse = 0.6 + 0.4 * Math.sin((t - tb(70)) * 6);
    const g = ctx.createRadialGradient(top.x, top.y, 0, top.x, top.y, 30);
    g.addColorStop(0, `rgba(235,250,255,${sp * out * pulse})`); g.addColorStop(1, "rgba(150,230,255,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(top.x, top.y, 30, 0, Math.PI * 2); ctx.fill();
  }
  label(top.x, top.y, top.x - 260, top.y - 60, "人魂", "200,240,255", out * sp);
  if (sph) label(sph.x + 0, sph.y - 0, sph.x + 210, sph.y - 120, "天魂", "205,185,255", out * sm(ramp(t, tb(71), tb(71, 1))));
};

// 最后还亮着的那一盏：一扇窗，落在一开始那条线上
const drawLastLight = (ctx: CanvasRenderingContext2D, t: number) => {
  const a = win(t, tb(75), REF_S + 0.9, 1.6, 0.9);
  if (a <= 0) return;
  const y = 560;
  const lg = ctx.createLinearGradient(560, 0, 1360, 0);
  lg.addColorStop(0, "rgba(120,225,255,0)"); lg.addColorStop(0.5, `rgba(120,225,255,${0.45 * a})`); lg.addColorStop(1, "rgba(120,225,255,0)");
  ctx.strokeStyle = lg; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(560, y); ctx.lineTo(1360, y); ctx.stroke();
  const pulse = 0.92 + 0.08 * Math.sin(t * 1.6);
  const g = ctx.createRadialGradient(960, y - 22, 0, 960, y - 22, 160);
  g.addColorStop(0, `rgba(255,205,130,${0.45 * a * pulse})`); g.addColorStop(1, "rgba(255,190,110,0)");
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(960, y - 22, 160, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = `rgba(255,210,140,${a * pulse})`; ctx.fillRect(960 - 28, y - 36, 56, 28);
};

// ---------- 组件 ----------
const ALL_SANS = VO_SUBS.map((s) => s.text).join("") + NOTES.map((n) => n.lines.join("") + n.src).join("") + REFS.join("") + "死后小时示意脑电呼吸机死亡心跳停止不可逆地出处0123456789COFe";
const ALL_SERIF = QUOTES.map((q) => q.lines.join("")).join("") + "地魂人魂天魂长宽高死亡";

const DeathCanvas: React.FC = () => {
  const ref = useRef<HTMLCanvasElement>(null);
  const offRef = useRef<HTMLCanvasElement | null>(null);
  const glowRef = useRef<HTMLCanvasElement | null>(null);
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("第05期字体"));
  useLayoutEffect(() => {
    Promise.all([
      document.fonts.load(`46px ${SANS}`, ALL_SANS),
      document.fonts.load(`66px ${SERIF}`, ALL_SERIF),
      document.fonts.load(`210px ${TITLE_FONT}`, "死亡"),
      document.fonts.load(`44px ${SUB_FONT}`, "一瞬间，还是一段路？"),
    ]).then(() => { setReady(true); continueRender(handle); });
  }, [handle]);
  useLayoutEffect(() => {
    if (!ready || !ref.current) return;
    if (!offRef.current) { offRef.current = document.createElement("canvas"); offRef.current.width = W; offRef.current.height = H; }
    if (!glowRef.current) { glowRef.current = document.createElement("canvas"); glowRef.current.width = W / 4; glowRef.current.height = H / 4; }
    const ctx = ref.current.getContext("2d")!;
    drawFrame(ctx, frame / fps, frame, offRef.current, glowRef.current);
  }, [frame, fps, ready]);
  return <canvas ref={ref} width={W} height={H} style={{ width: "100%", height: "100%" }} />;
};

export const Death: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#03050a" }}>
    <Sequence durationInFrames={Math.round(OUTRO_S * 30)}>
      <DeathCanvas />
    </Sequence>
    <Sequence from={Math.round(OUTRO_S * 30)} durationInFrames={Math.round(OUTRO_DUR * 30)}>
      <Outro />
    </Sequence>
  </AbsoluteFill>
);

export const DEATH_PRE = PRE;
