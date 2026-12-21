// EP10 S06–S10：迹（翻旧账、配字幕）→ 饿 → 小我抢话筒 → 慢放回放那扇门 → 委员会（空着的“我”）
import React from "react";
import { AbsoluteFill } from "remotion";
import { T } from "./timing";
import {
  Aside, Bell, Bg, between, Big, C, Cam, Caption, Chair, clamp, Door, ease, easeInOut, easeOut, Ecg, Flame, FONT_KAI, FONT_NOTE, ga, Hand, ia, lerp, Ln, Mic, Reel, Seal, Stamp, Strip, Svg, wa,
} from "./kit";
import { despiseGlyph, memGlyph } from "./glyphs";
import { DOOR, DoorScene } from "./scenesA";

type S = React.FC<{ t: number }>;

// ───────── S06 迹：胶片倒带，停在一格旧账 → 给心跳配字幕 ─────────
const FW6 = 380, STEP6 = FW6 * 1.08;
const OLD = 3; // 停下时正中的那一格
export const S06: S = ({ t }) => {
  // 倒带：胶片从右往左飞快倒回，越来越慢，停在 OLD 格
  const r = easeOut(between(t, T.rewind - 0.2, T.tone - 0.2));
  const endOff = OLD * STEP6 + FW6 * 0.08 + FW6 / 2 - 960;
  const off = lerp(endOff + 26 * STEP6, endOff, r);
  const spin = -off * 0.35;
  const focus = ease(t, T.tone - 0.3, T.tone + 0.4);
  const down = ease(t, T.so - 0.2, T.so + 0.8); // 镜头往下：心跳线出现，旧账的字幕被“抄”下来
  const capY = lerp(800, 910, down);
  return (
    <AbsoluteFill style={{ background: C.bg0 }}>
      <Bg t={t} />
      <Cam s={1} y={lerp(0, -170, down)}>
        <Svg>
          <Strip x={0} y={430} fw={FW6} n={32} offset={off} o={ease(t, T.trace - 0.3, T.trace + 0.4)}
            cellLight={(i) => (i === OLD ? focus : 0)}
            cell={(i, w, h) => (i === OLD ? despiseGlyph(w, h) : memGlyph(i * 3 + 1, w, h))} />
          <Reel x={140} y={430} r={170} spin={spin} o={ease(t, T.trace - 0.4, T.trace + 0.3)} />
        </Svg>
        <Caption text="看不起你" x={960} y={capY - 170 + 170 * (1 - down)} t={t} at={T.despise} size={50} color={C.warn} o={1 - ease(t, T.caption - 0.2, T.caption + 0.3)} />
        <Svg o={down}>
          <Ecg x0={0} x1={1920} y={890} amp={70} period={260} t={t} speed={300} hot={0.2} />
          {/* 从旧账那一格往下拉一根线，连到心跳 */}
          <Ln d="M 960 640 L 960 840" p={ease(t, T.so, T.so + 0.9)} w={2} color={ga(0.8)} dash="6 10" glow={false} />
        </Svg>
      </Cam>
      <Caption text="愤怒" x={960} y={830} t={t} at={T.caption + 0.95} size={72} color={C.warn} />
      <Aside text="（过去：这条我熟，上次也是这样）" x={1180} y={130} t={t} at={T.tone + 0.6} out={T.so} />
    </AbsoluteFill>
  );
};
// ───────── S07 饿：字幕“愤怒”被揭开，底下是“饿” ─────────
export const S07: S = ({ t }) => {
  const peel = ease(t, T.hungry + 0.2, T.hungry + 0.9);
  const growl = ease(t, T.hungry + 0.6, T.hungry + 0.8) * (1 - ease(t, T.hungry + 2.2, T.hungry + 3));
  const target = ease(t, T.angryAt, T.angryAt + 0.6);
  return (
    <AbsoluteFill style={{ background: C.bg0 }}>
      <Bg t={t} />
      <Svg>
        <Ecg x0={0} x1={1920} y={440} amp={70} period={260} t={t} speed={300} hot={0.2} />
        {/* 你以为在生一个人的气：前面站着一个小人（被生气的那位） */}
        <g opacity={target * (1 - peel * 0.7)} transform="translate(1500 860)">
          <circle cx={0} cy={-200} r={30} fill="none" stroke={C.gold} strokeWidth={2.6} filter="url(#g10)" />
          <path d="M 0 -168 L 0 -70 M 0 -70 L -34 0 M 0 -70 L 34 0 M 0 -140 L -40 -100 M 0 -140 L 40 -100" fill="none" stroke={C.gold} strokeWidth={2.6} strokeLinecap="round" filter="url(#g10)" />
          <path d="M -12 -212 L -4 -206 M 12 -212 L 4 -206" stroke={C.gold} strokeWidth={2} />
        </g>
        {/* 胃在叫 */}
        {growl > 0 && [0, 1, 2].map((i) => {
          const rr = 40 + ((t * 90 + i * 30) % 90);
          return <circle key={i} cx={660} cy={800} r={rr} fill="none" stroke={ga(growl * 0.6 * (1 - (rr - 40) / 90))} strokeWidth={2} />;
        })}
        <g opacity={ease(t, T.hungry + 0.4, T.hungry + 0.8)}>
          <ellipse cx={660} cy={800} rx={42} ry={30} fill="none" stroke={C.gold} strokeWidth={2.6} filter="url(#g10)" />
          <text x={660} y={812} textAnchor="middle" fontFamily={FONT_KAI} fontSize={30} fill={C.goldHi}>咕</text>
        </g>
      </Svg>
      {/* 字幕底下压着的那一行 */}
      <div style={{ position: "absolute", left: 960, top: 640, transform: "translate(-50%,-50%)", fontFamily: FONT_KAI, fontSize: 110, letterSpacing: "0.12em", color: C.goldHi, padding: "6px 50px", background: "rgba(5,4,4,0.7)", border: `1px solid ${ga(0.5)}`, borderRadius: 6, opacity: peel }}>饿</div>
      {/* “愤怒”这一张字幕被揭起来 */}
      <div style={{ position: "absolute", left: 960, top: 640, transform: `translate(-50%,-50%) perspective(900px) translateY(${-60 * peel}px) rotateX(${-75 * peel}deg)`, transformOrigin: "50% 0%",
        fontFamily: FONT_KAI, fontSize: 110, letterSpacing: "0.12em", color: C.warn, padding: "6px 40px", background: "rgba(14,10,8,0.95)", border: `1px solid ${ga(0.5)}`, borderRadius: 6, opacity: 1 - ease(t, T.hungry + 0.8, T.hungry + 1.2) }}>愤怒</div>
      <Aside text="（胃：本次投票我也有一票）" x={250} y={920} t={t} at={T.hungry + 1.1} out={T.last2 + 0.2} />
    </AbsoluteFill>
  );
};

// ───────── S08 小我抢话筒：“有一阵生气” → “我很生气” ─────────
export const S08: S = ({ t }) => {
  const wind = ease(t, T.grab - 0.2, T.grab + 0.4);
  const g = easeOut(between(t, T.grab + 0.1, T.grab + 0.6));
  const pull = easeInOut(between(t, T.grab + 0.6, T.grab + 1.1));
  const hot = ease(t, T.iam - 0.1, T.iam + 0.3);
  const strike = ease(t, T.notA + 0.5, T.notA + 1.0);
  const pulse = 1 + 0.06 * ease(t, T.isMe, T.isMe + 0.2) * (1 - ease(t, T.isMe + 0.4, T.isMe + 0.8));
  return (
    <AbsoluteFill style={{ background: C.bg0 }}>
      <Bg t={t} />
      {/* 我：一团小火，被一阵风吹歪 */}
      <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, transform: `skewX(${-14 * wind}deg)`, transformOrigin: "520px 760px", opacity: 1 - 0.45 * wind }}>
        <Flame x={520} y={760} s={1.1} t={t} glow={0.9 - 0.5 * wind} />
      </div>
      <div style={{ position: "absolute", left: 470, top: 800, width: 100, textAlign: "center", fontFamily: FONT_KAI, fontSize: 44, color: ia(0.8 - 0.4 * wind) }}>我</div>
      <Svg>
        <Mic x={lerp(1080, 1180, pull)} y={lerp(760, 700, pull)} s={1.25} rot={lerp(0, 12, pull)} hot={hot} o={ease(t, T.last2 - 0.3, T.last2 + 0.3)} />
        <Hand x={lerp(1700, 1240, g) + 100 * pull} y={lerp(640, 600, g) - 60 * pull} ang={180} s={1.2} open={1 - 0.9 * between(t, T.grab + 0.45, T.grab + 0.65)} o={ease(t, T.grab - 0.1, T.grab + 0.2)} arm={420} color={C.warn} />
      </Svg>
      <div style={{ position: "absolute", left: 1500, top: 900, fontFamily: FONT_NOTE, fontSize: 28, color: wa(0.9), letterSpacing: 4, opacity: ease(t, T.grab + 0.4, T.grab + 0.8) }}>小我</div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 150, textAlign: "center", transform: `scale(${pulse})` }}>
        <Big text="我很生气" t={t} at={T.iam} y={0} size={140} color={C.warn} patch={0.5} />
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 370, textAlign: "center", opacity: ease(t, T.notA, T.notA + 0.4) * (1 - ease(t, T.words - 0.5, T.words)) }}>
        <span style={{ position: "relative", fontFamily: FONT_KAI, fontSize: 60, letterSpacing: "0.1em", color: ia(0.7) }}>
          有一阵生气
          <span style={{ position: "absolute", left: -10, top: "52%", height: 4, width: `${(100 + 6) * strike}%`, background: C.warn, boxShadow: `0 0 10px ${wa(0.8)}` }} />
        </span>
      </div>
      <Aside text="（小我：话筒给我）" x={1380} y={980} t={t} at={T.grab + 0.8} out={T.words - 0.3} />
    </AbsoluteFill>
  );
};

// ───────── S09 回到开场那扇门：慢放，看清是谁按的手 ─────────
export const S09: S = ({ t }) => {
  const who = ease(t, T.words + 0.2, T.words + 0.8);
  return (
    <AbsoluteFill style={{ background: C.bg0 }}>
      <Bg t={t} cx={60} />
      <DoorScene t={t} say={T.words + 0.3} slam={T.slam + 0.45} slow={1.4} reach={false} who={who} />
      {/* 慢放标记 */}
      <div style={{ position: "absolute", left: 90, top: 70, fontFamily: FONT_NOTE, fontSize: 26, letterSpacing: 6, color: ia(0.7), opacity: ease(t, T.words - 0.2, T.words + 0.3) }}>▶▶ 慢放</div>
      <div style={{ position: "absolute", left: 660, top: 560, fontFamily: FONT_NOTE, fontSize: 30, letterSpacing: 4, color: wa(0.95), opacity: who * (1 - ease(t, T.whoDec - 0.6, T.whoDec)), textShadow: "0 0 16px rgba(0,0,0,0.9)" }}>← 小我</div>
    </AbsoluteFill>
  );
};

// ───────── S10 委员会：身拉警报，迹写字幕，小我盖章；“我”的椅子空着 ─────────
export const S10: S = ({ t }) => {
  const tableP = ease(t, T.whoDec - 0.3, T.whoDec + 0.9);
  const b = ease(t, T.bodyA - 0.1, T.bodyA + 0.3), c = ease(t, T.traceC - 0.1, T.traceC + 0.3), s = ease(t, T.smallS - 0.1, T.smallS + 0.2);
  const lift = 1 - easeOut(between(t, T.smallS + 0.05, T.smallS + 0.25));
  const spot = ease(t, T.real - 0.1, T.real + 0.9);
  const up = ease(t, T.real, T.never + 1.0);
  const lab = (x: number, text: string, o: number) => (
    <div style={{ position: "absolute", left: x - 100, width: 200, top: 752, textAlign: "center", fontFamily: FONT_KAI, fontSize: 40, letterSpacing: 8, color: ia(0.9), opacity: o }}>{text}</div>
  );
  return (
    <AbsoluteFill style={{ background: C.bg0 }}>
      <Bg t={t} />
      <Cam s={lerp(1, 1.12, up)} oy={lerp(540, 300, up)}>
        {/* 空椅子上的光 */}
        <AbsoluteFill style={{ background: `conic-gradient(from 180deg at 960px -60px, rgba(0,0,0,0) 0deg, rgba(0,0,0,0) 168deg, rgba(255,232,190,${0.16 * spot}) 176deg, rgba(255,232,190,${0.16 * spot}) 184deg, rgba(0,0,0,0) 192deg)` }} />
        <Svg>
          <ellipse cx={960} cy={420} rx={170} ry={28} fill={`rgba(255,232,190,${0.12 * spot})`} filter="url(#g10s)" />
          <Chair x={960} y={360} s={0.9} lit={spot} o={ease(t, T.whoDec, T.whoDec + 0.8)} />
          {/* 长桌 */}
          <Ln d="M 300 720 L 1620 720 M 340 720 L 340 900 M 1580 720 L 1580 900 M 300 732 L 1620 732" p={tableP} w={2.6} />
          <Bell x={560} y={650} s={0.8} ring={b * (1 - ease(t, T.traceC, T.traceC + 0.4))} t={t} o={ease(t, T.whoDec + 0.3, T.whoDec + 0.8)} />
          <Reel x={960} y={630} r={80} spin={-200 * c * t} o={ease(t, T.whoDec + 0.4, T.whoDec + 0.9)} />
          <Seal x={1360} y={705} s={0.85} lift={s > 0 ? lift : 1} o={ease(t, T.whoDec + 0.5, T.whoDec + 1.0)} color={s > 0 ? C.warn : C.gold} />
        </Svg>
        {lab(560, "身", ease(t, T.bodyA - 0.1, T.bodyA + 0.3))}
        {lab(960, "迹", c)}
        {lab(1360, "小我", s)}
        <Caption text="愤怒" x={960} y={505} t={t} at={T.traceC + 0.1} size={40} color={C.warn} o={1 - ease(t, T.real, T.real + 0.4)} per={0.08} />
        <Stamp text="通过" x={1480} y={640} t={t} at={T.smallS + 0.2} size={40} color={C.warn} rot={-8} o={1 - ease(t, T.real, T.real + 0.4)} />
        <div style={{ position: "absolute", left: 910, width: 100, top: 220, textAlign: "center", fontFamily: FONT_KAI, fontSize: 64, color: `rgba(243,225,182,${0.25 + 0.6 * spot})`, textShadow: `0 0 20px ${ga(0.6 * spot)}` }}>我</div>
      </Cam>
      <Aside text="（本次会议，主席缺席）" x={1300} y={150} t={t} at={T.never + 0.2} out={T.better} />
    </AbsoluteFill>
  );
};

