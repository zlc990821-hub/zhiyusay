// EP09 主图：一个人的轮廓被四块玻璃板切成四层（从下往上：身 · 迹 · 我 · 观）。
// 第一次出现在“拆开看”，之后在“记忆没了，会发生什么”里回来，各层的状态跟着旁白变。
import React from "react";
import { AbsoluteFill } from "remotion";
import { Cell, clamp, easeOut, Film, Flame, FONT_KAI, Halo, lerp, MEMS, personPath, pulsePath } from "./kit";

export const FIG = { cx: 960, top: 165, h: 620 };
const k = FIG.h / 760;
// 每层在轮廓里的纵向范围（未展开时），从上到下：观、我、迹、身
const RANGES: [number, number][] = [[0, 170], [170, 360], [360, 520], [520, 760]].map(([a, b]) => [FIG.top + a * k, FIG.top + b * k]);
const OFF = [-75, -25, 25, 75];
const NAMES = ["观", "我", "迹", "身"];
const PLATE_W = 820;

/** 展开后第 i 层（0=观…3=身）的中心 y */
export const layerY = (i: number, sep = 1) => (RANGES[i][0] + RANGES[i][1]) / 2 + OFF[i] * sep;

export type PersonState = {
  t: number;
  draw?: number;          // 轮廓描出来 0→1
  sep?: number;           // 展开 0→1
  plate?: number[];       // 各层玻璃板出现（观,我,迹,身）
  label?: number[];       // 各层字
  icon?: number[];        // 各层里的东西
  hi?: number[];          // 高亮（其余层变暗）
  dim?: number;           // 非高亮层的暗度
  filmBlank?: number;     // 迹：胶片被清空 0→1（从左往右）
  relit?: number;         // 迹：被别人记着，亮回来的格子 0→1
  flameUp?: number;       // 我：火更亮
  haloUp?: number;        // 观：光更亮
  fill?: number;          // 轮廓里的暖色填充
};

export const Person4: React.FC<PersonState> = ({ t, draw = 1, sep = 1, plate = [1, 1, 1, 1], label = [1, 1, 1, 1], icon = [1, 1, 1, 1], hi, dim = 0.6, filmBlank = 0, relit = 0, flameUp = 0, haloUp = 0, fill = 0.25 }) => {
  const d = personPath(FIG.cx, FIG.top + FIG.h, FIG.h);
  const lum = (i: number) => (hi ? lerp(1 - dim, 1, clamp(hi[i])) : 1);
  const offset = 26 * t;
  const cells: Cell[] = Array.from({ length: 30 }, (_, j) => {
    const sx = 6 + j * 118 - offset; // 屏幕上的大致位置（相对板子左边）
    const wipe = clamp(filmBlank * 1.25 - (sx / PLATE_W) * 0.25);
    const back = j % 3 === 1 ? clamp(relit * 3 - (j % 9) / 9 * 2) : 0;
    return { img: MEMS[j % MEMS.length], blank: Math.max(0, wipe - back), glow: back * (1 - clamp(relit * 1.4 - 0.6)) * 0.9, fade: 0.15 };
  });
  return (
    <AbsoluteFill>
      {/* 玻璃板与板上的东西 */}
      {[0, 1, 2, 3].map((i) => {
        const [a, b] = RANGES[i];
        const cy = layerY(i, sep), h = b - a + 24;
        const po = clamp(plate[i]) * lum(i), io = clamp(icon[i]) * lum(i);
        return (
          <div key={i} style={{ position: "absolute", left: FIG.cx - PLATE_W / 2, top: cy - h / 2, width: PLATE_W, height: h, opacity: po, overflow: "hidden", borderRadius: 12,
            background: i === 0 ? "rgba(255,240,210,0.03)" : "linear-gradient(180deg, rgba(40,32,24,0.55), rgba(18,14,10,0.55))",
            border: i === 0 ? "none" : "1px solid rgba(242,207,138,0.28)", boxShadow: i === 0 ? undefined : "inset 0 1px 0 rgba(255,236,200,0.18), 0 10px 30px rgba(0,0,0,0.4)" }}>
            {i === 3 && io > 0 && (
              <svg width={PLATE_W} height={h} style={{ position: "absolute", inset: 0, opacity: io }}>
                <path d={pulsePath(0, PLATE_W, h * 0.55, h * 0.32, 300, t * 140)} fill="none" stroke="rgba(255,150,110,0.9)" strokeWidth={3} style={{ filter: "drop-shadow(0 0 6px rgba(255,120,80,0.8))" }} />
              </svg>
            )}
            {i === 2 && io > 0 && <div style={{ position: "absolute", inset: 0, opacity: io }}><Film x={0} y={h / 2} fw={110} cells={cells} offset={offset % 118} width={PLATE_W} light={0.9} /></div>}
            {i === 1 && io > 0 && <Flame x={PLATE_W / 2} y={h * 0.86} s={0.62} t={t} o={io} glow={0.8 + flameUp} jump={0.15 * flameUp * Math.sin(t * 9)} />}
            {i === 0 && io > 0 && <Halo x={PLATE_W / 2} y={h / 2} t={t} r={150 + 60 * haloUp} o={io * (0.75 + 0.25 * haloUp)} />}
          </div>
        );
      })}
      {/* 观的光，不被板子框住：往外溢 */}
      {haloUp > 0 && <Halo x={FIG.cx} y={layerY(0, sep)} t={t} r={420} o={0.6 * haloUp * lum(0)} />}
      {/* 人的轮廓：四段，各自上下错开 */}
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <defs>
          {RANGES.map(([a, b], i) => <clipPath key={i} id={`slice9_${i}`}><rect x={0} y={a - (i === 0 ? 40 : 0)} width={1920} height={b - a + (i === 0 ? 40 : 0) + (i === 3 ? 40 : 0)} /></clipPath>)}
          <linearGradient id="fill9" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="rgba(255,236,196,0.5)" /><stop offset="1" stopColor="rgba(255,200,140,0.15)" /></linearGradient>
        </defs>
        {RANGES.map((_, i) => (
          <g key={i} clipPath={`url(#slice9_${i})`} transform={`translate(0 ${OFF[i] * sep})`} opacity={lum(i)}>
            <g clipPath={`url(#slice9_${i})`}>
              <path d={d} fill="url(#fill9)" opacity={fill * clamp(draw * 2 - 1)} />
              <path d={d} fill="none" stroke="rgba(242,207,138,0.95)" strokeWidth={3} strokeDasharray={3200} strokeDashoffset={3200 * (1 - easeOut(clamp(draw)))} style={{ filter: "drop-shadow(0 0 8px rgba(255,200,120,0.6))" }} />
            </g>
          </g>
        ))}
      </svg>
      {/* 层名 */}
      {NAMES.map((n, i) => {
        const o = clamp(label[i]) * lum(i);
        if (o <= 0) return null;
        return (
          <div key={n} style={{ position: "absolute", left: FIG.cx - PLATE_W / 2 - 120, top: layerY(i, sep) - 44, width: 88, textAlign: "center", fontFamily: FONT_KAI, fontSize: 64, color: "rgba(250,236,206,0.96)", opacity: o,
            textShadow: "0 0 18px rgba(255,200,120,0.55)", transform: `translateX(${(1 - o) * -14}px)` }}>{n}</div>
        );
      })}
    </AbsoluteFill>
  );
};
