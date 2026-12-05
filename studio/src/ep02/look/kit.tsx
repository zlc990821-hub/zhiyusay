// 第 02 期（竖屏）画面组件：唱本质感。
// 原则：真实素材当主角，不压黑；字少、竖排、像一本书；只用一种红做点缀；颗粒和暗角统一全片。
import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";

export const W = 1080, H = 1920;

export const INK = "#1d1a16"; // 墨
export const PAPER = "#efe6d4"; // 纸
export const CINNABAR = "#b23a2a"; // 朱砂红：只给章回号和极少的强调
export const CREAM = "#f4ecdc"; // 素材上的字

export const F = {
  title: "Huiwen-mincho", // 汇文明朝：章回标题，老铅字
  book: "QIJIFALLBACK", // 齐伋体：古籍引文
  sub: "Source Han Serif CN for Display", // 屏显臻宋：字幕
  note: "LXGW WenKai", // 文楷：小注
};

// 胶片颗粒：每帧换种子，避免「贴一张静态噪点」的假。
// 软件渲染算 feTurbulence 很慢（每帧要几秒），所以 7 种颗粒先渲成透明 PNG（合成 Ep02Tex → public/ep02/tex/），成片里只贴图。
export const GrainRaw: React.FC<{ seed: number }> = ({ seed }) => (
  <svg width={W} height={H}>
    <filter id={`gr${seed}`}>
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={seed} />
      <feColorMatrix type="saturate" values="0" />
    </filter>
    <rect width={W} height={H} filter={`url(#gr${seed})`} />
  </svg>
);
export const Grain: React.FC<{ opacity?: number }> = ({ opacity = 0.09 }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ mixBlendMode: "overlay", opacity, pointerEvents: "none" }}>
      <Img src={staticFile(`ep02/tex/grain_${f % 7}.png`)} style={{ width: W, height: H }} />
    </AbsoluteFill>
  );
};

export const Vignette: React.FC<{ k?: number }> = ({ k = 0.55 }) => (
  <AbsoluteFill
    style={{ background: `radial-gradient(ellipse 75% 60% at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,${k}) 100%)` }}
  />
);

// 真实素材：统一的暖、略褪色调子。不压黑，只在需要放字的地方局部加一层薄暗。
export const Footage: React.FC<{ src: string; scale?: number; x?: number; y?: number; dim?: number; blur?: number }> = ({
  src, scale = 1, x = 0, y = 0, dim = 0, blur = 0,
}) => (
  <AbsoluteFill style={{ overflow: "hidden", backgroundColor: INK }}>
    <Img
      src={staticFile(src)}
      style={{
        width: W, height: H, objectFit: "cover",
        transform: `translate(${x}px, ${y}px) scale(${scale})`,
        filter: `sepia(0.18) saturate(0.78) contrast(1.04) brightness(0.96)${blur ? ` blur(${blur}px)` : ""}`,
      }}
    />
    {dim > 0 ? <AbsoluteFill style={{ backgroundColor: `rgba(20,16,12,${dim})` }} /> : null}
  </AbsoluteFill>
);

// 宣纸：低频起伏＋细纤维，偏暖（原样渲成 public/ep02/tex/paper.jpg，成片里贴图）
export const PaperRaw: React.FC<{ tone?: string }> = ({ tone = PAPER }) => (
  <AbsoluteFill style={{ backgroundColor: tone }}>
    <svg width={W} height={H} style={{ position: "absolute", inset: 0, opacity: 0.5, mixBlendMode: "multiply" }}>
      <filter id="paperA">
        <feTurbulence type="fractalNoise" baseFrequency="0.004 0.006" numOctaves={3} seed={3} />
        <feColorMatrix type="matrix" values="0 0 0 0 0.55  0 0 0 0 0.47  0 0 0 0 0.36  0 0 0 0.55 0" />
      </filter>
      <rect width={W} height={H} filter="url(#paperA)" />
    </svg>
    <svg width={W} height={H} style={{ position: "absolute", inset: 0, opacity: 0.35, mixBlendMode: "multiply" }}>
      <filter id="paperB">
        <feTurbulence type="fractalNoise" baseFrequency="0.02 0.35" numOctaves={2} seed={9} />
        <feColorMatrix type="matrix" values="0 0 0 0 0.4  0 0 0 0 0.35  0 0 0 0 0.28  0 0 0 0.5 -0.12" />
      </filter>
      <rect width={W} height={H} filter="url(#paperB)" />
    </svg>
  </AbsoluteFill>
);

export const Paper: React.FC<{ tone?: string }> = ({ tone = PAPER }) =>
  tone === PAPER ? (
    <AbsoluteFill><Img src={staticFile("ep02/tex/paper.jpg")} style={{ width: W, height: H }} /></AbsoluteFill>
  ) : (
    <PaperRaw tone={tone} />
  );

// 竖排文字
export const VText: React.FC<{
  children: React.ReactNode; font: string; size: number; color?: string; spacing?: number; lh?: number;
  style?: React.CSSProperties;
}> = ({ children, font, size, color = CREAM, spacing = 0.12, lh = 1.7, style }) => (
  <div
    style={{
      writingMode: "vertical-rl", textOrientation: "mixed", fontFamily: font, fontSize: size, color,
      letterSpacing: `${spacing}em`, lineHeight: lh, whiteSpace: "pre", ...style,
    }}
  >
    {children}
  </div>
);

// 字幕：下三分之一，屏显臻宋，柔和投影代替粗描边
export const Sub: React.FC<{ text: string; y?: number }> = ({ text, y = 1460 }) => (
  <div
    style={{
      position: "absolute", left: 60, right: 60, top: y, textAlign: "center", fontFamily: F.sub, fontSize: 62,
      color: CREAM, letterSpacing: "0.06em", lineHeight: 1.5, whiteSpace: "pre-line",
      textShadow: "0 0 18px rgba(0,0,0,0.75), 0 2px 4px rgba(0,0,0,0.6)",
    }}
  >
    {text}
  </div>
);

// 小注：资料来源、地点。像书页边上的铅笔字
export const Note: React.FC<{ text: string; x: number; y: number; color?: string; size?: number }> = ({
  text, x, y, color = "rgba(244,236,220,0.72)", size = 34,
}) => (
  <div style={{ position: "absolute", left: x, top: y, fontFamily: F.note, fontSize: size, color, letterSpacing: "0.08em" }}>
    {text}
  </div>
);
