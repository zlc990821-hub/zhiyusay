// EP07 共用件：素材路径、背景板、软木板（嫌疑人）、放映厅、考卷、锁、光点、宣纸、讲义卡、走纸波形。
// 规则：一屏一主体（docs/画面美学规范.md）；素材过同一套调色（EP05 的 Finish）。
import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { clamp, easeInOut, easeOut, rng } from "../components/anim";
import { Stamp } from "../ep05/fx";

export const P7 = (f: string) => staticFile(`EP07_梦/assets/pack/${f}`);
export const FONT_KAI = '"LXGW WenKai", "Noto Serif SC", serif';
export const FONT_EN = '"Cormorant Garamond", "Noto Serif SC", serif';
export const FONT_NOTE = '"Noto Sans SC", sans-serif';
export const GOLD = "#f2cf8a";
export const between = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

/** 镜头：整幅画面平移 + 绕 (ox,oy) 缩放 */
export const Cam: React.FC<{ s: number; ox?: number; oy?: number; x?: number; y?: number; r?: number; children: React.ReactNode }> = ({ s, ox = 960, oy = 540, x = 0, y = 0, r = 0, children }) => (
  <AbsoluteFill style={{ transform: `translate(${x}px, ${y}px) scale(${s}) rotate(${r}deg)`, transformOrigin: `${ox}px ${oy}px` }}>{children}</AbsoluteFill>
);

/** 推到 (cx,cy) 并把它带到画面中心：k=0 原样，k=1 放大 s 倍且该点居中 */
export const Focus: React.FC<{ k: number; s: number; cx: number; cy: number; children: React.ReactNode }> = ({ k, s, cx, cy, children }) => (
  <Cam s={1 + (s - 1) * k} ox={cx} oy={cy} x={(960 - cx) * k} y={(540 - cy) * k}>{children}</Cam>
);

/** 背景板：慢推（ken burns）；t0/t1 为镜头起止 */
export const Plate7: React.FC<{ src: string; t: number; t0: number; t1: number; zoom?: [number, number]; ox?: number; oy?: number; pan?: [number, number]; filter?: string }> = ({
  src, t, t0, t1, zoom = [1.0, 1.06], ox = 960, oy = 540, pan = [0, 0], filter,
}) => {
  const k = easeInOut(between(t, t0, t1));
  const z = zoom[0] + (zoom[1] - zoom[0]) * k;
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <Img src={P7(src)} style={{ width: 1920, height: 1080, objectFit: "cover", transform: `translate(${pan[0] * k}px, ${pan[1] * k}px) scale(${z})`, transformOrigin: `${ox}px ${oy}px`, filter }} />
    </AbsoluteFill>
  );
};

/** 画内大字 */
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
export const Aside7: React.FC<{ text: string; x: number; y: number; o: number; dark?: boolean }> = ({ text, x, y, o, dark = false }) =>
  o <= 0 ? null : (
    <div style={{ position: "absolute", left: x, top: y, fontFamily: FONT_NOTE, fontSize: 30, letterSpacing: 2, color: dark ? "rgba(40,34,26,0.72)" : "rgba(255,255,255,0.8)", opacity: o, transform: `translateY(${(1 - o) * 8}px)`, textShadow: dark ? undefined : "0 1px 10px rgba(0,0,0,0.5)", whiteSpace: "pre" }}>{text}</div>
  );

/** 出处小字（右上） */
export const Src: React.FC<{ text: string; o?: number; dark?: boolean }> = ({ text, o = 1, dark = false }) =>
  o <= 0 ? null : (
    <div style={{ position: "absolute", right: 64, top: 64, fontFamily: FONT_NOTE, fontSize: 20, letterSpacing: 1, color: dark ? "rgba(40,34,26,0.62)" : "rgba(255,255,255,0.6)", opacity: o, textShadow: dark ? undefined : "0 1px 6px rgba(0,0,0,0.5)" }}>{text}</div>
  );

/** 一颗暖光（魂 / 念头）：光点 + 光晕 */
export const Orb: React.FC<{ x: number; y: number; r?: number; on?: number; cool?: boolean }> = ({ x, y, r = 10, on = 1, cool = false }) =>
  on <= 0 ? null : (
    <div style={{ position: "absolute", left: x, top: y, width: 0, height: 0 }}>
      <div style={{ position: "absolute", left: -r * 9, top: -r * 9, width: r * 18, height: r * 18, borderRadius: "50%", background: cool ? `radial-gradient(circle, rgba(220,235,255,${0.5 * on}) 0%, rgba(160,200,255,${0.14 * on}) 32%, rgba(0,0,0,0) 70%)` : `radial-gradient(circle, rgba(255,214,140,${0.55 * on}) 0%, rgba(255,170,80,${0.16 * on}) 32%, rgba(255,150,60,0) 70%)` }} />
      <div style={{ position: "absolute", left: -r, top: -r, width: 2 * r, height: 2 * r, borderRadius: "50%", background: cool ? "radial-gradient(circle, #ffffff 0%, #dfeaff 60%, #a9c4ff 100%)" : "radial-gradient(circle, #fffaf0 0%, #ffd98a 55%, #ffb04a 100%)", opacity: Math.min(1, 0.3 + on), boxShadow: `0 0 ${r * 3}px ${cool ? "rgba(200,220,255," : "rgba(255,200,110,"}${0.9 * on})` }} />
    </div>
  );

/** 金色小锁：p 0→1 落下并扣上 */
export const Lock: React.FC<{ x: number; y: number; p: number; s?: number; o?: number }> = ({ x, y, p, s = 1, o = 1 }) => {
  if (p <= 0 || o <= 0) return null;
  const drop = easeOut(clamp(p / 0.6));
  const shut = easeInOut(clamp((p - 0.55) / 0.3));
  const w = 34 * s, h = 28 * s;
  return (
    <svg width={w * 2} height={h * 3} viewBox={`${-w} ${-h * 2} ${w * 2} ${h * 3}`} style={{ position: "absolute", left: x - w, top: y - h * 2 - (1 - drop) * 40, opacity: Math.min(1, p * 4) * o, overflow: "visible", filter: "drop-shadow(0 0 8px rgba(255,200,110,0.65)) drop-shadow(0 3px 4px rgba(0,0,0,0.4))" }}>
      <path d={`M ${-w * 0.32} ${-h * 0.1} V ${-h * 0.62 - (1 - shut) * h * 0.35} A ${w * 0.32} ${w * 0.32} 0 0 1 ${w * 0.32} ${-h * 0.62 - (1 - shut) * h * 0.35} V ${-h * 0.1 - (1 - shut) * h * 0.35}`} fill="none" stroke={GOLD} strokeWidth={4.5 * s} strokeLinecap="round" />
      <rect x={-w * 0.5} y={-h * 0.15} width={w} height={h * 0.85} rx={4 * s} fill="url(#lockg)" stroke="#a77a33" strokeWidth={1.2} />
      <circle cx={0} cy={h * 0.22} r={3.2 * s} fill="#5b4020" />
      <rect x={-1.2 * s} y={h * 0.22} width={2.4 * s} height={h * 0.25} fill="#5b4020" />
      <defs><linearGradient id="lockg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffe2a6" /><stop offset="1" stopColor="#c8923e" /></linearGradient></defs>
    </svg>
  );
};

/** 手画的线：stroke 从头画到尾（p 0→1） */
export const Stroke: React.FC<{ d: string; p: number; color?: string; w?: number; len?: number; o?: number }> = ({ d, p, color = "#c0392b", w = 9, len = 1200, o = 1 }) =>
  p <= 0 ? null : (
    <path d={d} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={len} strokeDashoffset={len * (1 - easeOut(clamp(p)))} opacity={o} style={{ filter: "url(#rough)" }} />
  );

// ───────────────────────── 考卷 ─────────────────────────
/** 一张空白考卷（期末考试，答题线全空） */
export const ExamPaper: React.FC<{ x: number; y: number; w?: number; rot?: number; o?: number }> = ({ x, y, w = 460, rot = -6, o = 1 }) => {
  const k = w / 460;
  if (o <= 0) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: 460, height: 620, transform: `translate(-50%,-50%) rotate(${rot}deg) scale(${k})`, opacity: o, boxShadow: "0 18px 40px rgba(0,0,0,0.45)", overflow: "hidden", background: "#f2ead8" }}>
      <Img src={P7("paper_card.jpg")} style={{ position: "absolute", width: 1920 * 0.45, height: 1080 * 0.6, left: -60, top: -20 }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 42, textAlign: "center", fontFamily: FONT_KAI, fontSize: 40, letterSpacing: 14, color: "#2a221a" }}>期末考试</div>
      <div style={{ position: "absolute", left: 50, right: 50, top: 108, display: "flex", justifyContent: "space-between", fontFamily: FONT_KAI, fontSize: 21, color: "#4a3d2e" }}>
        <span>姓名 ________</span><span>得分 ______</span>
      </div>
      <div style={{ position: "absolute", left: 50, right: 50, top: 146, height: 2, background: "#a33a24", opacity: 0.6 }} />
      {["一、选择题", "二、填空题", "三、简答题"].map((s, i) => (
        <React.Fragment key={s}>
          <div style={{ position: "absolute", left: 50, top: 172 + i * 140, fontFamily: FONT_KAI, fontSize: 23, color: "#3b3127" }}>{s}</div>
          {[0, 1, 2].map((j) => <div key={j} style={{ position: "absolute", left: 80, right: 50, top: 216 + i * 140 + j * 30, height: 1.4, background: "rgba(60,48,34,0.32)" }} />)}
        </React.Fragment>
      ))}
    </div>
  );
};

// ───────────────────────── 嫌疑人软木板 ─────────────────────────
export const CARD_X = [330, 750, 1170, 1590];
export const CARD_Y = 630;
const CARD_W = 300, CARD_H = 375;
const CARD_ROT = [-3, 2, -1.5, 3];
const CARD_IMG = ["card_L193.jpg", "card_L072.jpg", "card_L044.jpg", ""];
const CARD_NAME = ["身体", "白天的你", "记忆", "？"];
const PIN = { x: 960, y: 205 };

/** 软木板：x[i] = 第 i 张卡红叉的时刻；notes[i] = 卡下面的纸条 */
export const Board: React.FC<{ t: number; at?: number; x?: (number | undefined)[]; notes?: ([string, number] | undefined)[]; qGlow?: number }> = ({ t, at = -99, x = [], notes = [], qGlow = 0 }) => {
  const pins = CARD_X.map((cx, i) => ({ x: cx + Math.sin(CARD_ROT[i] * 0.0174) * -CARD_H / 2, y: CARD_Y - CARD_H / 2 + 14 }));
  return (
    <AbsoluteFill style={{ background: "#5a3f24" }}>
      <Img src={P7("cork.jpg")} style={{ position: "absolute", width: 1920, height: 1080 }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 70% 65% at 50% 45%, rgba(255,214,150,0.18) 0%, rgba(0,0,0,0) 60%, rgba(10,6,2,0.45) 100%)" }} />
      {/* 红线：从中间的题签连到每张卡 */}
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        {pins.map((p, i) => {
          const k = easeOut(between(t, at + 0.2 + i * 0.12, at + 0.9 + i * 0.12));
          const sag = 40 + Math.abs(p.x - PIN.x) * 0.06;
          const mx = (PIN.x + p.x) / 2, my = (PIN.y + p.y) / 2 + sag;
          return <path key={i} d={`M ${PIN.x} ${PIN.y} Q ${mx} ${my} ${p.x} ${p.y}`} fill="none" stroke="#b3261e" strokeWidth={3} strokeDasharray={1400} strokeDashoffset={1400 * (1 - k)} style={{ filter: "drop-shadow(0 3px 2px rgba(0,0,0,0.4))" }} />;
        })}
      </svg>
      {/* 题签 */}
      <div style={{ position: "absolute", left: PIN.x, top: PIN.y + 8, transform: "translate(-50%, 0) rotate(-1.5deg)", background: "#f3ecdc", padding: "18px 44px 20px", boxShadow: "0 10px 22px rgba(0,0,0,0.4)", fontFamily: FONT_KAI, fontSize: 52, letterSpacing: 10, color: "#2a221a", whiteSpace: "pre" }}>谁在看梦？</div>
      <Pin x={PIN.x} y={PIN.y + 4} />
      {CARD_X.map((cx, i) => {
        const xa = x[i];
        const n = notes[i];
        return (
          <React.Fragment key={i}>
            <div style={{ position: "absolute", left: cx - CARD_W / 2, top: CARD_Y - CARD_H / 2, width: CARD_W, height: CARD_H + 64, transform: `rotate(${CARD_ROT[i]}deg)`, background: "#f3ecdc", padding: 10, boxShadow: "0 14px 26px rgba(0,0,0,0.45)" }}>
              {CARD_IMG[i] ? (
                <Img src={P7(CARD_IMG[i])} style={{ width: CARD_W - 20, height: CARD_H - 20, display: "block", filter: xa !== undefined && t > xa ? `grayscale(${between(t, xa, xa + 0.6) * 0.7})` : undefined }} />
              ) : (
                <div style={{ width: CARD_W - 20, height: CARD_H - 20, background: "radial-gradient(ellipse at 50% 45%, #1b2a55 0%, #070b1a 100%)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_KAI, fontSize: 170, color: GOLD, textShadow: `0 0 ${20 + 40 * qGlow}px rgba(255,200,110,${0.4 + 0.5 * qGlow})` }}>？</div>
              )}
              <div style={{ textAlign: "center", fontFamily: FONT_KAI, fontSize: 36, letterSpacing: 6, color: "#2a221a", marginTop: 8 }}>{CARD_NAME[i]}</div>
              {xa !== undefined && (
                <svg width={CARD_W} height={CARD_H} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
                  <Stroke d={`M 30 40 L ${CARD_W - 30} ${CARD_H - 30}`} p={between(t, xa, xa + 0.3)} w={14} len={500} />
                  <Stroke d={`M ${CARD_W - 30} 40 L 30 ${CARD_H - 30}`} p={between(t, xa + 0.25, xa + 0.55)} w={14} len={500} />
                </svg>
              )}
            </div>
            <Pin x={pins[i].x} y={pins[i].y} />
            {n && <Note text={n[0]} x={cx} y={CARD_Y + CARD_H / 2 + 92} o={between(t, n[1], n[1] + 0.35)} rot={i % 2 ? 3 : -3} />}
          </React.Fragment>
        );
      })}
    </AbsoluteFill>
  );
};
const Pin: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <div style={{ position: "absolute", left: x - 11, top: y - 11, width: 22, height: 22, borderRadius: "50%", background: "radial-gradient(circle at 35% 35%, #ff8a7a 0%, #c0281c 55%, #6e120c 100%)", boxShadow: "0 4px 6px rgba(0,0,0,0.5)" }} />
);
/** 撕下的小纸条（钉在卡下面） */
export const Note: React.FC<{ text: string; x: number; y: number; o: number; rot?: number; size?: number }> = ({ text, x, y, o, rot = -2, size = 34 }) =>
  o <= 0 ? null : (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) rotate(${rot}deg) scale(${1.25 - 0.25 * easeOut(o)})`, opacity: Math.min(1, o * 2) }}>
      <div style={{ background: "#f6f0e2", color: "#8c1f17", fontFamily: FONT_KAI, fontSize: size, letterSpacing: 4, padding: `${size * 0.3}px ${size * 0.6}px`, boxShadow: "0 6px 14px rgba(0,0,0,0.35)", filter: "url(#rough)", whiteSpace: "pre" }}>{text}</div>
    </div>
  );

// ───────────────────────── 放映厅（只有一个座位） ─────────────────────────
export const SCREEN = { cx: 960, cy: 400, w: 1120, h: 630 };
/** 银幕满屏 ↔ 放映厅全景：k=0 银幕正好占满画面，k=1 看到整个放映厅 */
export const theaterCam = (k: number) => ({ s: lerp(1920 / SCREEN.w, 1, k), y: lerp(540 - SCREEN.cy, 0, k) });

export const Theater: React.FC<{ k: number; on?: number; seatGlow?: number; children: React.ReactNode; extra?: React.ReactNode }> = ({ k, on = 1, seatGlow = 0, children, extra }) => {
  const c = theaterCam(k);
  const L = SCREEN.cx - SCREEN.w / 2, Tp = SCREEN.cy - SCREEN.h / 2;
  return (
    <AbsoluteFill style={{ background: "#040509" }}>
      <Cam s={c.s} ox={SCREEN.cx} oy={SCREEN.cy} y={c.y}>
        {/* 墙上幕布的褶皱暗影 */}
        <AbsoluteFill style={{ background: "repeating-linear-gradient(90deg, #0b0a10 0px, #120f17 34px, #08070c 68px)", opacity: 0.9 }} />
        <AbsoluteFill style={{ background: `radial-gradient(ellipse 60% 55% at 50% 38%, rgba(140,160,210,${0.16 * on}) 0%, rgba(0,0,0,0) 70%)` }} />
        {/* 地面反光 */}
        <div style={{ position: "absolute", left: 0, right: 0, top: 760, bottom: 0, background: `linear-gradient(to bottom, rgba(120,140,190,0) 0%, rgba(120,140,190,${0.08 * on}) 12%, rgba(0,0,0,0) 100%)` }} />
        {/* 放映的光束（从背后打来） */}
        <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, background: `linear-gradient(to top, rgba(220,230,255,${0.07 * on}), rgba(220,230,255,0))`, clipPath: `polygon(${L}px ${Tp + SCREEN.h}px, ${L + SCREEN.w}px ${Tp + SCREEN.h}px, ${L + SCREEN.w}px ${Tp}px, 1140px 1080px, 780px 1080px, ${L}px ${Tp}px)`, mixBlendMode: "screen" }} />
        {/* 银幕 */}
        <div style={{ position: "absolute", left: L, top: Tp, width: SCREEN.w, height: SCREEN.h, overflow: "hidden", background: "#000", boxShadow: `0 0 ${80 * on}px rgba(160,180,230,${0.25 * on})` }}>
          <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, transform: `scale(${SCREEN.w / 1920})`, transformOrigin: "0 0", opacity: on }}>{children}</div>
        </div>
        {/* 座位 */}
        <Seat on={on} glow={seatGlow} />
        {extra}
      </Cam>
    </AbsoluteFill>
  );
};
const Seat: React.FC<{ on: number; glow: number }> = ({ on, glow }) => {
  const rim = `rgba(170,190,240,${0.35 * on + 0.5 * glow})`;
  return (
    <div style={{ position: "absolute", left: 960, top: 1080, width: 0, height: 0, transform: "scale(1.3)", transformOrigin: "0 0" }}>
      {glow > 0 && <div style={{ position: "absolute", left: -340, top: -480, width: 680, height: 560, borderRadius: "50%", background: `radial-gradient(ellipse, rgba(255,210,140,${0.42 * glow}) 0%, rgba(255,180,90,${0.1 * glow}) 45%, rgba(0,0,0,0) 70%)` }} />}
      {/* 靠背 */}
      <div style={{ position: "absolute", left: -150, top: -345, width: 300, height: 330, borderRadius: "70px 70px 26px 26px", background: "linear-gradient(to bottom, #1c1418, #0b080b)", boxShadow: `inset 0 3px 0 ${rim}, 0 -2px 30px rgba(0,0,0,0.6)` }} />
      <div style={{ position: "absolute", left: -118, top: -312, width: 236, height: 290, borderRadius: "56px 56px 20px 20px", background: "linear-gradient(to bottom, #3a1f26, #160c10)", opacity: 0.9 }} />
      {/* 扶手 */}
      <div style={{ position: "absolute", left: -205, top: -175, width: 62, height: 200, borderRadius: 22, background: "#0d0a0d", boxShadow: `inset 0 2px 0 ${rim}` }} />
      <div style={{ position: "absolute", left: 143, top: -175, width: 62, height: 200, borderRadius: 22, background: "#0d0a0d", boxShadow: `inset 0 2px 0 ${rim}` }} />
    </div>
  );
};

// ───────────────────────── 宣纸竖排 ─────────────────────────
/** 宣纸竖排（右起）：cols 每列一句；at[i] 为每列写出的时刻；src 为落款 */
export const Xuan: React.FC<{ t: number; cols: string[]; at: number[]; src: string; srcAt: number; zoom?: number; seal?: string }> = ({ t, cols, at, src, srcAt, zoom = 1, seal = "齐物" }) => (
  <AbsoluteFill style={{ background: "#e9e1cf" }}>
    <Cam s={zoom}>
      <Img src={P7("paper_xuan.jpg")} style={{ position: "absolute", width: 1920, height: 1080 }} />
      <AbsoluteFill style={{ background: "linear-gradient(110deg, rgba(255,230,180,0.25), rgba(0,0,0,0) 50%, rgba(30,20,10,0.16))", mixBlendMode: "multiply" }} />
      {cols.map((c, i) => {
        const k = easeInOut(between(t, at[i], at[i] + 0.25 * c.length));
        return (
          <div key={i} style={{ position: "absolute", left: 1060 - i * 170, top: 210, writingMode: "vertical-rl", fontFamily: FONT_KAI, fontSize: 104, letterSpacing: 20, color: "#1d1813", clipPath: `inset(0 0 ${100 - 100 * k}% 0)`, textShadow: "0 0 1px rgba(29,24,19,0.6)" }}>{c}</div>
        );
      })}
      <div style={{ position: "absolute", left: 1060 - cols.length * 170 + 40, top: 560, writingMode: "vertical-rl", fontFamily: FONT_KAI, fontSize: 36, letterSpacing: 8, color: "rgba(29,24,19,0.7)", opacity: between(t, srcAt, srcAt + 0.6) }}>{src}</div>
      <Stamp text={seal} x={1060 - cols.length * 170 - 10} y={600} t={t} at={srcAt + 0.4} size={40} color="#b8352a" rot={0} paper font={FONT_KAI} />
    </Cam>
  </AbsoluteFill>
);

// ───────────────────────── 讲义卡 ─────────────────────────
export type Lec = { big: string; small?: string; at: number; smallAt?: number; tick?: number };
/** 米色讲义卡：标题 + 若干行（大字 + 小字说明 + 勾） */
export const Lecture: React.FC<{ t: number; title: string; titleAt: number; rows: Lec[]; zoom?: number; ox?: number; oy?: number; children?: React.ReactNode }> = ({ t, title, titleAt, rows, zoom = 1, ox = 960, oy = 540, children }) => (
  <AbsoluteFill style={{ background: "#ece3cf" }}>
    <Cam s={zoom} ox={ox} oy={oy}>
      <Img src={P7("paper_card.jpg")} style={{ position: "absolute", width: 1920, height: 1080 }} />
      <AbsoluteFill style={{ background: "linear-gradient(115deg, rgba(255,226,170,0.3) 0%, rgba(255,226,170,0) 45%, rgba(20,16,10,0.16) 100%)", mixBlendMode: "multiply" }} />
      <div style={{ position: "absolute", left: 420, top: 150, fontFamily: FONT_KAI, fontSize: 60, letterSpacing: 14, color: "#2a221a", clipPath: `inset(0 ${100 - 100 * easeInOut(between(t, titleAt, titleAt + 1))}% 0 0)`, whiteSpace: "pre" }}>{title}</div>
      <div style={{ position: "absolute", left: 420, top: 245, width: 1080 * easeOut(between(t, titleAt + 0.4, titleAt + 1.3)), height: 3, background: "#a33a24", opacity: 0.7 }} />
      {rows.map((r, i) => {
        const y = 320 + i * 150;
        const o = easeOut(between(t, r.at, r.at + 0.5));
        return (
          <React.Fragment key={i}>
            <div style={{ position: "absolute", left: 440, top: y, fontFamily: FONT_KAI, fontSize: 96, color: "#8c2a1d", opacity: o, transform: `translateY(${(1 - o) * 10}px)`, whiteSpace: "pre" }}>{r.big}</div>
            {r.small && r.smallAt !== undefined && (
              <div style={{ position: "absolute", left: 440 + r.big.length * 104 + 50, top: y + 32, fontFamily: FONT_KAI, fontSize: 46, letterSpacing: 4, color: "#2a221a", clipPath: `inset(0 ${100 - 100 * easeOut(between(t, r.smallAt, r.smallAt + 0.9))}% 0 0)`, whiteSpace: "pre" }}>{r.small}</div>
            )}
            {r.tick !== undefined && (
              <svg width={80} height={80} style={{ position: "absolute", left: 340, top: y + 18, overflow: "visible" }}>
                <Stroke d="M 8 40 L 30 64 L 72 10" p={between(t, r.tick, r.tick + 0.35)} w={8} len={140} color="#b3261e" />
              </svg>
            )}
          </React.Fragment>
        );
      })}
      {children}
    </Cam>
  </AbsoluteFill>
);

// ───────────────────────── 走纸波形 ─────────────────────────
/** 确定性的“脑电”噪声：几组正弦叠加 + 种子相位 */
export const wave = (u: number, seed: number, mix: [number, number][]) => {
  const r = rng(seed);
  let v = 0;
  for (const [f, a] of mix) v += a * Math.sin(u * f + r() * 6.28) * (0.7 + 0.3 * Math.sin(u * f * 0.13 + r() * 6.28));
  return v;
};
/** 一条走纸曲线：x 从 x0 到 x1，值 = f(时间)；纸以 speed px/s 向左走，笔在 x1 */
export const Trace: React.FC<{ t: number; x0: number; x1: number; y: number; speed: number; f: (time: number) => number; color?: string; w?: number; step?: number }> = ({ t, x0, x1, y, speed, f, color = "#1f1a14", w = 2.4, step = 3 }) => {
  const pts: string[] = [];
  for (let x = x0; x <= x1; x += step) pts.push(`${x.toFixed(1)},${(y + f(t - (x1 - x) / speed)).toFixed(1)}`);
  return <polyline points={pts.join(" ")} fill="none" stroke={color} strokeWidth={w} strokeLinejoin="round" strokeLinecap="round" />;
};

/** 一张冲洗出来的照片（白边） */
export const Print: React.FC<{ src: string; x: number; y: number; w: number; h: number; rot?: number; o?: number; s?: number; bg?: string; children?: React.ReactNode }> = ({ src, x, y, w, h, rot = 0, o = 1, s = 1, bg, children }) =>
  o <= 0 ? null : (
    <div style={{ position: "absolute", left: x, top: y, width: w + 16, height: h + 16, transform: `translate(-50%,-50%) rotate(${rot}deg) scale(${s})`, background: bg ?? "#f4efe4", padding: 8, opacity: o, boxShadow: "0 12px 26px rgba(0,0,0,0.45)" }}>
      {src && <Img src={P7(src)} style={{ width: w, height: h, objectFit: "cover", display: "block" }} />}
      {children}
    </div>
  );
