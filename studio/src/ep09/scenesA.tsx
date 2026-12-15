// EP09 S01–S08：你以为的“我”（剪影里的天）→ 标题 → 拆开看（四层）→ 身 → 迹（胶片）→ 我（小火）
import React from "react";
import { AbsoluteFill, Img } from "remotion";
import { T } from "./timing";
import {
  Aside8, between, Cam, Cell, clamp, Dark, Dust, ease, easeInOut, easeOut, Film, Flame, FONT_KAI, GOLD, lerp, MEMS, P9, Plate9, Polaroid, pulsePath, Say, Src,
} from "./kit";
import { Person4 } from "./person";

type S = React.FC<{ t: number }>;

// ───────── S01 剪影里装着一片天；往事一张张贴上去，又散掉；镜头推进那片天，出标题 ─────────
export const SKY = { x: 940, y: 470 };
const POLS = [
  { img: "L045", label: "名字", x: 700, y: 420, rot: -7, at: () => T.name },
  { img: "L102", label: "长相", x: 1030, y: 360, rot: 5, at: () => T.name + 0.8 },
  { img: "L012", label: "在哪长大", x: 840, y: 650, rot: -3, at: () => T.name + 1.55 },
  { img: "L136", label: "喜欢过谁", x: 1110, y: 640, rot: 7, at: () => T.liked },
  { img: "L214", label: "吃过什么亏", x: 640, y: 720, rot: 4, at: () => T.liked + 1.1 },
];
export const S01: S = ({ t }) => {
  const push = ease(t, T.left + 0.6, T.title + 1.4);
  const s = lerp(1.0, 2.6, push);
  const gone = ease(t, T.gone + 0.2, T.gone + 1.4);
  const titleO = ease(t, T.title - 0.1, T.title + 0.8);
  const epO = ease(t, T.ep + 0.1, T.ep + 0.9);
  return (
    <AbsoluteFill style={{ background: "#0d0d0d" }}>
      <Cam s={s} ox={SKY.x} oy={SKY.y}>
        <Plate9 src="plate_L100.jpg" t={t} t0={0} t1={T.left} zoom={[1.06, 1.0]} ox={SKY.x} oy={SKY.y} />
        {POLS.map((p, i) => {
          const a = p.at();
          const k = easeOut(between(t, a - 0.15, a + 0.45));
          const fade = ease(t, T.allMem, T.allMem + 1.2);
          const blank = ease(t, T.gone + i * 0.12, T.gone + 0.7 + i * 0.12);
          const o = k * (1 - ease(t, T.gone + 0.6 + i * 0.12, T.gone + 1.1 + i * 0.12));
          return <Polaroid key={p.img} img={p.img} label={p.label} x={p.x} y={p.y + (1 - k) * 40} rot={p.rot + (1 - k) * 8} o={o} s={1.15 - 0.15 * k} fade={fade * 0.6} blank={blank} w={230} />;
        })}
        {POLS.map((p, i) => <Dust key={i} x={p.x - 115} y={p.y - 120} w={230} h={260} k={between(t, T.gone + 0.6 + i * 0.12, T.gone + 2.6 + i * 0.12)} n={70} color="246,236,214" />)}
      </Cam>
      {/* 标题：在那片天里 */}
      <Say text="第 9 期" y={330} size={34} o={epO} font={FONT_KAI} color={GOLD} spacing={14} />
      <Say text={"记忆没了，\n我还是我吗？"} y={410} size={100} o={titleO} spacing={10} shadow="0 2px 30px rgba(0,20,50,0.55)" />
    </AbsoluteFill>
  );
};

// ───────── S02 一个人一层层通向星系（拆开看） ─────────
export const S02: S = ({ t }) => {
  const k = ease(t, T.split - 0.3, T.four + 0.6);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Img src={P9("print_L221.jpg")} style={{ position: "absolute", left: 960 - 345, top: 40, height: 1000, transform: `scale(${lerp(1.0, 1.12, k)}) translateY(${lerp(30, -20, k)}px)`, transformOrigin: "50% 60%" }} />
    </AbsoluteFill>
  );
};

// ───────── S03 一个人的轮廓，被切成四层（身 · 迹 · 我 · 观） ─────────
export const BODY_PT = { x: 960, y: 762 };
export const S03: S = ({ t }) => {
  const t0 = T.four - 0.3;
  const draw = ease(t, t0, t0 + 1.4);
  const sep = ease(t, t0 + 1.3, t0 + 2.3);
  const L = (i: number) => ease(t, t0 + 2.0 + (3 - i) * 0.45, t0 + 2.6 + (3 - i) * 0.45);
  const lab = [L(0), L(1), L(2), L(3)];
  const hiB = ease(t, T.body - 0.1, T.body + 0.6);
  const zoom = ease(t, T.body + 1.0, T.body + 2.1);
  return (
    <AbsoluteFill style={{ background: "#060505" }}>
      <Dark />
      <Cam s={lerp(1, 2.4, zoom)} ox={BODY_PT.x} oy={BODY_PT.y}>
        <Person4 t={t} draw={draw} sep={sep} plate={lab} label={lab} icon={lab} hi={[1 - hiB, 1 - hiB, 1 - hiB, 1]} dim={0.75} />
      </Cam>
    </AbsoluteFill>
  );
};

// ───────── S04 身：一条脉搏线 ─────────
export const S04: S = ({ t }) => {
  const t0 = T.body + 1.0;
  const p = clamp((t - t0) / 1.8);
  const breathe = 1 + 0.06 * Math.sin((t - t0) * 1.4);
  const phase = Math.max(0, t - t0 - 1.8) * 260;
  const head = 1920 * easeOut(p);
  return (
    <AbsoluteFill style={{ background: "#070505" }}>
      <Dark warm={1.4} />
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 50% 36% at 50% 52%, rgba(200,60,50,${0.12 * breathe}) 0%, rgba(0,0,0,0) 70%)` }} />
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <defs><clipPath id="pulse9"><rect x={0} y={0} width={head} height={1080} /></clipPath></defs>
        <path d={pulsePath(-40, 1960, 560, 230 * breathe, 760, phase)} fill="none" stroke="rgba(255,140,110,0.92)" strokeWidth={5} clipPath="url(#pulse9)" style={{ filter: "drop-shadow(0 0 10px rgba(255,100,70,0.85))" }} />
        {p < 1 && <circle cx={head} cy={560} r={9} fill="#fff1e6" style={{ filter: "drop-shadow(0 0 14px rgba(255,140,110,1))" }} />}
      </svg>
      <Src text="出处：七魄（身的本能）" />
    </AbsoluteFill>
  );
};

// ───────── S05 骑车的人（学会了，就不用再想） ─────────
export const S05: S = ({ t }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Plate9 src="plate_L150.jpg" t={t} t0={T.beat + 1.0} t1={T.trace + 0.6} zoom={[1.1, 1.38]} ox={1130} oy={880} />
  </AbsoluteFill>
);

// ───────── S06 迹：一个人坐在满地的剪报里 ─────────
export const S06: S = ({ t }) => {
  const k = ease(t, T.trace - 0.3, T.inTime + 0.8);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <AbsoluteFill style={{ transform: `rotate(${lerp(-4, 3, k)}deg) scale(${lerp(1.08, 1.32, k)})`, transformOrigin: "960px 560px" }}>
        <Plate9 src="plate_L226.jpg" t={t} t0={0} t1={1} zoom={[1, 1]} />
      </AbsoluteFill>
      <Src text="出处：地魂（记忆所在）" />
    </AbsoluteFill>
  );
};

// ───────── S07 迹：灯箱上的一卷胶片，一格一格往前写 ─────────
const FW = 330, GAP = FW * 0.07, X0 = 0, HEAD_X = 1500;
const filmOffset = (t: number) => {
  const a = T.inTime - 1.0, stop = T.rewrite + 0.2, v = 120;
  if (t < stop) return v * Math.max(0, t - a);
  const dt = Math.min(1.2, t - stop);
  return v * (stop - a) + v * (dt - (dt * dt) / 2.4);
};
const cellX = (i: number, t: number) => X0 + GAP + i * (FW + GAP) - filmOffset(t);
const cellAt = (x: number, t: number) => Math.round((x - X0 - GAP + filmOffset(t)) / (FW + GAP));
export const S07: S = ({ t }) => {
  const iRe = cellAt(900, T.fade + 1.1);    // 会被改写
  const iClr = cellAt(560, T.fade + 2.2);   // 会被清空
  const iRem = cellAt(960 - FW / 2, T.rewrite + 1.4); // 想起一次
  const cells: Cell[] = Array.from({ length: 40 }, (_, i) => {
    const sx = cellX(i, t);
    // 写头右边还没写：空白；过了写头才显影
    const written = clamp((HEAD_X - sx) / 140);
    const age = clamp((HEAD_X - sx) / 1400);
    const c: Cell = { img: MEMS[(i * 7) % MEMS.length], empty: 0.92 * (1 - written), blank: 0.35 * (1 - written) * written * 4, fade: ease(t, T.fade, T.fade + 1.0) * age * 0.9 };
    if (i === iRe) { c.swap = MEMS[(i * 7 + 5) % MEMS.length]; c.swapK = between(t, T.fade + 1.1, T.fade + 1.9); }
    if (i === iClr) c.blank = Math.max(c.blank ?? 0, ease(t, T.fade + 2.1, T.fade + 2.8));
    if (i === iRem) {
      c.glow = ease(t, T.rewrite + 0.2, T.rewrite + 0.8) * (1 - ease(t, T.rewrite + 3.2, T.rewrite + 4.0));
      c.swap = MEMS[(i * 7 + 3) % MEMS.length]; c.swapK = between(t, T.rewrite + 1.6, T.rewrite + 2.6); c.tint = 1; c.fade = 0;
    }
    return c;
  });
  const asideO = ease(t, T.rewrite + 2.4, T.rewrite + 3.0);
  return (
    <AbsoluteFill style={{ background: "#050403" }}>
      <Dark />
      <Film x={0} y={520} fw={FW} cells={cells} offset={filmOffset(t)} />
      {/* 写头：一道细光 */}
      <div style={{ position: "absolute", left: HEAD_X - 1, top: 300, width: 2, height: 440, background: "linear-gradient(180deg, rgba(255,230,180,0), rgba(255,230,180,0.85), rgba(255,230,180,0))", boxShadow: "0 0 18px 4px rgba(255,210,140,0.5)", opacity: 1 - ease(t, T.rewrite, T.rewrite + 0.8) }} />
      {/* 时间的方向 */}
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, opacity: 0.7 * ease(t, T.inTime, T.inTime + 1) }}>
        <line x1={720} y1={790} x2={1200} y2={790} stroke={GOLD} strokeWidth={1.5} opacity={0.6} />
        <path d="M 1188 782 L 1202 790 L 1188 798" fill="none" stroke={GOLD} strokeWidth={1.5} opacity={0.6} />
      </svg>
      <Say text="时间" y={804} size={28} o={0.75 * ease(t, T.inTime, T.inTime + 1)} color={GOLD} spacing={10} font={FONT_KAI} />
      <Aside8 text="（迹：每次被想起，我都要重新上妆）" x={1040} y={720} o={asideO} size={32} />
      <Src text="出处：唯识“种子 · 熏习”" />
    </AbsoluteFill>
  );
};

// ───────── S08 我：一团小火 ─────────
export const FLAME_PT = { x: 960, y: 640 };
const EMBERS = Array.from({ length: 26 }, (_, i) => ({ d: (i * 0.37) % 1, x: ((i * 53) % 41) - 20, v: 0.6 + ((i * 17) % 10) / 12 }));
export const S08: S = ({ t }) => {
  const jumps = [T.temper, T.temper + 1.0, T.next];
  const jump = jumps.reduce((m, a) => Math.max(m, Math.exp(-Math.pow((t - a - 0.15) / 0.18, 2))), 0);
  return (
    <AbsoluteFill style={{ background: "#040302" }}>
      <Dark warm={1.2} />
      <Flame x={FLAME_PT.x} y={FLAME_PT.y} s={1.7} t={t} jump={jump} glow={1 + 0.4 * jump} />
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        {EMBERS.map((e, i) => {
          const u = ((t * 0.35 * e.v + e.d) % 1);
          return <circle key={i} cx={FLAME_PT.x + e.x * (1 + u * 3) + 12 * Math.sin(t * 2 + i)} cy={FLAME_PT.y - 260 - u * 380} r={2.2 * (1 - u)} fill={`rgba(255,200,120,${0.8 * (1 - u) * (0.4 + jump)})`} />;
        })}
      </svg>
      <Src text="出处：人魂（此刻的心性）" />
    </AbsoluteFill>
  );
};
