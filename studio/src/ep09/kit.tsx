// EP09 共用件：一个人的四层（身 · 迹 · 我 · 观）。
// 身 = 一条脉搏线；迹 = 灯箱上的一卷胶片（格子里是库里的小照片）；我 = 一团小火；观 = 一片没有边的光。
// 风格 D：真实的胶片、烛火、光；一屏一主体；字少。
import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { clamp, easeInOut, easeOut, rng } from "../components/anim";
import { between, ease, lerp, FONT_KAI, FONT_NOTE, GOLD } from "../ep08/kit";

export { Cam, Say, Aside8, Src, Orb, between, ease, lerp, FONT_KAI, FONT_NOTE, FONT_EN, GOLD } from "../ep08/kit";
export { clamp, easeInOut, easeOut };

export const P9 = (f: string) => staticFile(`EP09_记忆/assets/pack/${f}`);

/** 背景板：慢推（可指定推向哪一点） */
export const Plate9: React.FC<{ src: string; t: number; t0: number; t1: number; zoom?: [number, number]; ox?: number; oy?: number; pan?: [number, number]; filter?: string }> = ({
  src, t, t0, t1, zoom = [1.0, 1.06], ox = 960, oy = 540, pan = [0, 0], filter,
}) => {
  const k = easeInOut(between(t, t0, t1));
  const z = zoom[0] + (zoom[1] - zoom[0]) * k;
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <Img src={P9(src)} style={{ width: 1920, height: 1080, objectFit: "cover", transform: `translate(${pan[0] * k}px, ${pan[1] * k}px) scale(${z})`, transformOrigin: `${ox}px ${oy}px`, filter }} />
    </AbsoluteFill>
  );
};

/** 暗底（暖） */
export const Dark: React.FC<{ warm?: number }> = ({ warm = 1 }) => (
  <AbsoluteFill style={{ background: `radial-gradient(ellipse 75% 70% at 50% 48%, rgba(${28 + 10 * warm},${22 + 4 * warm},${18},1) 0%, #0b0907 62%, #040303 100%)` }} />
);

// ───────────────────────── 迹：胶片 ─────────────────────────
export const MEMS = ["L109", "L176", "L193", "L239", "L115", "L135", "L170", "L172", "L014", "L035", "L147", "L089", "L096", "L118", "L182", "L045", "L012", "L136", "L214", "L102"];
export type Cell = { img?: string; fade?: number; blank?: number; empty?: number; glow?: number; swap?: string; swapK?: number; tint?: number; o?: number };

/** 一卷胶片：fw 每格宽；offset 往左走了多少像素；cells 每格的状态 */
export const Film: React.FC<{ x: number; y: number; fw?: number; cells: Cell[]; offset?: number; o?: number; light?: number; width?: number }> = ({
  x, y, fw = 300, cells, offset = 0, o = 1, light = 1, width = 1920,
}) => {
  if (o <= 0) return null;
  const fh = fw * 0.75, gap = fw * 0.07, rail = fw * 0.16;
  const H = fh + 2 * rail;
  const W = cells.length * (fw + gap) + gap;
  const hole = Math.max(6, fw * 0.045);
  const holes = `repeating-linear-gradient(90deg, rgba(0,0,0,0) 0px, rgba(0,0,0,0) ${hole * 1.1}px, rgba(255,236,200,${0.85 * light}) ${hole * 1.1}px, rgba(255,236,200,${0.85 * light}) ${hole * 2.3}px, rgba(0,0,0,0) ${hole * 2.3}px, rgba(0,0,0,0) ${hole * 3.4}px)`;
  return (
    <div style={{ position: "absolute", left: x, top: y - H / 2, width, height: H, opacity: o, overflow: "visible" }}>
      {/* 灯箱的光，从胶片后面透出来 */}
      <div style={{ position: "absolute", left: -200, right: -200, top: -H * 0.6, bottom: -H * 0.6, background: `radial-gradient(ellipse 60% 50% at 50% 50%, rgba(255,214,150,${0.22 * light}) 0%, rgba(255,190,110,${0.06 * light}) 55%, rgba(0,0,0,0) 80%)` }} />
      <div style={{ position: "absolute", left: -offset, top: 0, width: W, height: H, background: "linear-gradient(180deg, #1c130b 0%, #24180e 50%, #1a1109 100%)", boxShadow: "0 18px 40px rgba(0,0,0,0.6)", borderRadius: 3 }}>
        {[0, H - rail].map((ty) => (
          <div key={ty} style={{ position: "absolute", left: 0, width: W, top: ty + rail * 0.3, height: rail * 0.4, backgroundImage: holes, borderRadius: 2, opacity: 0.9 }} />
        ))}
        {cells.map((c, i) => {
          const fade = clamp(c.fade ?? 0), blank = clamp(c.blank ?? 0), glow = clamp(c.glow ?? 0), sk = clamp(c.swapK ?? 0);
          const left = gap + i * (fw + gap);
          if (left - offset > width + 50 || left - offset + fw < -50) return null;
          return (
            <div key={i} style={{ position: "absolute", left, top: rail, width: fw, height: fh, background: `rgba(255,240,214,${0.9 * light})`, overflow: "hidden", opacity: c.o ?? 1,
              boxShadow: glow > 0 ? `0 0 ${30 * glow}px ${8 * glow}px rgba(255,206,120,${0.75 * glow})` : undefined }}>
              {c.img && <Img src={P9(`mem_${c.img}.jpg`)} style={{ position: "absolute", width: fw, height: fh, objectFit: "cover",
                filter: `sepia(${0.25 + 0.5 * fade + 0.2 * (c.tint ?? 0)}) saturate(${1 - 0.8 * fade}) contrast(${1 - 0.45 * fade}) brightness(${(0.95 + 0.4 * fade) * (0.75 + 0.25 * light)})`, opacity: 1 - 0.55 * fade }} />}
              {c.swap && sk > 0 && (
                <Img src={P9(`mem_${c.swap}.jpg`)} style={{ position: "absolute", width: fw, height: fh, objectFit: "cover", clipPath: `inset(0 ${100 * (1 - easeInOut(sk))}% 0 0)`, filter: "sepia(0.3) saturate(1.15) hue-rotate(-8deg)" }} />
              )}
              {c.swap && sk > 0 && sk < 1 && <div style={{ position: "absolute", top: 0, bottom: 0, left: fw * easeInOut(sk) - 3, width: 6, background: "rgba(255,244,220,0.9)", boxShadow: "0 0 14px 4px rgba(255,220,160,0.8)" }} />}
              {blank > 0 && <div style={{ position: "absolute", inset: 0, background: `rgba(252,246,234,${blank})` }} />}
              {(c.empty ?? 0) > 0 && <div style={{ position: "absolute", inset: 0, background: `rgba(38,27,16,${clamp(c.empty ?? 0)})` }} />}
              {glow > 0 && <div style={{ position: "absolute", inset: 0, background: `radial-gradient(circle, rgba(255,236,190,${0.35 * glow}) 0%, rgba(255,236,190,0) 70%)` }} />}
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ───────────────────────── 我：一团小火 ─────────────────────────
export const Flame: React.FC<{ x: number; y: number; s?: number; t: number; o?: number; jump?: number; glow?: number }> = ({ x, y, s = 1, t, o = 1, jump = 0, glow = 1 }) => {
  if (o <= 0) return null;
  const fl = 1 + 0.07 * Math.sin(t * 11.3) + 0.05 * Math.sin(t * 6.1 + 1.3) + 0.03 * Math.sin(t * 17.9) + 0.35 * jump;
  const sw = 4 * Math.sin(t * 4.3) + 2 * Math.sin(t * 9.7);
  const h = 150 * fl, w = 54;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: 0, height: 0, opacity: o, transform: `scale(${s})` }}>
      <div style={{ position: "absolute", left: -520, top: -600, width: 1040, height: 1040, borderRadius: "50%", background: `radial-gradient(circle, rgba(255,186,96,${0.34 * glow}) 0%, rgba(255,150,70,${0.12 * glow}) 30%, rgba(255,140,60,0) 62%)` }} />
      <div style={{ position: "absolute", left: -w * 0.9, top: -h * 1.08, width: w * 1.8, height: h * 1.15, borderRadius: "50% 50% 45% 45% / 72% 72% 28% 28%", transform: `skewX(${sw * 0.7}deg)`, transformOrigin: "50% 100%",
        background: "radial-gradient(ellipse at 50% 78%, rgba(255,170,70,0.55) 0%, rgba(255,120,40,0.18) 55%, rgba(255,100,30,0) 75%)", filter: "blur(8px)" }} />
      <div style={{ position: "absolute", left: -w / 2, top: -h, width: w, height: h, borderRadius: "50% 50% 45% 45% / 72% 72% 28% 28%", transform: `skewX(${sw}deg)`, transformOrigin: "50% 100%",
        background: "radial-gradient(ellipse at 50% 82%, #ffffff 0%, #fff4cf 22%, #ffcf6a 48%, #ff9a3a 70%, rgba(255,110,40,0) 100%)", filter: "blur(2px)" }} />
      <div style={{ position: "absolute", left: -w * 0.18, top: -h * 0.22, width: w * 0.36, height: h * 0.2, borderRadius: "50%", background: "radial-gradient(ellipse, rgba(120,170,255,0.55) 0%, rgba(120,170,255,0) 70%)", filter: "blur(2px)" }} />
    </div>
  );
};

// ───────────────────────── 观：没有边的光 ─────────────────────────
export const Halo: React.FC<{ x: number; y: number; t: number; o?: number; r?: number }> = ({ x, y, t, o = 1, r = 420 }) => {
  if (o <= 0) return null;
  const b = 1 + 0.04 * Math.sin(t * 0.9);
  return (
    <div style={{ position: "absolute", left: x, top: y, width: 0, height: 0, opacity: o, pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: -r * 2.2, top: -r * 2.2, width: r * 4.4, height: r * 4.4, borderRadius: "50%", transform: `rotate(${t * 2}deg) scale(${b})`,
        background: "repeating-conic-gradient(from 0deg, rgba(255,240,205,0.05) 0deg 3deg, rgba(255,240,205,0) 3deg 11deg)", WebkitMaskImage: "radial-gradient(circle, #000 0%, rgba(0,0,0,0.5) 35%, transparent 70%)" }} />
      <div style={{ position: "absolute", left: -r, top: -r, width: 2 * r, height: 2 * r, borderRadius: "50%", transform: `scale(${b})`,
        background: "radial-gradient(circle, rgba(255,252,240,0.95) 0%, rgba(255,240,205,0.55) 12%, rgba(255,226,170,0.2) 34%, rgba(255,210,140,0.06) 60%, rgba(255,210,140,0) 100%)" }} />
    </div>
  );
};

// ───────────────────────── 身：脉搏线 ─────────────────────────
/** 一条心电线，从左往右画；beat 位置跳一下 */
export const pulsePath = (x0: number, x1: number, y: number, amp: number, period: number, phase = 0) => {
  const pts: string[] = [];
  for (let x = x0; x <= x1; x += 4) {
    const u = (((x - x0 + phase) % period) + period) % period / period;
    let v = 0;
    if (u > 0.40 && u < 0.44) v = -0.15 * Math.sin(((u - 0.40) / 0.04) * Math.PI);
    else if (u > 0.47 && u < 0.50) v = 0.25 * ((u - 0.47) / 0.03);
    else if (u >= 0.50 && u < 0.53) v = 0.25 - 1.25 * ((u - 0.5) / 0.03);
    else if (u >= 0.53 && u < 0.56) v = -1.0 + 1.3 * ((u - 0.53) / 0.03);
    else if (u >= 0.56 && u < 0.58) v = 0.3 - 0.3 * ((u - 0.56) / 0.02);
    else if (u > 0.66 && u < 0.76) v = -0.22 * Math.sin(((u - 0.66) / 0.1) * Math.PI);
    pts.push(`${x},${(y + v * amp).toFixed(1)}`);
  }
  return "M " + pts.join(" L ");
};

// ───────────────────────── 四层图 ─────────────────────────
export const LAYER_NAMES = ["身", "迹", "我", "观"] as const;

/** 左侧的“现在讲到哪一层”：四个字竖排，亮的那一个是当前层 */
export const LayerMeter: React.FC<{ on: number[]; o: number; x?: number; y?: number }> = ({ on, o, x = 92, y = 540 }) =>
  o <= 0 ? null : (
    <div style={{ position: "absolute", left: x, top: y - 190, width: 70, height: 380, opacity: o, display: "flex", flexDirection: "column-reverse", alignItems: "center", justifyContent: "space-between" }}>
      <div style={{ position: "absolute", left: 34, top: 20, bottom: 20, width: 1, background: "rgba(242,207,138,0.25)" }} />
      {LAYER_NAMES.map((n, i) => {
        const k = clamp(on[i] ?? 0);
        return (
          <div key={n} style={{ position: "relative", width: 64, height: 64, borderRadius: 32, display: "flex", alignItems: "center", justifyContent: "center",
            background: `rgba(12,10,8,${0.55 + 0.2 * k})`, border: `1px solid rgba(242,207,138,${0.25 + 0.6 * k})`, boxShadow: k > 0 ? `0 0 ${24 * k}px rgba(255,200,120,${0.5 * k})` : undefined,
            fontFamily: FONT_KAI, fontSize: 34, color: `rgba(${lerp(200, 255, k)},${lerp(196, 222, k)},${lerp(186, 160, k)},${0.55 + 0.45 * k})` }}>{n}</div>
        );
      })}
    </div>
  );

/** 一个站着的人的轮廓（高 760，脚底在 (cx, base)） */
export const personPath = (cx: number, base: number, h = 760) => {
  const k = h / 760, X = (v: number) => cx + v * k, Y = (v: number) => base - 760 * k + v * k;
  return [
    `M ${X(0)} ${Y(0)}`,
    `C ${X(52)} ${Y(0)} ${X(70)} ${Y(40)} ${X(70)} ${Y(82)}`, `C ${X(70)} ${Y(124)} ${X(48)} ${Y(150)} ${X(30)} ${Y(158)}`,
    `L ${X(32)} ${Y(178)}`, `C ${X(90)} ${Y(186)} ${X(128)} ${Y(206)} ${X(136)} ${Y(250)}`,
    `L ${X(150)} ${Y(440)}`, `C ${X(152)} ${Y(462)} ${X(126)} ${Y(466)} ${X(122)} ${Y(444)}`, `L ${X(106)} ${Y(290)}`,
    `L ${X(98)} ${Y(440)}`, `L ${X(88)} ${Y(740)}`, `C ${X(86)} ${Y(756)} ${X(44)} ${Y(760)} ${X(40)} ${Y(744)}`,
    `L ${X(14)} ${Y(470)}`, `L ${X(-14)} ${Y(470)}`, `L ${X(-40)} ${Y(744)}`, `C ${X(-44)} ${Y(760)} ${X(-86)} ${Y(756)} ${X(-88)} ${Y(740)}`,
    `L ${X(-98)} ${Y(440)}`, `L ${X(-106)} ${Y(290)}`, `L ${X(-122)} ${Y(444)}`, `C ${X(-126)} ${Y(466)} ${X(-152)} ${Y(462)} ${X(-150)} ${Y(440)}`,
    `L ${X(-136)} ${Y(250)}`, `C ${X(-128)} ${Y(206)} ${X(-90)} ${Y(186)} ${X(-32)} ${Y(178)}`, `L ${X(-30)} ${Y(158)}`,
    `C ${X(-48)} ${Y(150)} ${X(-70)} ${Y(124)} ${X(-70)} ${Y(82)}`, `C ${X(-70)} ${Y(40)} ${X(-52)} ${Y(0)} ${X(0)} ${Y(0)} Z`,
  ].join(" ");
};

// ───────────────────────── 尘：散掉 ─────────────────────────
export const DUST = (() => { const r = rng(909); return Array.from({ length: 160 }, () => ({ x: r(), y: r(), a: r() * Math.PI * 2, v: 0.4 + r(), s: 1 + r() * 3, d: r() })); })();
/** 一团东西散成光尘：在 (x,y,w,h) 范围内的点，k 0→1 往上、往外飘走 */
export const Dust: React.FC<{ x: number; y: number; w: number; h: number; k: number; color?: string; n?: number }> = ({ x, y, w, h, k, color = "255,226,170", n = 160 }) =>
  k <= 0 || k >= 1 ? null : (
    <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, overflow: "visible", pointerEvents: "none" }}>
      {DUST.slice(0, n).map((p, i) => {
        const kk = clamp((k - p.d * 0.35) / 0.65);
        if (kk <= 0) return null;
        const e = easeOut(kk);
        const px = x + p.x * w + Math.cos(p.a) * 160 * p.v * e, py = y + p.y * h + Math.sin(p.a) * 80 * p.v * e - 260 * e * p.v;
        return <circle key={i} cx={px} cy={py} r={p.s * (1 - 0.6 * e)} fill={`rgba(${color},${0.9 * (1 - kk)})`} />;
      })}
    </svg>
  );

/** 拍立得：一张小照片 + 下面一行手写字 */
export const Polaroid: React.FC<{ img: string; label: string; x: number; y: number; w?: number; rot?: number; o?: number; fade?: number; blank?: number; s?: number }> = ({
  img, label, x, y, w = 250, rot = 0, o = 1, fade = 0, blank = 0, s = 1,
}) =>
  o <= 0 ? null : (
    <div style={{ position: "absolute", left: x - w / 2, top: y - w * 0.55, width: w, opacity: o, transform: `rotate(${rot}deg) scale(${s})`, background: "#f3ede0", padding: `${w * 0.05}px ${w * 0.05}px ${w * 0.2}px`, boxShadow: "0 14px 30px rgba(0,0,0,0.55)" }}>
      <div style={{ position: "relative", width: w * 0.9, height: w * 0.675, overflow: "hidden" }}>
        <Img src={P9(`mem_${img}.jpg`)} style={{ width: "100%", height: "100%", objectFit: "cover", filter: `sepia(${0.2 + 0.6 * fade}) saturate(${1 - 0.8 * fade}) brightness(${1 + 0.3 * fade})` }} />
        {blank > 0 && <div style={{ position: "absolute", inset: 0, background: `rgba(246,240,228,${blank})` }} />}
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: w * 0.035, textAlign: "center", fontFamily: FONT_KAI, fontSize: w * 0.12, color: "#3a3128", opacity: 1 - blank }}>{label}</div>
    </div>
  );

/** 横排小标签（贴在东西上的纸条） */
export const Label: React.FC<{ text: string; x: number; y: number; o: number; rot?: number; size?: number }> = ({ text, x, y, o, rot = -3, size = 34 }) =>
  o <= 0 ? null : (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) rotate(${rot}deg) scale(${0.9 + 0.1 * o})`, opacity: o }}>
      <div style={{ background: "#f3ecdd", color: "#2b2620", fontFamily: FONT_KAI, fontSize: size, letterSpacing: 3, padding: `${size * 0.3}px ${size * 0.6}px`, boxShadow: "0 8px 18px rgba(0,0,0,0.45)", whiteSpace: "pre", filter: "url(#rough)" }}>{text}</div>
    </div>
  );

export const goldText = (o: number) => `rgba(242,207,138,${o})`;
export { GOLD as GOLD9, FONT_NOTE as NOTE9 };
