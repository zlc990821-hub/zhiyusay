// EP05 拼贴引擎：背景板（扩图后的 16:9 风景）+ 抠图主体 + 光 + 颗粒。
// 规则（docs/画面美学规范.md 二·五）：素材是原料不是贴纸——主体要有落地阴影、受同一束光、过同一套调色和颗粒。
import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { clamp, easeInOut, easeOut } from "../components/anim";

export const PACK = (f: string) => staticFile(`EP05_观察/assets/pack/${f}`);

/** 背景板：慢推 + 慢移（ken burns），t 为镜头内时间，dur 为镜头长度 */
export const Plate: React.FC<{
  src: string; t: number; dur: number; zoom?: [number, number]; pan?: [number, number, number, number];
  filter?: string; opacity?: number; origin?: string;
}> = ({ src, t, dur, zoom = [1.0, 1.06], pan = [0, 0, 0, 0], filter, opacity = 1, origin = "50% 50%" }) => {
  const k = easeInOut(clamp(t / dur));
  const z = zoom[0] + (zoom[1] - zoom[0]) * k;
  const x = pan[0] + (pan[2] - pan[0]) * k, y = pan[1] + (pan[3] - pan[1]) * k;
  return (
    <AbsoluteFill style={{ opacity }}>
      <Img src={PACK(src)} style={{ width: 1920, height: 1080, objectFit: "cover", transform: `translate(${x}px, ${y}px) scale(${z})`, transformOrigin: origin, filter }} />
    </AbsoluteFill>
  );
};

/** 抠图主体：以“脚底中点”定位（cx, by），高度 h。pop：拼贴式弹入（略过冲）；shadow：落地阴影 */
export const Cut: React.FC<{
  src: string; cx: number; by: number; h: number; t?: number; tin?: number; pop?: boolean; flip?: boolean;
  shadow?: number; rot?: number; opacity?: number; filter?: string; blurOut?: number; z?: number;
}> = ({ src, cx, by, h, t = 99, tin = -99, pop = true, flip = false, shadow = 0.45, rot = 0, opacity = 1, filter = "", blurOut = 0, z }) => {
  const p = clamp((t - tin) / 0.42);
  if (p <= 0) return null;
  // overshoot pop: 0.6 -> 1.06 -> 1.0
  const s = pop ? (p < 0.7 ? 0.6 + 0.46 * easeOut(p / 0.7) : 1.06 - 0.06 * easeInOut((p - 0.7) / 0.3)) : 1;
  const o = Math.min(1, p * 2.5) * opacity;
  return (
    <div style={{ position: "absolute", left: cx, top: by, transform: `translate(-50%, -100%) scale(${s}) rotate(${rot}deg)`, transformOrigin: "50% 100%", opacity: o, zIndex: z }}>
      {shadow > 0 && (
        <div style={{ position: "absolute", left: "8%", right: "8%", bottom: -h * 0.035, height: h * 0.07, borderRadius: "50%", background: `rgba(10,14,20,${shadow})`, filter: `blur(${h * 0.03}px)` }} />
      )}
      <Img src={PACK(src)} style={{ height: h, display: "block", transform: flip ? "scaleX(-1)" : undefined, filter: `${filter} drop-shadow(0 ${h * 0.01}px ${h * 0.02}px rgba(0,0,0,0.25))${blurOut ? ` blur(${blurOut}px)` : ""}` }} />
    </div>
  );
};

/** 一颗电子：暖金色的点 + 柔光晕；wave>0 时外面带一圈冷青色的“波”（没被弄清的状态） */
export const Electron: React.FC<{ x: number; y: number; r?: number; glow?: number; wave?: number; t?: number; o?: number }> = ({ x, y, r = 7, glow = 1, wave = 0, t = 0, o = 1 }) => (
  <div style={{ position: "absolute", left: x, top: y, width: 0, height: 0, opacity: o }}>
    {wave > 0 && [0, 1, 2].map((i) => {
      const ph = ((t * 0.9 + i / 3) % 1);
      const R = r * (2 + ph * 9);
      return <div key={i} style={{ position: "absolute", left: -R, top: -R, width: 2 * R, height: 2 * R, borderRadius: "50%", border: `1.5px solid rgba(150,210,240,${0.55 * wave * (1 - ph)})`, filter: "blur(0.6px)" }} />;
    })}
    <div style={{ position: "absolute", left: -r * 6, top: -r * 6, width: r * 12, height: r * 12, borderRadius: "50%", background: `radial-gradient(circle, rgba(255,214,140,${0.55 * glow}) 0%, rgba(255,170,80,${0.18 * glow}) 30%, rgba(255,150,60,0) 70%)` }} />
    <div style={{ position: "absolute", left: -r, top: -r, width: 2 * r, height: 2 * r, borderRadius: "50%", background: "radial-gradient(circle, #fffaf0 0%, #ffd98a 55%, #ffb04a 100%)", boxShadow: `0 0 ${r * 2}px rgba(255,200,110,${0.9 * glow})` }} />
  </div>
);

/** 胶片颗粒 + 暗角 + 轻微暖色调色，统一所有素材 */
export const Finish: React.FC<{ frame: number; vignette?: number; grain?: number; warm?: number }> = ({ frame, vignette = 0.55, grain = 0.12, warm = 0.06 }) => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    <AbsoluteFill style={{ background: `rgba(255,170,90,${warm})`, mixBlendMode: "soft-light" }} />
    <AbsoluteFill style={{ background: `radial-gradient(ellipse 75% 70% at 50% 48%, rgba(0,0,0,0) 55%, rgba(4,8,20,${vignette}) 100%)` }} />
    <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, mixBlendMode: "overlay", opacity: grain * 2.2 }}>
      <filter id={`g${frame % 8}`}>
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={frame % 8} stitchTiles="stitch" />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width="100%" height="100%" filter={`url(#g${frame % 8})`} />
    </svg>
  </AbsoluteFill>
);

/** 画内大字：小而精致、字距放开 */
export const Words: React.FC<{ text: string; x?: number; y: number; size?: number; o?: number; color?: string; font: string; spacing?: number; weight?: number; shadow?: string }> = ({ text, x, y, size = 64, o = 1, color = "rgba(250,246,236,0.97)", font, spacing = 18, weight = 500, shadow = "0 2px 24px rgba(0,20,60,0.35)" }) =>
  o <= 0 ? null : (
    <div style={{ position: "absolute", left: x ?? 0, right: x === undefined ? 0 : undefined, top: y, textAlign: x === undefined ? "center" : "left", fontFamily: font, fontWeight: weight, fontSize: size, letterSpacing: spacing, color, opacity: o, filter: `blur(${(1 - o) * 5}px)`, textShadow: shadow, whiteSpace: "pre" }}>{text}</div>
  );

/** 画面小字吐槽（像弹幕，灰色小号） */
export const Aside: React.FC<{ text: string; x: number; y: number; o: number; font: string; color?: string }> = ({ text, x, y, o, font, color = "rgba(255,255,255,0.78)" }) =>
  o <= 0 ? null : (
    <div style={{ position: "absolute", left: x, top: y, fontFamily: font, fontSize: 30, letterSpacing: 2, color, opacity: o, transform: `translateY(${(1 - o) * 8}px)`, textShadow: "0 1px 10px rgba(0,0,0,0.45)" }}>{text}</div>
  );
