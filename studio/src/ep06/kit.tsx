// EP06 共用件：素材路径、背景板、验货单、印章、星空、镜头。
// 规则：一屏一主体（docs/画面美学规范.md 二·五·一）；素材过同一套调色（EP05 的 Finish）。
import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { clamp, easeInOut, easeOut, rng } from "../components/anim";
import { FONT_SERIF } from "../components/theme";
import { Stamp } from "../ep05/fx";

export const P6 = (f: string) => staticFile(`EP06_计算/assets/pack/${f}`);
export const FONT_KAI = '"LXGW WenKai", "Noto Serif SC", serif';
export const FONT_EN = '"Cormorant Garamond", "Noto Serif SC", serif';
export const between = (t: number, a: number, b: number) => clamp((t - a) / (b - a));

/** 镜头推拉：整幅画面绕 (ox,oy) 缩放 */
export const Cam: React.FC<{ s: number; ox?: number; oy?: number; x?: number; y?: number; r?: number; children: React.ReactNode }> = ({ s, ox = 960, oy = 540, x = 0, y = 0, r = 0, children }) => (
  <AbsoluteFill style={{ transform: `translate(${x}px, ${y}px) scale(${s}) rotate(${r}deg)`, transformOrigin: `${ox}px ${oy}px` }}>{children}</AbsoluteFill>
);

/** 背景板：慢推（ken burns）；t0/t1 为镜头起止 */
export const Plate6: React.FC<{ src: string; t: number; t0: number; t1: number; zoom?: [number, number]; ox?: number; oy?: number; pan?: [number, number]; filter?: string }> = ({
  src, t, t0, t1, zoom = [1.0, 1.06], ox = 960, oy = 540, pan = [0, 0], filter,
}) => {
  const k = easeInOut(between(t, t0, t1));
  const z = zoom[0] + (zoom[1] - zoom[0]) * k;
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <Img src={P6(src)} style={{ width: 1920, height: 1080, objectFit: "cover", transform: `translate(${pan[0] * k}px, ${pan[1] * k}px) scale(${z})`, transformOrigin: `${ox}px ${oy}px`, filter }} />
    </AbsoluteFill>
  );
};

/** 抠图：以底边中点 (cx, by) 定位，高 h */
export const Cut6: React.FC<{ src: string; cx: number; by: number; h: number; o?: number; filter?: string; shadow?: number }> = ({ src, cx, by, h, o = 1, filter, shadow = 0.4 }) =>
  o <= 0 ? null : (
    <div style={{ position: "absolute", left: cx, top: by, transform: "translate(-50%, -100%)", opacity: o }}>
      {shadow > 0 && <div style={{ position: "absolute", left: "10%", right: "10%", bottom: -h * 0.03, height: h * 0.06, borderRadius: "50%", background: `rgba(0,0,0,${shadow})`, filter: `blur(${h * 0.03}px)` }} />}
      <Img src={P6(src)} style={{ height: h, display: "block", filter }} />
    </div>
  );

/** 深蓝夜空 + 星 */
export const Sky: React.FC<{ seed?: number; n?: number; tint?: string; t?: number }> = ({ seed = 3, n = 320, tint = "#0b1636", t = 0 }) => {
  const S = React.useMemo(() => { const r = rng(seed); return Array.from({ length: n }, () => [r() * 1920, r() * 1080, r() * 1.7 + 0.4, r(), r() * 6.28]); }, [seed, n]);
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse 90% 80% at 50% 42%, ${tint} 0%, #03050c 100%)` }}>
      {S.map(([x, y, s, a, ph], i) => <div key={i} style={{ position: "absolute", left: x, top: y, width: s, height: s, borderRadius: "50%", background: a > 0.85 ? "#ffe6b8" : "#fff", opacity: 0.22 + 0.55 * a + 0.12 * Math.sin(t * 1.7 + ph) }} />)}
    </AbsoluteFill>
  );
};

/** 一盏小灯（一个比特）：暖金色光点 + 光晕 */
export const Bit: React.FC<{ x: number; y: number; r?: number; on?: number }> = ({ x, y, r = 8, on = 1 }) => (
  <div style={{ position: "absolute", left: x, top: y, width: 0, height: 0 }}>
    <div style={{ position: "absolute", left: -r * 8, top: -r * 8, width: r * 16, height: r * 16, borderRadius: "50%", background: `radial-gradient(circle, rgba(255,214,140,${0.5 * on}) 0%, rgba(255,170,80,${0.16 * on}) 32%, rgba(255,150,60,0) 70%)` }} />
    <div style={{ position: "absolute", left: -r, top: -r, width: 2 * r, height: 2 * r, borderRadius: "50%", background: on > 0.05 ? "radial-gradient(circle, #fffaf0 0%, #ffd98a 55%, #ffb04a 100%)" : "#3a3326", opacity: 0.25 + 0.75 * on, boxShadow: `0 0 ${r * 3}px rgba(255,200,110,${0.9 * on})` }} />
  </div>
);

/** 画内大字（小而精致，字距放开） */
export const Say: React.FC<{ text: string; y: number; x?: number; size?: number; o: number; font?: string; color?: string; spacing?: number; italic?: boolean; align?: "left" | "center" | "right"; w?: number }> = ({
  text, y, x, size = 60, o, font = FONT_SERIF, color = "rgba(250,246,236,0.96)", spacing = 12, italic = false, align, w,
}) =>
  o <= 0 ? null : (
    <div style={{
      position: "absolute", left: x ?? 0, right: x === undefined ? 0 : undefined, width: w, top: y, textAlign: align ?? (x === undefined ? "center" : "left"),
      fontFamily: font, fontStyle: italic ? "italic" : undefined, fontWeight: 500, fontSize: size, letterSpacing: spacing, color, opacity: o,
      filter: `blur(${(1 - o) * 4}px)`, textShadow: "0 2px 22px rgba(0,10,30,0.4)", whiteSpace: "pre", lineHeight: 1.35,
    }}>{text}</div>
  );

/** 角落小字（不配音的吐槽，像弹幕） */
export const Aside6: React.FC<{ text: string; x: number; y: number; o: number; dark?: boolean }> = ({ text, x, y, o, dark = false }) =>
  o <= 0 ? null : (
    <div style={{ position: "absolute", left: x, top: y, fontFamily: '"Noto Sans SC"', fontSize: 30, letterSpacing: 2, color: dark ? "rgba(40,34,26,0.72)" : "rgba(255,255,255,0.8)", opacity: o, transform: `translateY(${(1 - o) * 8}px)`, textShadow: dark ? undefined : "0 1px 10px rgba(0,0,0,0.5)" }}>{text}</div>
  );

/** 出处小字（右下） */
export const Src: React.FC<{ text: string; o?: number; dark?: boolean }> = ({ text, o = 1, dark = false }) =>
  o <= 0 ? null : (
    <div style={{ position: "absolute", right: 64, top: 64, fontFamily: '"Noto Sans SC"', fontSize: 20, letterSpacing: 1, color: dark ? "rgba(40,34,26,0.62)" : "rgba(255,255,255,0.6)", opacity: o, textShadow: dark ? undefined : "0 1px 6px rgba(0,0,0,0.5)" }}>{text}</div>
  );

// ───────────────────────── 验货单 ─────────────────────────
export type Row = { q: string; at: number; stamp?: string; stampAt?: number; color?: string; pencil?: string; pencilAt?: number; ans?: string; ansAt?: number };
/** 一张旧数表纸上的验货单：每行手写（从左往右写出来），查完盖章；hi = 当前被读到的行（暖光扫过） */
export const Ledger: React.FC<{ t: number; rows: Row[]; hi?: number; hiAt?: number; zoom?: number; zy?: number }> = ({ t, rows, hi = -1, hiAt = 0, zoom = 1, zy = 540 }) => (
  <AbsoluteFill style={{ background: "#e8dcc2" }}>
    <Cam s={zoom} ox={960} oy={zy}>
      <Img src={P6("paper_ledger.jpg")} style={{ width: 1920, height: 1080 }} />
      <AbsoluteFill style={{ background: "linear-gradient(115deg, rgba(255,226,170,0.35) 0%, rgba(255,226,170,0) 45%, rgba(20,16,10,0.18) 100%)", mixBlendMode: "multiply" }} />
      <div style={{ position: "absolute", left: 340, top: 150, fontFamily: FONT_KAI, fontSize: 48, letterSpacing: 18, color: "#2c241a" }}>验货单</div>
      <div style={{ position: "absolute", left: 340, top: 222, width: 1280, height: 3, background: "#a33a24", opacity: 0.7 }} />
      <div style={{ position: "absolute", left: 1330, top: 166, fontFamily: FONT_KAI, fontSize: 28, letterSpacing: 4, color: "rgba(44,36,26,0.6)" }}>待查：这个宇宙</div>
      {rows.map((r, i) => {
        const y = 300 + i * 160;
        const w = easeInOut(between(t, r.at, r.at + 1.1));
        const h = i === hi ? Math.min(between(t, hiAt, hiAt + 0.4), 1 - between(t, hiAt + 1.6, hiAt + 2.2)) : 0;
        return (
          <React.Fragment key={i}>
            {h > 0 && <div style={{ position: "absolute", left: 310, top: y - 26, width: 1340, height: 130, background: "radial-gradient(ellipse 60% 70% at 40% 50%, rgba(255,220,150,0.55), rgba(255,220,150,0))", opacity: h, mixBlendMode: "multiply" }} />}
            <div style={{ position: "absolute", left: 340, top: y + 92, width: 1280, height: 1.5, background: "rgba(60,48,34,0.25)" }} />
            <div style={{ position: "absolute", left: 340, top: y, fontFamily: FONT_KAI, fontSize: 60, letterSpacing: 6, color: "#231c14", clipPath: `inset(0 ${100 - 100 * w}% 0 0)`, whiteSpace: "pre" }}>{r.q}</div>
            {r.pencil && r.pencilAt !== undefined && (
              <div style={{ position: "absolute", left: 1330, top: y + 6, fontFamily: FONT_KAI, fontSize: 54, letterSpacing: 6, color: "rgba(70,70,74,0.75)", clipPath: `inset(0 ${100 - 100 * easeOut(between(t, r.pencilAt, r.pencilAt + 0.8))}% 0 0)` }}>{r.pencil}</div>
            )}
            {r.ans && r.ansAt !== undefined && (
              <div style={{ position: "absolute", left: 1050, top: y + 6, fontFamily: FONT_KAI, fontSize: 54, letterSpacing: 6, color: "rgba(70,70,74,0.75)", clipPath: `inset(0 ${100 - 100 * easeOut(between(t, r.ansAt, r.ansAt + 0.6))}% 0 0)` }}>{r.ans}</div>
            )}
            {r.stamp && r.stampAt !== undefined && <Stamp text={r.stamp} x={1440} y={y + 40} t={t} at={r.stampAt} size={64} color={r.color ?? "#b8452e"} rot={-7 + i * 3} paper font={FONT_KAI} />}
          </React.Fragment>
        );
      })}
    </Cam>
  </AbsoluteFill>
);
