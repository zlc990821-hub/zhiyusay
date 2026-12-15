// EP09 S17–S22：科学能接住的部分 → 今天没法检验的部分 → 路和走路的人 → 镜子里那个还在的你 → 路通向月亮
import React from "react";
import { AbsoluteFill, Img } from "remotion";
import { Stamp } from "../ep05/fx";
import { T } from "./timing";
import { Aside8, Cam, clamp, ease, easeInOut, FONT_NOTE, lerp, P9, Plate9, Src } from "./kit";

type S = React.FC<{ t: number }>;

// ───────── S17 大脑：找不到一块写着“我”的地方 ─────────
export const BRAIN = { x: 1010, y: 560 };
const SPOTS = [{ x: -150, y: -40 }, { x: 120, y: -90 }, { x: 40, y: 60 }, { x: -60, y: 20 }, { x: 170, y: 40 }];
export const S17: S = ({ t }) => {
  const a = T.brain - 0.2;
  const u = clamp((t - a) / 2.8) * (SPOTS.length - 1);
  const i = Math.min(SPOTS.length - 2, Math.floor(u)), f = easeInOut(u - i);
  const px = BRAIN.x + lerp(SPOTS[i].x, SPOTS[i + 1].x, f), py = BRAIN.y + lerp(SPOTS[i].y, SPOTS[i + 1].y, f);
  const scan = ease(t, a, a + 0.4) * (1 - ease(t, T.patients - 0.6, T.patients));
  const none = ease(t, a + 2.9, a + 3.3);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Img src={P9("print_L033.jpg")} style={{ position: "absolute", left: 960 - 573, top: 90, height: 900, transform: `scale(${lerp(1.0, 1.08, ease(t, T.sci - 0.3, T.patients))})`, transformOrigin: `${BRAIN.x}px ${BRAIN.y - 90}px` }} />
      {scan > 0 && (
        <div style={{ position: "absolute", left: px - 70, top: py - 50, width: 140, height: 100, opacity: scan, border: "2px dashed rgba(120,190,255,0.9)", borderRadius: 6, boxShadow: "0 0 20px rgba(90,160,255,0.4)" }}>
          <div style={{ position: "absolute", left: 0, top: -40, fontFamily: FONT_NOTE, fontSize: 24, color: "rgba(170,215,255,0.95)", whiteSpace: "pre" }}>{none > 0.5 ? "“我”：未找到" : "找“我”……"}</div>
        </div>
      )}
      <Aside8 text="（大脑：查无此人）" x={1240} y={300} o={none * (1 - ease(t, T.patients - 0.4, T.patients))} size={32} />
      <Src text="Squire (2004) 记忆系统 · Strohminger & Nichols (2015) Psych. Sci." />
    </AbsoluteFill>
  );
};

// ───────── S18 窗边的光：往事丢了，脾气、手艺、感情还在 ─────────
export const S18: S = ({ t }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Plate9 src="plate_L103.jpg" t={t} t0={T.patients - 0.4} t1={T.untest + 0.4} zoom={[1.0, 1.1]} ox={1200} oy={420} />
    <Src text="Strohminger & Nichols (2015)：家属觉得“人变了”，看的是品性，不是记性" dark />
  </AbsoluteFill>
);

// ───────── S19 发光的人离开身体：人走之后，又去了哪儿（今天没法检验） ─────────
export const S19: S = ({ t }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Plate9 src="plate_L220.jpg" t={t} t0={T.untest - 0.4} t1={T.change + 0.4} zoom={[1.0, 1.16]} ox={960} oy={520} />
    <Stamp text="猜想 · 今天还无法检验" x={1430} y={250} t={t} at={T.untest + 1.0} size={44} rot={-6} />
  </AbsoluteFill>
);

// ───────── S20 过去是一条路；你是那个在走路的；雨冲掉一段，再走一遍 ─────────
export const WALKER = { x: 960, y: 860 };
const RAIN = Array.from({ length: 140 }, (_, i) => ({ x: (i * 137.5) % 1920, d: (i * 0.618) % 1, l: 40 + ((i * 31) % 50) }));
export const S20: S = ({ t }) => {
  const push = ease(t, T.change - 0.3, T.stays + 2.0);
  const rain = ease(t, T.rain - 0.3, T.rain + 0.3) * (1 - ease(t, T.again + 0.2, T.again + 1.0));
  const wash = ease(t, T.rain + 0.2, T.rain + 1.4);
  const redo = ease(t, T.again + 0.1, T.again + 2.0);
  const walker = ease(t, T.walker - 0.1, T.walker + 0.8);
  const edge = lerp(70, -30, redo); // 被冲掉的那一段的下沿（%）：重新走一遍时从下往上收回
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Cam s={lerp(1.0, 1.12, push)} ox={WALKER.x} oy={WALKER.y - 200}>
        <Plate9 src="plate_L063.jpg" t={t} t0={0} t1={1} zoom={[1, 1]} />
        {wash > 0 && (
          <AbsoluteFill style={{ opacity: wash, WebkitMaskImage: `linear-gradient(180deg, #000 0%, #000 ${Math.max(0, edge - 12)}%, transparent ${Math.max(0, edge)}%)` }}>
            <Plate9 src="plate_L063.jpg" t={t} t0={0} t1={1} zoom={[1, 1]} filter="blur(16px) saturate(0.35) brightness(0.78)" />
          </AbsoluteFill>
        )}
        <AbsoluteFill style={{ background: `radial-gradient(circle at ${WALKER.x}px ${WALKER.y - 60}px, rgba(255,228,170,${0.32 * walker}) 0%, rgba(255,228,170,0) 9%)`, mixBlendMode: "screen" }} />
      </Cam>
      {rain > 0 && (
        <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, opacity: rain }}>
          {RAIN.map((r, i) => {
            const y = ((t * 1.6 + r.d) % 1) * 1300 - 150;
            return <line key={i} x1={r.x + y * 0.18} y1={y} x2={r.x + (y + r.l) * 0.18} y2={y + r.l} stroke="rgba(220,230,240,0.45)" strokeWidth={1.4} />;
          })}
          <rect x={0} y={0} width={1920} height={1080} fill="rgba(40,50,60,0.18)" />
        </svg>
      )}
    </AbsoluteFill>
  );
};

// ───────── S21 镜子里，是一个星空做的自己 ─────────
export const SELF = { x: 900, y: 480 };
export const S21: S = ({ t }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Plate9 src="plate_L095.jpg" t={t} t0={T.someday - 0.4} t1={T.dunno + 0.4} zoom={[1.0, 1.28]} ox={SELF.x} oy={SELF.y} />
  </AbsoluteFill>
);

// ───────── S22 路通向月亮：不知道，所以继续探索 ─────────
export const S22: S = ({ t }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Plate9 src="plate_L204.jpg" t={t} t0={T.dunno - 0.6} t1={T.dunno + 8} zoom={[1.0, 1.12]} ox={960} oy={220} />
  </AbsoluteFill>
);
