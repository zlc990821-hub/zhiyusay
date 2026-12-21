// 胶片格里的小画（全部代码线描）：往事的“缩略图”。
import React from "react";
import { C, ga } from "./kit";

const st = (w: number) => ({ fill: "none", stroke: C.gold, strokeWidth: Math.max(1.4, w / 110), strokeLinecap: "round" as const, strokeLinejoin: "round" as const });

/** 小人（站着）：脚底 (x,y)，高 h */
export const stick = (x: number, y: number, h: number, key: string | number, arm = 0, sw = 2) => (
  <g key={key} fill="none" stroke={C.gold} strokeWidth={sw} strokeLinecap="round">
    <circle cx={x} cy={y - h * 0.86} r={h * 0.13} />
    <path d={`M ${x} ${y - h * 0.72} L ${x} ${y - h * 0.32} M ${x} ${y - h * 0.32} L ${x - h * 0.15} ${y} M ${x} ${y - h * 0.32} L ${x + h * 0.15} ${y}`} />
    <path d={`M ${x} ${y - h * 0.62} L ${x - h * 0.2} ${y - h * 0.42} M ${x} ${y - h * 0.62} L ${x + h * (0.2 + 0.18 * arm)} ${y - h * (0.42 + 0.2 * arm)}`} />
  </g>
);

/** 第 i 格往事（随便几样日常：房子、树、太阳、两个人、杯子、门、雨伞、自行车） */
export const memGlyph = (i: number, w: number, h: number) => {
  const s = st(w), k = i % 8, cx = w / 2, by = h * 0.82;
  switch (k) {
    case 0: return <g {...s}><path d={`M ${cx - w * 0.22} ${by} L ${cx - w * 0.22} ${h * 0.45} L ${cx} ${h * 0.25} L ${cx + w * 0.22} ${h * 0.45} L ${cx + w * 0.22} ${by} Z M ${cx - w * 0.05} ${by} L ${cx - w * 0.05} ${h * 0.6} L ${cx + w * 0.07} ${h * 0.6} L ${cx + w * 0.07} ${by}`} /><path d={`M ${w * 0.08} ${by} L ${w * 0.92} ${by}`} stroke={ga(0.4)} /></g>;
    case 1: return <g {...s}><circle cx={w * 0.72} cy={h * 0.3} r={h * 0.1} />{stick(w * 0.38, by, h * 0.55, "a")}<path d={`M ${w * 0.08} ${by} L ${w * 0.92} ${by}`} stroke={ga(0.4)} /></g>;
    case 2: return <g {...s}>{stick(w * 0.36, by, h * 0.55, "a")}{stick(w * 0.62, by, h * 0.5, "b")}<path d={`M ${w * 0.08} ${by} L ${w * 0.92} ${by}`} stroke={ga(0.4)} /></g>;
    case 3: return <g {...s}><path d={`M ${cx} ${by} L ${cx} ${h * 0.5}`} /><circle cx={cx} cy={h * 0.38} r={h * 0.18} /><path d={`M ${w * 0.08} ${by} L ${w * 0.92} ${by}`} stroke={ga(0.4)} /></g>;
    case 4: return <g {...s}><path d={`M ${cx - w * 0.12} ${h * 0.35} L ${cx - w * 0.1} ${h * 0.72} L ${cx + w * 0.1} ${h * 0.72} L ${cx + w * 0.12} ${h * 0.35} Z M ${cx + w * 0.12} ${h * 0.42} C ${cx + w * 0.22} ${h * 0.42} ${cx + w * 0.22} ${h * 0.6} ${cx + w * 0.11} ${h * 0.6}`} /><path d={`M ${w * 0.2} ${h * 0.75} L ${w * 0.8} ${h * 0.75}`} /></g>;
    case 5: return <g {...s}><path d={`M ${cx - w * 0.14} ${by} L ${cx - w * 0.14} ${h * 0.18} L ${cx + w * 0.14} ${h * 0.18} L ${cx + w * 0.14} ${by}`} /><circle cx={cx + w * 0.08} cy={h * 0.52} r={2.5} fill={C.gold} /></g>;
    case 6: return <g {...s}><path d={`M ${cx - w * 0.22} ${h * 0.45} Q ${cx} ${h * 0.12} ${cx + w * 0.22} ${h * 0.45} Z M ${cx} ${h * 0.45} L ${cx} ${h * 0.75} Q ${cx} ${h * 0.82} ${cx - w * 0.05} ${h * 0.78}`} />{[0.2, 0.4, 0.6, 0.8].map((u) => <path key={u} d={`M ${w * u} ${h * 0.1} L ${w * u - 6} ${h * 0.22}`} stroke={ga(0.4)} />)}</g>;
    default: return <g {...s}><circle cx={w * 0.3} cy={h * 0.66} r={h * 0.14} /><circle cx={w * 0.7} cy={h * 0.66} r={h * 0.14} /><path d={`M ${w * 0.3} ${h * 0.66} L ${w * 0.45} ${h * 0.42} L ${w * 0.62} ${h * 0.42} L ${w * 0.7} ${h * 0.66} M ${w * 0.45} ${h * 0.42} L ${w * 0.52} ${h * 0.66} L ${w * 0.62} ${h * 0.42}`} /></g>;
  }
};

/** 旧账那一格：一个人指着另一个人（看不起你） */
export const despiseGlyph = (w: number, h: number) => {
  const by = h * 0.86;
  return (
    <g>
      {stick(w * 0.34, by, h * 0.62, "a", 1, Math.max(1.6, w / 100))}
      <g transform={`translate(${w * 0.68} 0)`}>
        <g fill="none" stroke={C.gold} strokeWidth={Math.max(1.6, w / 100)} strokeLinecap="round">
          <circle cx={0} cy={by - h * 0.37} r={h * 0.075} />
          <path d={`M 0 ${by - h * 0.29} L 0 ${by - h * 0.08} M 0 ${by - h * 0.08} L ${-h * 0.08} ${by} M 0 ${by - h * 0.08} L ${h * 0.08} ${by} M 0 ${by - h * 0.24} L ${-h * 0.1} ${by - h * 0.14} M 0 ${by - h * 0.24} L ${h * 0.1} ${by - h * 0.14}`} />
        </g>
      </g>
      <path d={`M ${w * 0.06} ${by} L ${w * 0.94} ${by}`} stroke={ga(0.4)} strokeWidth={1.5} />
    </g>
  );
};
