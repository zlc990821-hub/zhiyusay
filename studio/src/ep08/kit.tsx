// EP08 共用件：纸（CSS 3D，可以倾斜到“小人的视角”）、铅笔线、玻璃球、四维多胞体的影子、宣纸竖排。
// 母题：一张纸上画的小人。风格 D：真实的纸、铅笔、玻璃、烛光；一屏一主体。
import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { clamp, easeInOut, easeOut } from "../components/anim";
import { POLYS, Poly, project } from "./poly4";

export const P8 = (f: string) => staticFile(`EP08_高维/assets/pack/${f}`);
export const FONT_KAI = '"LXGW WenKai", "Noto Serif SC", serif';
export const FONT_EN = '"Cormorant Garamond", "Noto Serif SC", serif';
export const FONT_NOTE = '"Noto Sans SC", sans-serif';
export const GOLD = "#f2cf8a";
export const GRAPHITE = "#3b3a38";
export const between = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const ease = (t: number, a: number, b: number) => easeInOut(between(t, a, b));

/** 镜头：整幅画面平移 + 绕 (ox,oy) 缩放 */
export const Cam: React.FC<{ s: number; ox?: number; oy?: number; x?: number; y?: number; r?: number; children: React.ReactNode }> = ({ s, ox = 960, oy = 540, x = 0, y = 0, r = 0, children }) => (
  <AbsoluteFill style={{ transform: `translate(${x}px, ${y}px) scale(${s}) rotate(${r}deg)`, transformOrigin: `${ox}px ${oy}px` }}>{children}</AbsoluteFill>
);

/** 背景板：慢推 */
export const Plate8: React.FC<{ src: string; t: number; t0: number; t1: number; zoom?: [number, number]; ox?: number; oy?: number; pan?: [number, number]; filter?: string }> = ({
  src, t, t0, t1, zoom = [1.0, 1.06], ox = 960, oy = 540, pan = [0, 0], filter,
}) => {
  const k = easeInOut(between(t, t0, t1));
  const z = zoom[0] + (zoom[1] - zoom[0]) * k;
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <Img src={P8(src)} style={{ width: 1920, height: 1080, objectFit: "cover", transform: `translate(${pan[0] * k}px, ${pan[1] * k}px) scale(${z})`, transformOrigin: `${ox}px ${oy}px`, filter }} />
    </AbsoluteFill>
  );
};

/** 画内字 */
export const Say: React.FC<{ text: string; y: number; x?: number; size?: number; o: number; font?: string; color?: string; spacing?: number; align?: "left" | "center" | "right"; w?: number; shadow?: string }> = ({
  text, y, x, size = 60, o, font = FONT_KAI, color = "rgba(250,246,236,0.96)", spacing = 12, align, w, shadow = "0 2px 22px rgba(0,10,30,0.45)",
}) =>
  o <= 0 ? null : (
    <div style={{
      position: "absolute", left: x ?? 0, right: x === undefined ? 0 : undefined, width: w, top: y, textAlign: align ?? (x === undefined ? "center" : "left"),
      fontFamily: font, fontWeight: 500, fontSize: size, letterSpacing: spacing, color, opacity: o,
      filter: `blur(${(1 - o) * 4}px)`, textShadow: shadow, whiteSpace: "pre", lineHeight: 1.35,
    }}>{text}</div>
  );

/** 角落小字（不配音的吐槽） */
export const Aside8: React.FC<{ text: string; x: number; y: number; o: number; dark?: boolean; size?: number }> = ({ text, x, y, o, dark = false, size = 30 }) =>
  o <= 0 ? null : (
    <div style={{ position: "absolute", left: x, top: y, fontFamily: FONT_NOTE, fontSize: size, letterSpacing: 2, color: dark ? "rgba(52,46,38,0.74)" : "rgba(255,255,255,0.82)", opacity: o, transform: `translateY(${(1 - o) * 8}px)`, textShadow: dark ? undefined : "0 1px 10px rgba(0,0,0,0.55)", whiteSpace: "pre" }}>{text}</div>
  );

/** 出处小字（右上） */
export const Src: React.FC<{ text: string; o?: number; dark?: boolean }> = ({ text, o = 1, dark = false }) =>
  o <= 0 ? null : (
    <div style={{ position: "absolute", right: 64, top: 64, fontFamily: FONT_NOTE, fontSize: 20, letterSpacing: 1, color: dark ? "rgba(52,46,38,0.6)" : "rgba(255,255,255,0.6)", opacity: o, textShadow: dark ? undefined : "0 1px 6px rgba(0,0,0,0.5)" }}>{text}</div>
  );

/** 一颗暖光 */
export const Orb: React.FC<{ x: number; y: number; r?: number; on?: number }> = ({ x, y, r = 10, on = 1 }) =>
  on <= 0 ? null : (
    <div style={{ position: "absolute", left: x, top: y, width: 0, height: 0 }}>
      <div style={{ position: "absolute", left: -r * 9, top: -r * 9, width: r * 18, height: r * 18, borderRadius: "50%", background: `radial-gradient(circle, rgba(255,214,140,${0.55 * on}) 0%, rgba(255,170,80,${0.16 * on}) 32%, rgba(255,150,60,0) 70%)` }} />
      <div style={{ position: "absolute", left: -r, top: -r, width: 2 * r, height: 2 * r, borderRadius: "50%", background: "radial-gradient(circle, #fffaf0 0%, #ffd98a 55%, #ffb04a 100%)", opacity: Math.min(1, 0.3 + on), boxShadow: `0 0 ${r * 3}px rgba(255,200,110,${0.9 * on})` }} />
    </div>
  );

// ───────────────────────── 纸（3D） ─────────────────────────
/**
 * 一张纸平铺在镜头下。tilt=0 俯视；tilt→88 镜头降到纸面高度（小人的视角：整张纸只剩一条线）。
 * children 画在纸面上（1920×1080 坐标）；lift 层里的东西用 translateZ 离开纸面。
 */
export const Sheet: React.FC<{ tilt?: number; s?: number; y?: number; x?: number; rz?: number; light?: number; children?: React.ReactNode; above?: React.ReactNode; bg?: string; edge?: boolean; paper?: string }> = ({
  tilt = 0, s = 1, y = 0, x = 0, rz = 0, light = 1, children, above, bg = "#0b0b0d", edge = true, paper = "paper_white.jpg",
}) => (
  <AbsoluteFill style={{ background: bg, perspective: 1500, perspectiveOrigin: "50% 50%", overflow: "hidden" }}>
    <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, transformStyle: "preserve-3d", transform: `translate(${x}px, ${y}px) scale(${s}) rotateX(${tilt}deg) rotateZ(${rz}deg)` }}>
      <div style={{ position: "absolute", inset: 0, boxShadow: "0 30px 80px rgba(0,0,0,0.55)" }}>
        {paper ? <Img src={P8(paper)} style={{ position: "absolute", width: 1920, height: 1080, filter: `brightness(${0.55 + 0.45 * light})` }} />
          : <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse 80% 75% at 50% 45%, #15203a 0%, #0b1222 65%, #070b16 100%)" }} />}
        {/* 斜上方的窗光 */}
        {paper && <div style={{ position: "absolute", inset: 0, background: "linear-gradient(125deg, rgba(255,246,226,0.22) 0%, rgba(255,246,226,0) 45%, rgba(0,0,0,0.12) 100%)" }} />}
        <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, overflow: "visible" }}>{children}</svg>
        {edge && tilt > 60 && <div style={{ position: "absolute", left: 0, right: 0, bottom: -2, height: 3, background: "rgba(255,250,240,0.8)" }} />}
      </div>
      {above}
    </div>
  </AbsoluteFill>
);

/** 纸上方的一层（用 translateZ 抬离纸面；z>0 朝镜头） */
export const Lift: React.FC<{ z: number; tilt?: number; children: React.ReactNode }> = ({ z, children }) => (
  <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, transform: `translateZ(${z}px)`, transformStyle: "preserve-3d", pointerEvents: "none" }}>{children}</div>
);

/** 铅笔线：p 0→1 从头画到尾 */
export const Pencil: React.FC<{ d: string; p?: number; w?: number; color?: string; len?: number; o?: number; fill?: string }> = ({ d, p = 1, w = 4, color = GRAPHITE, len = 2400, o = 0.92, fill = "none" }) =>
  p <= 0 ? null : (
    <path d={d} fill={fill} stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={len} strokeDashoffset={len * (1 - easeOut(clamp(p)))} opacity={o} style={{ filter: "url(#rough)" }} />
  );

/** 铅笔小人（站立，正面或侧面）。cx,cy = 脚底中心；h = 身高；face: 1 朝右，-1 朝左，0 正面 */
export const Stick: React.FC<{ cx: number; cy: number; h?: number; p?: number; face?: number; color?: string; heart?: number; w?: number; armUp?: number }> = ({
  cx, cy, h = 150, p = 1, face = 0, color = GRAPHITE, heart = 0, w = 4, armUp = 0,
}) => {
  const r = h * 0.12, hy = cy - h + r;
  const neck = hy + r, hip = cy - h * 0.42, sh = neck + h * 0.08;
  const arm = h * 0.3;
  const k = (i: number) => clamp(p * 5 - i);
  return (
    <g>
      <Pencil d={`M ${cx - r} ${hy} a ${r} ${r} 0 1 0 ${2 * r} 0 a ${r} ${r} 0 1 0 ${-2 * r} 0`} p={k(0)} w={w} color={color} />
      {face !== 0 && <Pencil d={`M ${cx + face * r} ${hy - 2} l ${face * r * 0.45} ${r * 0.28} l ${-face * r * 0.45} ${r * 0.1}`} p={k(0)} w={w * 0.8} color={color} />}
      {face !== 0 && <circle cx={cx + face * r * 0.4} cy={hy - r * 0.2} r={w * 0.7} fill={color} opacity={0.85 * k(0)} />}
      {face === 0 && <><circle cx={cx - r * 0.38} cy={hy - r * 0.1} r={w * 0.6} fill={color} opacity={0.85 * k(0)} /><circle cx={cx + r * 0.38} cy={hy - r * 0.1} r={w * 0.6} fill={color} opacity={0.85 * k(0)} /></>}
      <Pencil d={`M ${cx} ${neck} L ${cx} ${hip}`} p={k(1)} w={w} color={color} />
      <Pencil d={`M ${cx} ${sh} L ${cx - arm * 0.8} ${sh + arm * (0.85 - armUp * 1.6)}`} p={k(2)} w={w} color={color} />
      <Pencil d={`M ${cx} ${sh} L ${cx + arm * 0.8} ${sh + arm * (0.85 - armUp * 1.6)}`} p={k(2)} w={w} color={color} />
      <Pencil d={`M ${cx} ${hip} L ${cx - h * 0.16} ${cy}`} p={k(3)} w={w} color={color} />
      <Pencil d={`M ${cx} ${hip} L ${cx + h * 0.16} ${cy}`} p={k(3)} w={w} color={color} />
      {heart > 0 && (
        <g opacity={heart}>
          <circle cx={cx - h * 0.04} cy={sh + h * 0.07} r={h * 0.05} fill="rgba(200,40,40,0.25)" />
          <path d={heartPath(cx - h * 0.04, sh + h * 0.06, h * 0.028)} fill="#b3261e" />
        </g>
      )}
    </g>
  );
};
export const heartPath = (x: number, y: number, s: number) =>
  `M ${x} ${y + s * 1.1} C ${x - s * 2.2} ${y - s * 0.4} ${x - s * 0.9} ${y - s * 1.9} ${x} ${y - s * 0.7} C ${x + s * 0.9} ${y - s * 1.9} ${x + s * 2.2} ${y - s * 0.4} ${x} ${y + s * 1.1} Z`;

/** 一间画出来的屋子：矩形墙，门在下边，door 0 开 → 1 关上 */
export const House: React.FC<{ x: number; y: number; w: number; h: number; p?: number; door?: number; color?: string; wl?: number }> = ({ x, y, w, h, p = 1, door = 1, color = GRAPHITE, wl = 6 }) => {
  const dw = w * 0.22, dx = x + w * 0.5 - dw / 2, by = y + h;
  const ang = (1 - door) * 80;
  const hx = dx, hy2 = by;
  return (
    <g>
      <Pencil d={`M ${dx} ${by} L ${x} ${by} L ${x} ${y} L ${x + w} ${y} L ${x + w} ${by} L ${dx + dw} ${by}`} p={p} w={wl} color={color} len={4000} />
      {p > 0.9 && (
        <line x1={hx} y1={hy2} x2={hx + dw * Math.cos((ang * Math.PI) / 180)} y2={hy2 + dw * Math.sin((ang * Math.PI) / 180)} stroke={color} strokeWidth={wl * 0.8} strokeLinecap="round" style={{ filter: "url(#rough)" }} opacity={clamp((p - 0.9) * 10)} />
      )}
    </g>
  );
};

/** 铅笔画的苹果 */
export const Apple: React.FC<{ x: number; y: number; r?: number; p?: number; o?: number }> = ({ x, y, r = 30, p = 1, o = 1 }) =>
  p <= 0 ? null : (
    <g opacity={o}>
      <path d={`M ${x} ${y - r * 0.7} C ${x - r * 1.3} ${y - r * 1.3} ${x - r * 1.4} ${y + r * 0.9} ${x - r * 0.2} ${y + r} C ${x} ${y + r * 0.9} ${x} ${y + r * 0.9} ${x + r * 0.2} ${y + r} C ${x + r * 1.4} ${y + r * 0.9} ${x + r * 1.3} ${y - r * 1.3} ${x} ${y - r * 0.7} Z`} fill="rgba(190,52,40,0.78)" stroke={GRAPHITE} strokeWidth={3} opacity={clamp(p * 2)} style={{ filter: "url(#rough)" }} />
      <Pencil d={`M ${x} ${y - r * 0.7} Q ${x + r * 0.1} ${y - r * 1.2} ${x + r * 0.3} ${y - r * 1.35}`} p={p} w={3} />
      <path d={`M ${x + r * 0.15} ${y - r * 1.0} Q ${x + r * 0.7} ${y - r * 1.5} ${x + r * 0.95} ${y - r * 1.05} Q ${x + r * 0.5} ${y - r * 0.85} ${x + r * 0.15} ${y - r * 1.0} Z`} fill="rgba(90,130,60,0.8)" opacity={clamp(p * 2 - 1)} />
    </g>
  );

// ───────────────────────── 玻璃球 ─────────────────────────
/** 一颗玻璃球（屏幕上的圆，面向镜头）。cut=true 时只画“正在穿过纸面”的高光圈 */
export const Glass: React.FC<{ x: number; y: number; r: number; o?: number; tint?: string }> = ({ x, y, r, o = 1, tint = "180,205,230" }) =>
  o <= 0 || r <= 0 ? null : (
    <div style={{ position: "absolute", left: x - r, top: y - r, width: 2 * r, height: 2 * r, borderRadius: "50%", opacity: o,
      background: `radial-gradient(circle at 34% 30%, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0.55) 6%, rgba(${tint},0.18) 22%, rgba(${tint},0.10) 55%, rgba(30,40,55,0.35) 86%, rgba(255,255,255,0.55) 97%, rgba(255,255,255,0) 100%)`,
      boxShadow: `inset -${r * 0.12}px -${r * 0.16}px ${r * 0.35}px rgba(255,236,200,0.35), 0 ${r * 0.25}px ${r * 0.5}px rgba(0,0,0,0.25)` }} />
  );

// ───────────────────────── 四维多胞体的影子 ─────────────────────────
/** 一个四维正多胞体的三维影子，再投到屏幕。a,b,c 为 4D 旋转角 */
export const PolyShadow: React.FC<{ poly?: Poly; x: number; y: number; R: number; a: number; b: number; c?: number; ry?: number; o?: number; w?: number; color?: string; glow?: number }> = ({
  poly = POLYS[1], x, y, R, a, b, c = 0, ry = 0.35, o = 1, w = 2.2, color = "242,207,138", glow = 1,
}) => {
  if (o <= 0) return null;
  const P = project(poly.V, a, b, c, ry);
  const many = poly.E.length > 300;
  return (
    <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, overflow: "visible", opacity: o, filter: glow > 0 ? `drop-shadow(0 0 ${6 * glow}px rgba(255,200,110,${0.55 * glow}))` : undefined }}>
      {poly.E.map(([i, j], k) => {
        const A = P[i], B = P[j];
        const dep = (A.depth + B.depth) / 2;
        const op = many ? 0.18 + 0.5 * dep : 0.35 + 0.65 * dep;
        return <line key={k} x1={x + A.x * R} y1={y + A.y * R} x2={x + B.x * R} y2={y + B.y * R} stroke={`rgba(${color},${op})`} strokeWidth={(many ? w * 0.55 : w) * (0.7 + 0.6 * dep)} strokeLinecap="round" />;
      })}
      {!many && P.map((A, k) => <circle key={k} cx={x + A.x * R} cy={y + A.y * R} r={(w * 1.3) * (0.7 + 0.6 * A.depth)} fill={`rgba(255,240,210,${0.5 + 0.5 * A.depth})`} />)}
    </svg>
  );
};

// ───────────────────────── 宣纸竖排 ─────────────────────────
/** 竖排文字，逐字淡入：cols 从右到左 */
export const Vertical: React.FC<{ cols: string[]; t: number; at: number; x: number; y: number; size?: number; gap?: number; per?: number; color?: string }> = ({ cols, t, at, x, y, size = 64, gap = 110, per = 0.09, color = "#2a221a" }) => {
  let n = 0;
  return (
    <>
      {cols.map((col, ci) => (
        <div key={ci} style={{ position: "absolute", left: x - ci * gap, top: y, width: size * 1.2, display: "flex", flexDirection: "column", alignItems: "center" }}>
          {[...col].map((ch, i) => {
            const k = easeOut(between(t, at + (n + i) * per, at + (n + i) * per + 0.5));
            if (i === col.length - 1) n += col.length;
            return <div key={i} style={{ fontFamily: FONT_KAI, fontSize: size, lineHeight: 1.18, color, opacity: k, filter: `blur(${(1 - k) * 3}px)` }}>{ch}</div>;
          })}
        </div>
      ))}
    </>
  );
};

/** 深色底（夜里的蓝图）+ 细网格 */
export const NightGrid: React.FC<{ o?: number }> = ({ o = 1 }) => (
  <AbsoluteFill style={{ background: "radial-gradient(ellipse 80% 70% at 50% 45%, #121a2a 0%, #070a12 70%, #030407 100%)" }}>
    <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, opacity: 0.18 * o }}>
      {Array.from({ length: 25 }, (_, i) => <line key={`v${i}`} x1={i * 80} y1={0} x2={i * 80} y2={1080} stroke="#7fa6d8" strokeWidth={0.8} />)}
      {Array.from({ length: 14 }, (_, i) => <line key={`h${i}`} x1={0} y1={i * 80} x2={1920} y2={i * 80} stroke="#7fa6d8" strokeWidth={0.8} />)}
    </svg>
  </AbsoluteFill>
);

export { easeInOut, easeOut, clamp };
