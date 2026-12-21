// EP10 S01–S05：话刚出口 / 门刚摔上 → 标题 → 锅（误解）→ 四层 → 身（警报）→ 一阵心跳，四格胶片
import React from "react";
import { AbsoluteFill } from "remotion";
import { T } from "./timing";
import {
  Aside, Bell, Bg, between, Big, bubblePath, Bust, C, Cam, clamp, Cup, Door, Dust, ease, easeInOut, easeOut, Ecg, Face, FONT_KAI, FONT_NOTE, ga, Halo, Flame, Hand, ia, lerp, Ln, personPath, Pot, Say, Stamp, steamPath, Strip, Svg, wa,
} from "./kit";
import { memGlyph } from "./glyphs";

type S = React.FC<{ t: number }>;

// ───────── 门那一场（开场 + 后面慢放回放共用） ─────────
export const DOOR = { x: 1440, y: 600, w: 300, h: 560 };
export const MOUTH = { x: 480 + 88 * 1.6, y: 900 - 136 * 1.6 };
/** say：说出口的时刻；slam：门摔上的时刻；slow：回放慢放倍数（1 = 正常） */
export const DoorScene: React.FC<{ t: number; say: number; slam: number; slow?: number; reach?: boolean; who?: number }> = ({ t, say, slam, slow = 1, reach = true, who = 0 }) => {
  const u = (x: number) => x * slow; // 动作时长按慢放拉长
  const fly = easeInOut(between(t, say, say + u(1.3)));
  const bx = lerp(MOUTH.x + 120, DOOR.x, fly), by = lerp(MOUTH.y - 60, DOOR.y - 60, fly) - Math.sin(fly * Math.PI) * 180;
  const bs = lerp(0.4, 1, easeOut(between(t, say, say + u(0.35)))) * (1 - 0.6 * between(t, say + u(1.0), say + u(1.3)));
  const bo = between(t, say, say + u(0.15)) * (1 - between(t, say + u(1.15), say + u(1.35)));
  const mouth = between(t, say - 0.15, say) * (1 - between(t, say + u(0.5), say + u(0.8)));
  const slamK = easeOut(between(t, slam, slam + u(0.2)));
  const open = 0.75 * (1 - slamK);
  const shake = t > slam + u(0.2) ? Math.max(0, 1 - (t - slam - u(0.2)) / u(0.6)) : 0;
  const hand1 = easeOut(between(t, say + u(0.7), say + u(1.3)));
  const hand1o = reach ? between(t, say + u(0.6), say + u(0.8)) * (1 - between(t, say + u(1.9), say + u(2.3))) : 0;
  return (
    <AbsoluteFill>
      <Door x={DOOR.x} y={DOOR.y} w={DOOR.w} h={DOOR.h} open={open} shake={shake} />
      <Dust x={DOOR.x - 200} y={DOOR.y + DOOR.h / 2 - 40} w={400} h={60} k={between(t, slam + u(0.2), slam + u(2.2))} n={60} color="230,200,140" />
      <Svg>
        {/* 说出口的那句话：一只气泡飞出去，飞进门里 */}
        {bo > 0 && (
          <g opacity={bo} transform={`translate(${bx} ${by}) scale(${bs}) rotate(${-8 + 16 * fly})`}>
            <path d={bubblePath(0, 0, 230, 110)} fill="rgba(20,15,10,0.95)" stroke={C.warn} strokeWidth={3} filter="url(#g10)" />
            <path d="M -70 -6 L -30 -14 L -10 8 L 20 -12 L 50 6" fill="none" stroke={C.goldHi} strokeWidth={4} strokeLinecap="round" />
            <path d="M 80 -28 L 80 4 M 80 18 L 80 20" stroke={C.goldHi} strokeWidth={6} strokeLinecap="round" />
          </g>
        )}
        <Bust x={480} y={900} s={1.6} mouth={mouth} flush={who} />
        {/* 想把它抓回来：手伸出去，抓空 */}
        <Hand x={lerp(560, 860, hand1)} y={lerp(780, 690, hand1)} ang={-14} s={1.1} open={1 - 0.8 * between(t, say + u(1.2), say + u(1.5))} o={hand1o} arm={240} />
      </Svg>
    </AbsoluteFill>
  );
};

export const S01: S = ({ t }) => {
  const crack = ease(t, T.ep - 0.2, T.ep + 0.8);
  const push = ease(t, T.title - 0.6, T.title + 2.2);
  const freeze = ease(t, T.notYou - 0.1, T.notYou + 0.4) * (1 - ease(t, T.ep - 0.3, T.ep + 0.2));
  const hand2 = easeOut(between(t, T.door + 1.3, T.door + 2.0)) * (1 - ease(t, T.who1, T.who1 + 0.5));
  const light = ease(t, T.title - 0.2, T.title + 1.6);
  return (
    <AbsoluteFill style={{ background: C.bg0 }}>
      <Cam s={lerp(1, 3.4, push)} ox={DOOR.x + DOOR.w / 2} oy={DOOR.y}>
        <Bg t={t} cx={60} />
        <DoorScene t={t} say={T.said + 0.15} slam={T.door + 0.25} who={freeze} />
        {/* 想把门拉回来 */}
        <Svg><Hand x={lerp(1060, 1240, hand2)} y={640} ang={-4} s={1.1} open={1 - 0.7 * hand2} o={hand2} arm={300} /></Svg>
        {/* 门缝里漏出一道光 */}
        <Door x={DOOR.x} y={DOOR.y} w={DOOR.w} h={DOOR.h} open={0} crack={crack} o={crack} />
      </Cam>
      {/* 定格：一圈金框，画面停住 */}
      <Svg o={freeze}>
        <Ln d="M 70 70 L 1850 70 L 1850 1010 L 70 1010 Z" p={ease(t, T.notYou - 0.1, T.notYou + 0.5)} w={2} color={ga(0.7)} />
      </Svg>
      <Aside text="（门：我也不想的）" x={1250} y={150} t={t} at={T.door + 0.9} out={T.who2 - 0.2} />
      <Big text="是谁说的？" t={t} at={T.who1 + 0.2} out={T.who2 - 0.1} y={120} size={78} />
      <Big text="是谁摔的？" t={t} at={T.who2 + 0.1} out={T.notYou - 0.1} y={120} size={78} />
      <Big text="好像不是你" t={t} at={T.notYou + 0.9} out={T.ep - 0.2} y={120} size={78} color={C.goldHi} />
      {/* 标题：推进门缝里的光 */}
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 60% 70% at 50% 50%, rgba(255,232,190,${0.25 * light}) 0%, rgba(40,30,20,${0.85 * light}) 70%)` }} />
      <Say text="第 10 期" y={360} size={36} o={ease(t, T.title - 0.1, T.title + 0.6)} font={FONT_KAI} color={C.gold} spacing={14} />
      <Big text={"情绪：是谁在替你做决定？"} t={t} at={T.title} y={430} size={92} patch={0.4} />
      <Svg o={ease(t, T.title + 0.6, T.title + 1.4)}><Ln d="M 760 590 L 1160 590" w={2} p={ease(t, T.title + 0.6, T.title + 1.6)} /></Svg>
    </AbsoluteFill>
  );
};

// ───────── S02 误解：一锅水烧开，顶开盖子 → 盖章“误解”→ “猜” ─────────
export const S02: S = ({ t }) => {
  const heat = ease(t, T.think - 0.4, T.think + 0.8);
  const boil = between(t, T.think + 0.5, T.pot + 1.6);
  const pop = easeOut(between(t, T.pot + 1.55, T.pot + 1.85)) * (1 - 0.7 * ease(t, T.pot + 2.0, T.pot + 2.6));
  const jit = boil * (1 - pop) * 4 * Math.sin(t * 40);
  const steam = ease(t, T.think + 0.6, T.pot + 1.6);
  const puff = between(t, T.pot + 1.6, T.pot + 3.2);
  const guess = ease(t, T.guess + 0.9, T.guess + 1.5);
  const potO = 1 - 0.65 * guess;
  return (
    <AbsoluteFill style={{ background: C.bg0 }}>
      <Bg t={t} cx={50} cy={60} />
      <Svg o={potO}>
        {[0, 1, 2, 3, 4].map((i) => (
          <path key={i} d={steamPath(880 + i * 40, 520 - 40 * pop, 120 + 140 * steam + 260 * puff, t * 2.5 + i * 1.3)} fill="none" stroke={ia(0.3 * steam * (1 - 0.6 * puff))} strokeWidth={2} strokeLinecap="round" />
        ))}
        <Pot x={960} y={600 + jit * 0.2} lid={pop} tilt={-22 * pop + jit} heat={heat} t={t} />
      </Svg>
      {/* 蒸汽写出一个“怒” */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 230 - 60 * puff, textAlign: "center", fontFamily: FONT_KAI, fontSize: 150, color: ia(0.75 * clamp(puff * 4) * (1 - ease(t, T.guess + 0.9, T.guess + 1.3))), filter: `blur(${2 + 6 * puff}px)`, letterSpacing: 10 }}>怒</div>
      <Stamp text="误解" x={1300} y={330} t={t} at={T.guess + 0.1} size={64} color={C.warn} rot={-10} o={1 - ease(t, T.guess + 1.0, T.guess + 1.4)} />
      <Big text="猜" t={t} at={T.guess + 1.0} y={300} size={220} color={C.goldHi} patch={0.6} />
    </AbsoluteFill>
  );
};

// ───────── 四层人形（代码画；迹 = 胶片里的线描小画） ─────────
export const FIG = { cx: 960, top: 165, h: 620 };
const k = FIG.h / 760;
const RANGES: [number, number][] = [[0, 170], [170, 360], [360, 520], [520, 760]].map(([a, b]) => [FIG.top + a * k, FIG.top + b * k]);
const OFF = [-75, -25, 25, 75];
const NAMES = ["观", "我", "迹", "身"];
const PLATE_W = 820;
export const layerY = (i: number, sep = 1) => (RANGES[i][0] + RANGES[i][1]) / 2 + OFF[i] * sep;

export const Person10: React.FC<{ t: number; draw?: number; sep?: number; show?: number[]; hi?: number[]; dim?: number; rise?: number; heat?: number }> = ({
  t, draw = 1, sep = 1, show = [1, 1, 1, 1], hi, dim = 0.65, rise = 0, heat = 0,
}) => {
  const d = personPath(FIG.cx, FIG.top + FIG.h, FIG.h);
  const lum = (i: number) => (hi ? lerp(1 - dim, 1, clamp(hi[i])) : 1);
  return (
    <AbsoluteFill>
      {[0, 1, 2, 3].map((i) => {
        const [a, b] = RANGES[i];
        const cy = layerY(i, sep), h = b - a + 24;
        const o = clamp(show[i]) * lum(i);
        if (o <= 0) return null;
        return (
          <div key={i} style={{ position: "absolute", left: FIG.cx - PLATE_W / 2, top: cy - h / 2, width: PLATE_W, height: h, opacity: o, overflow: "hidden", borderRadius: 12,
            background: i === 0 ? "rgba(255,240,210,0.03)" : "linear-gradient(180deg, rgba(36,29,21,0.6), rgba(16,12,9,0.6))",
            border: i === 0 ? "none" : `1px solid ${ga(0.3)}`, boxShadow: i === 0 ? undefined : "inset 0 1px 0 rgba(255,236,200,0.14), 0 10px 30px rgba(0,0,0,0.4)" }}>
            <svg width={PLATE_W} height={h} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
              {i === 3 && <Ecg x0={0} x1={PLATE_W} y={h * 0.55} amp={h * 0.32} period={300} t={t} speed={140 + 160 * heat} hot={heat} />}
              {i === 2 && <Strip x={0} y={h / 2} fw={110} n={9} offset={(26 * t) % 118.8} cell={(j, w, hh) => memGlyph(j + Math.floor((26 * t) / 118.8), w, hh)} />}
            </svg>
            {i === 1 && <Flame x={PLATE_W / 2} y={h * 0.86} s={0.62} t={t} o={1} glow={0.8} />}
            {i === 0 && <Halo x={PLATE_W / 2} y={h / 2} t={t} r={150} o={0.8} />}
          </div>
        );
      })}
      {/* 情绪从底下两层往上翻：一串红色光点 */}
      {rise > 0 && (
        <Svg>
          {[...Array(18)].map((_, j) => {
            const ph = ((t * 0.6 + j / 18) % 1);
            const y = lerp(layerY(3, sep) + 30, layerY(1, sep), ph);
            const x = FIG.cx + Math.sin(j * 2.3 + t * 2) * 260;
            return <circle key={j} cx={x} cy={y} r={3 + 2 * Math.sin(j)} fill={wa(rise * Math.sin(ph * Math.PI) * 0.9)} filter="url(#g10)" />;
          })}
        </Svg>
      )}
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <defs>{RANGES.map(([a, b], i) => <clipPath key={i} id={`slice10_${i}`}><rect x={0} y={a - (i === 0 ? 40 : 0)} width={1920} height={b - a + (i === 0 ? 40 : 0) + (i === 3 ? 40 : 0)} /></clipPath>)}</defs>
        {RANGES.map((_, i) => (
          <g key={i} clipPath={`url(#slice10_${i})`} transform={`translate(0 ${OFF[i] * sep})`} opacity={lum(i)}>
            <g clipPath={`url(#slice10_${i})`}>
              <path d={d} fill={ga(0.06 * clamp(draw * 2 - 1))} />
              <Ln d={d} p={draw} w={3} color={C.goldHi} />
            </g>
          </g>
        ))}
      </svg>
      {NAMES.map((n, i) => {
        const o = clamp(show[i]) * lum(i);
        return o <= 0 ? null : (
          <div key={n} style={{ position: "absolute", left: FIG.cx - PLATE_W / 2 - 120, top: layerY(i, sep) - 44, width: 88, textAlign: "center", fontFamily: FONT_KAI, fontSize: 64, color: ia(0.96), opacity: o, textShadow: `0 0 18px ${ga(0.5)}` }}>{n}</div>
        );
      })}
    </AbsoluteFill>
  );
};

// ───────── S03 四层（回扣上一期）→ 情绪从下往上翻 ─────────
export const BODY_PT = { x: 960, y: layerY(3) };
export const S03: S = ({ t }) => {
  const t0 = T.four - 0.3;
  const draw = ease(t, t0, t0 + 1.3);
  const sep = ease(t, T.names - 0.3, T.names + 0.6);
  const L = (i: number) => ease(t, T.names + (3 - i) * 0.5, T.names + 0.5 + (3 - i) * 0.5);
  const low = ease(t, T.lower + 0.3, T.lower + 1.0);
  const zoom = ease(t, T.body - 0.6, T.body + 0.5);
  return (
    <AbsoluteFill style={{ background: C.bg0 }}>
      <Bg t={t} />
      <Cam s={lerp(1, 2.6, zoom)} ox={BODY_PT.x} oy={BODY_PT.y}>
        <Person10 t={t} draw={draw} sep={sep} show={[L(0), L(1), L(2), L(3)]} hi={[0, 0, 1, 1].map((v) => lerp(1, v, low))} dim={0.7} rise={low} heat={low * 0.5} />
      </Cam>
    </AbsoluteFill>
  );
};

// ───────── S04 身：心跳加快、胃一紧、脸发烫 → 警报 → 光看心跳，分不出 ─────────
export const S04: S = ({ t }) => {
  const fast = ease(t, T.beat - 0.2, T.beat + 1.0);
  const knot = ease(t, T.beat + 0.7, T.beat + 1.2);
  const flush = ease(t, T.beat + 1.3, T.beat + 1.9);
  const ring = ease(t, T.alarm, T.alarm + 0.2) * (1 - ease(t, T.cant + 0.4, T.cant + 1.0));
  const calm = ease(t, T.cant, T.cant + 0.8);
  const spin = 3.2 * knot;
  return (
    <AbsoluteFill style={{ background: C.bg0 }}>
      <Bg t={t} />
      <Svg>
        <Ecg x0={0} x1={1920} y={470} amp={110} period={lerp(420, 220, fast)} t={t} speed={lerp(120, 360, fast)} hot={fast * (1 - calm)} p={ease(t, T.body - 0.4, T.body + 0.6)} />
        {/* 胃：一圈线拧紧 */}
        <g transform={`translate(1460 820)`} opacity={ease(t, T.beat + 0.5, T.beat + 0.9)}>
          <path d={Array.from({ length: 60 }, (_, i) => { const a = i / 59 * Math.PI * 2 * spin, r = 70 - i * (0.6 + 0.4 * knot); return `${i ? "L" : "M"} ${(r * Math.cos(a)).toFixed(1)} ${(r * 0.7 * Math.sin(a)).toFixed(1)}`; }).join(" ")}
            fill="none" stroke={knot > 0.5 ? C.warn : C.gold} strokeWidth={2.6} filter="url(#g10)" />
          <text x={0} y={120} textAnchor="middle" fontFamily={FONT_NOTE} fontSize={26} fill={ia(0.7)} letterSpacing={4}>胃</text>
        </g>
        <Bust x={460} y={1000} s={1.25} flush={flush * (1 - calm * 0.6)} o={ease(t, T.beat + 1.0, T.beat + 1.4)} />
        <Bell x={360} y={200} s={0.9} ring={ring} t={t} o={ease(t, T.notYet, T.alarm)} />
      </Svg>
      <Aside text="（心脏：我只负责跳，别的不归我管）" x={1080} y={180} t={t} at={T.beat + 0.4} out={T.cant - 0.1} />
      <Big text="是哪一种？" t={t} at={T.cant + 1.0} y={600} size={80} color={C.ivory} />
    </AbsoluteFill>
  );
};

// ───────── S05 同一阵心跳 → 四格胶片：愤怒 / 害怕 / 心动 / 咖啡 ─────────
const FR = { fw: 330, y: 640, x: (1920 - (4 * (330 + 330 * 0.08) + 330 * 0.08)) / 2 };
const frameCx = (i: number) => FR.x + FR.fw * 0.08 + i * FR.fw * 1.08 + FR.fw / 2;
export const S05: S = ({ t }) => {
  const at = [T.same + 1.0, T.fear, T.love, T.coffee + 0.95];
  const lit = at.map((a) => ease(t, a - 0.1, a + 0.3));
  const labels = ["愤怒", "害怕", "心动", "咖啡"];
  const stripO = ease(t, T.same - 0.3, T.same + 0.5);
  const leave = ease(t, T.which + 0.6, T.trace + 0.6);
  return (
    <AbsoluteFill style={{ background: C.bg0 }}>
      <Bg t={t} />
      <Svg>
        <Ecg x0={0} x1={1920} y={250} amp={80} period={260} t={t} speed={300} hot={0.25} />
        {/* 心跳往下分出四根线，各连一格 */}
        {[0, 1, 2, 3].map((i) => (
          <Ln key={i} d={`M ${frameCx(i)} 290 L ${frameCx(i)} ${FR.y - FR.fw * 0.375 - FR.fw * 0.17}`} p={lit[i]} w={3} glow={false} color={lit[i] > 0 ? (i === 3 ? C.goldHi : C.warn) : C.gold} />
        ))}
        <Strip x={FR.x} y={FR.y} fw={FR.fw} n={4} o={stripO * (1 - 0.6 * leave)} cellLight={(i) => lit[i] * (1 - 0.6 * leave)}
          cell={(i, w, h) => {
            const o = lit[i];
            if (o <= 0) return null;
            return i === 3 ? <Cup x={w / 2} y={h * 0.55} s={1.3} t={t} o={o} /> : <Face x={w / 2} y={h * 0.55} s={1.15} mood={(["angry", "scared", "love"] as const)[i]} t={t} o={o} />;
          }} />
      </Svg>
      {labels.map((l, i) => (
        <div key={l} style={{ position: "absolute", left: frameCx(i) - 120, width: 240, top: FR.y + FR.fw * 0.56, textAlign: "center", fontFamily: FONT_KAI, fontSize: 44, letterSpacing: 8, color: i === 3 ? C.goldHi : C.ivory, opacity: lit[i] * (1 - leave) }}>{l}</div>
      ))}
    </AbsoluteFill>
  );
};
