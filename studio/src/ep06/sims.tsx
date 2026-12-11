// EP06 代码画面：二十个问题（一百万个点每次砍一半）、麦克斯韦妖（真实粒子模拟）、费曼的翻倍格子。
// 全部确定性：同一帧永远画出同一张图（Remotion 分块渲染要求）。
import React, { useLayoutEffect, useMemo, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { clamp, easeInOut, rng } from "../components/anim";
import { Bit, FONT_EN, P6, between } from "./kit";
import { Img } from "remotion";

// ───────────────────────── 二十个问题 ─────────────────────────
const NQ = 1024; // 1024 × 1024 = 1,048,576 ≈ 一百万
export const TQ_TARGET = [683, 291];
const rectAt = (k: number) => {
  const kx = Math.ceil(k / 2), ky = Math.floor(k / 2);
  const wx = NQ >> kx, wy = NQ >> ky;
  const x0 = Math.floor(TQ_TARGET[0] / wx) * wx, y0 = Math.floor(TQ_TARGET[1] / wy) * wy;
  return { x0, y0, wx, wy };
};

/** k = 已问的题数（整数），p = 第 k+1 题的进度 0..1；cam = 镜头连续进度（题数，可小数）；sx, sy = 网格中心在屏幕上的位置 */
export const TwentyQ: React.FC<{ k: number; p: number; cam: number; sx?: number; sy?: number; dot?: number }> = ({ k, p, cam, sx = 960, sy = 540, dot = 0 }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const W = 1920, H = 1080;
  // 镜头：让“还活着的那块”的长边占屏幕约 700px；最多放大到一个点 ≈ 90px
  const ka = Math.min(Math.floor(cam), 20), kp = ka >= 20 ? 0 : cam - ka;
  const lmax = (j: number) => 10 - Math.floor(Math.min(j, 20) / 2); // log2(长边)
  const size = Math.pow(2, lmax(ka) + (lmax(ka + 1) - lmax(ka)) * kp);
  const s = Math.min(700 / size, 90);
  const r0 = rectAt(ka), r1 = rectAt(Math.min(ka + 1, 20));
  const cx = (r0.x0 + r0.wx / 2) * (1 - kp) + (r1.x0 + r1.wx / 2) * kp;
  const cy = (r0.y0 + r0.wy / 2) * (1 - kp) + (r1.y0 + r1.wy / 2) * kp;
  useLayoutEffect(() => {
    const g = ref.current!.getContext("2d")!;
    const img = g.createImageData(W, H);
    const d = img.data;
    const A = rectAt(Math.min(k, 20)), B = rectAt(Math.min(k + 1, 20));
    const fadeOut = 1 - p;
    // 远看：屏幕上 6px 间距的细点阵（像 LED 屏），每个点取它底下那个人的状态；
    // 推近到一个人 ≥ 4px 时，换成一人一个点——两种画法在 s = 6 时间距、点大小完全一样，无缝衔接。
    const P = 6, cell = s >= P;
    const pitch = cell ? s : P, rad = 0.34 * pitch;
    const liveAt = (ix: number, iy: number) => {
      if (ix < 0 || iy < 0 || ix >= NQ || iy >= NQ) return -1;
      const inA = ix >= A.x0 && ix < A.x0 + A.wx && iy >= A.y0 && iy < A.y0 + A.wy;
      const inB = ix >= B.x0 && ix < B.x0 + B.wx && iy >= B.y0 && iy < B.y0 + B.wy;
      return k >= 20 ? (inA ? 1 : 0) : inB ? 1 : inA ? fadeOut : 0;
    };
    for (let py = 0; py < H; py++) {
      let cyp: number, iy: number;
      if (cell) { const gy = (py + 0.5 - sy) / s + cy; iy = Math.floor(gy); cyp = (iy + 0.5 - cy) * s + sy; }
      else { const j = Math.floor(py / P); cyp = j * P + P / 2; iy = Math.floor((cyp - sy) / s + cy); }
      const dy = py + 0.5 - cyp;
      for (let px = 0; px < W; px++) {
        const o = (py * W + px) * 4;
        let r = 5, gg = 7, b = 14;
        let cxp: number, ix: number;
        if (cell) { const gx = (px + 0.5 - sx) / s + cx; ix = Math.floor(gx); cxp = (ix + 0.5 - cx) * s + sx; }
        else { const i = Math.floor(px / P); cxp = i * P + P / 2; ix = Math.floor((cxp - sx) / s + cx); }
        const dx = px + 0.5 - cxp;
        const q = dx * dx + dy * dy;
        if (q < (rad + 1) * (rad + 1)) {
          const live = liveAt(ix, iy);
          if (live >= 0) {
            const cov = clamp(rad + 0.5 - Math.sqrt(q));
            const L = live * cov, D = (1 - live) * cov * 0.16;
            r += 250 * L + 70 * D; gg += 204 * L + 80 * D; b += 138 * L + 104 * D;
          }
        }
        d[o] = r; d[o + 1] = gg; d[o + 2] = b; d[o + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
  }, [k, p, s, cx, cy, sx, sy]);
  const tx = sx + (TQ_TARGET[0] + 0.5 - cx) * s, ty = sy + (TQ_TARGET[1] + 0.5 - cy) * s;
  return (
    <AbsoluteFill>
      <canvas ref={ref} width={W} height={H} style={{ width: W, height: H, display: "block" }} />
      {dot > 0 && <Bit x={tx} y={ty} r={Math.max(6, s * 0.3)} on={dot} />}
    </AbsoluteFill>
  );
};

// ───────────────────────── 麦克斯韦妖 ─────────────────────────
export const BOX = { x0: 420, x1: 1500, y0: 330, y1: 850, mid: 960, d0: 490, d1: 690 };
const NP = 80;
type Sim = { st: Float32Array[]; pass: number[] };
const SIM: Sim = { st: [], pass: [] };
let FAST_TH = 0;
const initSim = () => {
  const r = rng(61);
  const s = new Float32Array(NP * 4);
  const sp: number[] = [];
  for (let i = 0; i < NP; i++) {
    const v = 230 * Math.sqrt(-2 * Math.log(1 - r() * 0.999));
    const a = r() * Math.PI * 2;
    s[i * 4] = BOX.x0 + 20 + r() * (BOX.x1 - BOX.x0 - 40);
    s[i * 4 + 1] = BOX.y0 + 20 + r() * (BOX.y1 - BOX.y0 - 40);
    s[i * 4 + 2] = v * Math.cos(a); s[i * 4 + 3] = v * Math.sin(a);
    sp.push(v);
  }
  sp.sort((a, b) => a - b);
  FAST_TH = sp[NP >> 1];
  SIM.st.push(s);
  SIM.pass.push(-99);
};
/** τ = 镜头内时间；wallAt = 隔墙出现；ruleAt = 小妖精开始放行 */
export const simAt = (tau: number, wallAt: number, ruleAt: number) => {
  if (!SIM.st.length) initSim();
  const f = Math.max(0, Math.round(tau * 30));
  const dt = 1 / 30, sub = 3, h = dt / sub;
  while (SIM.st.length <= f) {
    const n = SIM.st.length;
    const T = n * dt;
    const s = new Float32Array(SIM.st[n - 1]);
    let last = SIM.pass[n - 1];
    for (let k = 0; k < sub; k++) {
      for (let i = 0; i < NP; i++) {
        let x = s[i * 4], y = s[i * 4 + 1], vx = s[i * 4 + 2], vy = s[i * 4 + 3];
        const nx = x + vx * h, ny = y + vy * h;
        const R = 7;
        if (T >= wallAt && (x - BOX.mid) * (nx - BOX.mid) <= 0 && x !== nx) {
          const inDoor = ny > BOX.d0 + R && ny < BOX.d1 - R;
          const v2 = Math.hypot(vx, vy);
          const ok = T >= ruleAt && inDoor && ((vx > 0 && v2 > FAST_TH) || (vx < 0 && v2 <= FAST_TH));
          if (ok) last = T; else vx = -vx;
        }
        x += vx * h; y += vy * h;
        if (x < BOX.x0 + R) { x = BOX.x0 + R; vx = Math.abs(vx); }
        if (x > BOX.x1 - R) { x = BOX.x1 - R; vx = -Math.abs(vx); }
        if (y < BOX.y0 + R) { y = BOX.y0 + R; vy = Math.abs(vy); }
        if (y > BOX.y1 - R) { y = BOX.y1 - R; vy = -Math.abs(vy); }
        s[i * 4] = x; s[i * 4 + 1] = y; s[i * 4 + 2] = vx; s[i * 4 + 3] = vy;
      }
    }
    SIM.st.push(s); SIM.pass.push(last);
  }
  return { s: SIM.st[f], last: SIM.pass[f], T: f * dt };
};

/** 玻璃盒 + 分子 + 门 + 门上的眼睛。eq = 强制把两边的冷暖抹平（删掉记忆、热量交回去） */
export const DemonBox: React.FC<{ tau: number; wallAt: number; ruleAt: number; eye?: number; eq?: number; labels?: number }> = ({ tau, wallAt, ruleAt, eye = 1, eq = 0, labels = 0 }) => {
  const { s, last, T } = simAt(tau, wallAt, ruleAt);
  let lv = 0, ln = 0, rv = 0, rn = 0;
  for (let i = 0; i < NP; i++) {
    const v = Math.hypot(s[i * 4 + 2], s[i * 4 + 3]);
    if (s[i * 4] < BOX.mid) { lv += v; ln++; } else { rv += v; rn++; }
  }
  const diff = clamp(((rn ? rv / rn : 0) - (ln ? lv / ln : 0)) / 160, -1, 1) * (1 - eq);
  const wall = clamp((T - wallAt) / 0.5);
  const open = T >= ruleAt && T - last < 0.18 ? 1 : 0;
  const W = BOX.x1 - BOX.x0, Hh = BOX.y1 - BOX.y0;
  return (
    <AbsoluteFill>
      {/* 两边的冷暖 */}
      <div style={{ position: "absolute", left: BOX.x0, top: BOX.y0, width: W / 2, height: Hh, background: `radial-gradient(ellipse at 50% 60%, rgba(${diff < 0 ? "255,140,60" : "80,150,255"},${0.32 * Math.abs(diff)}), rgba(0,0,0,0))` }} />
      <div style={{ position: "absolute", left: BOX.mid, top: BOX.y0, width: W / 2, height: Hh, background: `radial-gradient(ellipse at 50% 60%, rgba(${diff > 0 ? "255,140,60" : "80,150,255"},${0.32 * Math.abs(diff)}), rgba(0,0,0,0))` }} />
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <radialGradient id="mw-fast"><stop offset="0" stopColor="#fff3dc" /><stop offset="0.5" stopColor="#ffb25a" /><stop offset="1" stopColor="#ff8a3a" stopOpacity="0" /></radialGradient>
          <radialGradient id="mw-slow"><stop offset="0" stopColor="#eef6ff" /><stop offset="0.5" stopColor="#8fc0ff" /><stop offset="1" stopColor="#5d97ff" stopOpacity="0" /></radialGradient>
        </defs>
        <rect x={BOX.x0} y={BOX.y0} width={W} height={Hh} rx={6} fill="rgba(255,255,255,0.02)" stroke="rgba(230,240,255,0.55)" strokeWidth={2} />
        <rect x={BOX.x0 + 6} y={BOX.y0 + 6} width={W - 12} height={Hh - 12} rx={4} fill="none" stroke="rgba(230,240,255,0.12)" strokeWidth={1} />
        {wall > 0 && (
          <g opacity={wall}>
            <line x1={BOX.mid} y1={BOX.y0} x2={BOX.mid} y2={BOX.d0} stroke="rgba(230,240,255,0.6)" strokeWidth={3} />
            <line x1={BOX.mid} y1={BOX.d1} x2={BOX.mid} y2={BOX.y1} stroke="rgba(230,240,255,0.6)" strokeWidth={3} />
            {open ? (
              <line x1={BOX.mid} y1={BOX.d0} x2={BOX.mid + 60} y2={BOX.d0 + 30} stroke="rgba(255,226,170,0.95)" strokeWidth={3} />
            ) : (
              <line x1={BOX.mid} y1={BOX.d0} x2={BOX.mid} y2={BOX.d1} stroke="rgba(255,226,170,0.8)" strokeWidth={3} />
            )}
          </g>
        )}
        {Array.from({ length: NP }, (_, i) => {
          const v = Math.hypot(s[i * 4 + 2], s[i * 4 + 3]);
          const fast = v > FAST_TH;
          return <circle key={i} cx={s[i * 4]} cy={s[i * 4 + 1]} r={fast ? 13 : 11} fill={`url(#mw-${fast ? "fast" : "slow"})`} />;
        })}
      </svg>
      {eye > 0 && wall > 0 && (
        <Img src={P6("eye_L163.png")} style={{ position: "absolute", left: BOX.mid - 122, top: BOX.y0 - 140, height: 120, opacity: eye * wall, filter: "sepia(0.25) contrast(1.1)", transform: `scaleY(${T - last < 0.18 && T >= ruleAt ? 0.85 : 1})`, transformOrigin: "50% 60%" }} />
      )}
      {labels > 0 && (
        <>
          <div style={{ position: "absolute", left: BOX.x0, width: W / 2, top: BOX.y1 + 22, textAlign: "center", fontFamily: '"Noto Serif SC"', fontSize: 34, letterSpacing: 10, color: "rgba(160,200,255,0.9)", opacity: labels }}>冷</div>
          <div style={{ position: "absolute", left: BOX.mid, width: W / 2, top: BOX.y1 + 22, textAlign: "center", fontFamily: '"Noto Serif SC"', fontSize: 34, letterSpacing: 10, color: "rgba(255,180,120,0.95)", opacity: labels }}>热</div>
        </>
      )}
    </AbsoluteFill>
  );
};

// ───────────────────────── 费曼：每多一个粒子，要记的数翻一倍 ─────────────────────────
/** n = 粒子数；heat = 0..1 烧红程度。格子一共 2^n 个，每加一个粒子，所有格子再对半分 */
export const Doubling: React.FC<{ n: number; heat: number; x: number; y: number; size: number }> = ({ n, heat, x, y, size }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const S = size;
  const nn = Math.floor(n);
  useLayoutEffect(() => {
    const g = ref.current!.getContext("2d")!;
    g.clearRect(0, 0, S, S);
    const r = rng(1000 + Math.min(nn, 40));
    if (nn <= 16) {
      const kx = Math.ceil(nn / 2), ky = Math.floor(nn / 2);
      const cxn = 1 << kx, cyn = 1 << ky;
      const cw = S / cxn, ch = S / cyn;
      for (let j = 0; j < cyn; j++) for (let i = 0; i < cxn; i++) {
        const v = 0.25 + 0.75 * r();
        g.fillStyle = `rgba(255,${Math.round(214 - 130 * heat)},${Math.round(150 - 120 * heat)},${0.3 + 0.6 * v})`;
        g.fillRect(i * cw, j * ch, cw, ch);
      }
      const la = clamp(1 - nn / 16) * 0.8;
      if (la > 0.02) {
        g.strokeStyle = `rgba(20,14,8,${la})`; g.lineWidth = Math.max(0.6, 2.2 - nn * 0.12);
        g.beginPath();
        for (let i = 0; i <= cxn; i++) { g.moveTo(i * cw, 0); g.lineTo(i * cw, S); }
        for (let j = 0; j <= cyn; j++) { g.moveTo(0, j * ch); g.lineTo(S, j * ch); }
        g.stroke();
      }
    } else {
      const img = g.createImageData(S, S); const d = img.data;
      for (let i = 0; i < S * S; i++) {
        const v = 0.25 + 0.75 * r();
        const a = 0.18 + 0.5 * v + 0.3 * heat;
        d[i * 4] = 255 * Math.min(1, a + 0.2); d[i * 4 + 1] = (200 - 140 * heat) * a; d[i * 4 + 2] = (130 - 110 * heat) * a; d[i * 4 + 3] = 255;
      }
      g.putImageData(img, 0, 0);
    }
  }, [nn, heat, S]);
  return (
    <div style={{ position: "absolute", left: x - S / 2, top: y - S / 2, width: S, height: S, boxShadow: `0 0 ${60 + 140 * heat}px rgba(255,${Math.round(150 - 100 * heat)},60,${0.25 + 0.5 * heat})`, outline: "1px solid rgba(255,230,190,0.35)" }}>
      <canvas ref={ref} width={S} height={S} style={{ width: S, height: S, display: "block" }} />
    </div>
  );
};

/** 2^n 的写法：小的写全，大的写成 a × 10^b */
export const pow2 = (n: number) => {
  if (n <= 40) return (BigInt(2) ** BigInt(n)).toLocaleString("en-US");
  const l = n * Math.log10(2), e = Math.floor(l), m = Math.pow(10, l - e);
  return `${m.toFixed(1)} × 10${sup(e)}`;
};
const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
export const sup = (n: number) => String(n).split("").map((c) => SUP[+c]).join("");

/** 文字型计数（等宽数字） */
export const Num: React.FC<{ text: string; x: number; y: number; size?: number; o?: number; color?: string; align?: "left" | "right" | "center" }> = ({ text, x, y, size = 48, o = 1, color = "rgba(255,236,200,0.95)", align = "left" }) =>
  o <= 0 ? null : (
    <div style={{ position: "absolute", left: align === "left" ? x : align === "center" ? x - 600 : undefined, width: align === "center" ? 1200 : undefined, textAlign: align === "center" ? "center" : undefined, right: align === "right" ? 1920 - x : undefined, top: y, fontFamily: FONT_EN, fontSize: size, letterSpacing: 2, color, opacity: o, fontVariantNumeric: "lining-nums tabular-nums", textShadow: "0 2px 18px rgba(0,0,0,0.5)", whiteSpace: "pre" }}>{text}</div>
  );

export const useOnce = <T,>(f: () => T) => useMemo(f, []);
export { easeInOut, between };
