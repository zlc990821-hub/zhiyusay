// EP08 S01–S06：四维生物在看你 → 标题 → 你当一次四维生物（纸上的小人）→《平面国》这本书
import React from "react";
import { AbsoluteFill } from "remotion";
import { T } from "./timing";
import {
  Aside8, Apple, between, clamp, ease, easeInOut, easeOut, FONT_EN, FONT_KAI, GOLD, House, lerp, Lift, Orb, Pencil, Plate8, Say, Sheet, Src, Stick, heartPath,
} from "./kit";

type S = React.FC<{ t: number }>;

// ───────── S01 地平线上一双巨大的眼睛 ─────────
export const S01: S = ({ t }) => (
  <AbsoluteFill style={{ background: "#020308" }}>
    <Plate8 src="plate_L191.jpg" t={t} t0={0} t1={T.paperLike + 0.4} zoom={[1.0, 1.16]} ox={960} oy={235} />
    <AbsoluteFill style={{ background: "radial-gradient(ellipse 70% 60% at 50% 30%, rgba(0,0,0,0) 30%, rgba(4,6,12,0.55) 100%)" }} />
  </AbsoluteFill>
);

// ───────── S02 巨大的孩子低头看路上的小人 ─────────
export const S02: S = ({ t }) => (
  <AbsoluteFill style={{ background: "#020308" }}>
    <Plate8 src="plate_L122.jpg" t={t} t0={T.paperLike - 0.3} t1={T.door + 0.6} zoom={[1.12, 1.0]} ox={960} oy={300} />
  </AbsoluteFill>
);

// ───────── S03 夜里的“蓝图”：你家的俯视图，钥匙被从锁着的抽屉里拿走 ─────────
const KEY = { x: 1330, y: 662 };
const KeyIcon: React.FC<{ x: number; y: number; s?: number; color?: string }> = ({ x, y, s = 1, color = GOLD }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <circle cx={-26} cy={0} r={14} fill="none" stroke={color} strokeWidth={5} />
    <path d="M -12 0 L 34 0 M 22 0 L 22 12 M 30 0 L 30 9" stroke={color} strokeWidth={5} strokeLinecap="round" fill="none" />
  </g>
);
export const S03: S = ({ t }) => {
  const t0 = T.door - 0.3;
  const draw = easeOut(between(t, t0, t0 + 1.6));
  const tilt = lerp(22, 0, ease(t, t0, t0 + 2.2));
  const rise = ease(t, T.geo, T.ep + 0.4);
  const door = ease(t, T.door + 0.1, T.door + 0.9);
  const beat = t > T.heart ? 0.5 + 0.5 * Math.abs(Math.sin((t - T.heart) * Math.PI * 1.25)) : 0;
  const heartOn = between(t, T.heart, T.heart + 0.4);
  const up = easeInOut(between(t, T.take + 0.1, T.take + 2.0));
  const away = easeInOut(between(t, T.take + 1.6, T.ep + 0.2));
  const kz = 380 * up;
  const glow = 0.55 + 0.45 * between(t, T.geo, T.geo + 0.8);
  const G = `rgba(242,207,138,${glow})`;
  return (
    <Sheet paper="" tilt={tilt} s={lerp(1.04, 0.92, rise)} bg="#05070d"
      above={
        <Lift z={kz}>
          <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
            <g transform={`translate(0 ${-900 * away})`} opacity={1 - between(t, T.ep - 0.4, T.ep + 0.2)}>
              <KeyIcon x={KEY.x} y={KEY.y} s={1.1} color="#ffe2a6" />
            </g>
          </svg>
        </Lift>
      }>
      <g style={{ filter: "drop-shadow(0 0 5px rgba(255,200,110,0.55))" }}>
        {/* 外墙 + 隔墙 */}
        <Pencil d="M 360 180 L 1560 180 L 1560 900 L 360 900 Z" p={draw} color={G} w={5} len={5000} />
        <Pencil d="M 1000 180 L 1000 520 M 1000 660 L 1000 900" p={draw} color={G} w={4} len={2000} />
        {/* 门（隔墙上）：从开着转到关上 */}
        {draw > 0.95 && (() => {
          const ang = (1 - door) * 70 * (Math.PI / 180);
          return <line x1={1000} y1={520} x2={1000 + 140 * Math.sin(ang)} y2={520 + 140 * Math.cos(ang)} stroke={G} strokeWidth={5} strokeLinecap="round" />;
        })()}
        {/* 床 */}
        <Pencil d="M 450 260 L 720 260 L 720 600 L 450 600 Z M 450 330 L 720 330" p={draw} color={G} w={3} len={2000} />
        {/* 桌子 + 抽屉 + 锁 */}
        <Pencil d="M 1230 600 L 1460 600 L 1460 730 L 1230 730 Z M 1230 630 L 1460 630" p={draw} color={G} w={3} len={2000} />
        <rect x={1336} y={692} width={18} height={16} rx={3} fill="none" stroke={G} strokeWidth={2.5} opacity={draw} />
        <path d="M 1339 692 v -6 a 6 6 0 0 1 12 0 v 6" fill="none" stroke={G} strokeWidth={2.5} opacity={draw} />
      </g>
      {/* 你 */}
      <Stick cx={820} cy={790} h={200} p={easeOut(between(t, t0 + 0.5, t0 + 1.8))} face={0} color="#ffe2a6" w={4} />
      {heartOn > 0 && (
        <g opacity={heartOn}>
          <circle cx={812} cy={650} r={26 + 10 * beat} fill={`rgba(230,60,50,${0.18 + 0.2 * beat})`} />
          <path d={heartPath(812, 648, 7 + 2.5 * beat)} fill="#ff5a4a" />
        </g>
      )}
      {/* 钥匙在抽屉里的“影子”：钥匙抬走后只剩一圈淡痕 */}
      <ellipse cx={KEY.x} cy={KEY.y + 4} rx={40 + 60 * up} ry={12 + 18 * up} fill={`rgba(0,0,0,${0.35 * (1 - up) * draw})`} style={{ filter: `blur(${4 + 16 * up}px)` }} />
      <g opacity={(1 - up) * draw}><KeyIcon x={KEY.x} y={KEY.y} s={1.1} color="rgba(255,226,166,0.9)" /></g>
      <foreignObject x={1150} y={760} width={500} height={60}>
        <div style={{ fontFamily: '"Noto Sans SC", sans-serif', fontSize: 30, letterSpacing: 2, color: "rgba(255,255,255,0.82)", opacity: between(t, T.take + 1.2, T.take + 1.7) * (1 - between(t, T.ep - 0.6, T.ep)) }}>（抽屉：我锁了啊）</div>
      </foreignObject>
    </Sheet>
  );
};

// ───────── S04 标题 → 纸上的小人（你当一次四维生物） ─────────
const FIG = { x: 820, y: 690 };
const HOUSE = { x: 640, y: 370, w: 560, h: 380 };
const APPLE = { x: 1070, y: 520 };
export const S04: S = ({ t }) => {
  const titleO = between(t, T.ep - 0.1, T.ep + 0.9) * (1 - between(t, T.noRush - 0.2, T.noRush + 0.5));
  const land = ease(t, T.noRush - 0.2, T.draw + 0.9);
  // 小人的视角：倾到几乎贴着纸面，再回到俯视
  const flat = ease(t, T.sealed + 0.1, T.sealed + 1.6) * (1 - ease(t, T.above + 0.1, T.above + 1.5));
  const pull = ease(t, T.same, T.same2 + 1.6);
  const tilt = lerp(lerp(66, 0, land), 84, flat) + 34 * pull;
  const s = lerp(lerp(0.4, 1, land), 1.5, flat) * lerp(1, 0.56, pull);
  const y = lerp(lerp(170, 0, land), -40, flat) + 60 * pull;
  const rz = lerp(-9, 0, land) + (1 - land) * 3 * Math.sin(t * 0.4);
  const fig = easeOut(between(t, T.draw + 0.3, T.draw + 1.7));
  const wall = between(t, T.wall + 0.2, T.wall + 1.7);
  const door = ease(t, T.shut + 0.15, T.shut + 0.9);
  const apple = between(t, T.wall + 1.2, T.wall + 2.0);
  const up = easeInOut(between(t, T.lift + 0.4, T.lift + 2.2));
  const away = easeInOut(between(t, T.intact + 0.3, T.ghost + 0.4));
  const az = 420 * up + 300 * away;
  const ghost = between(t, T.ghost + 0.3, T.ghost + 0.7);
  const shake = ghost > 0 && t < T.ghost + 1.4 ? Math.sin(t * 60) * 3 : 0;
  const watcher = between(t, T.same2, T.same2 + 1.2);
  return (
    <AbsoluteFill style={{ background: "#0b0b0d" }}>
      <Sheet tilt={tilt} s={s} y={y} rz={rz} light={1 - 0.35 * pull}
        above={
          <Lift z={az}>
            <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
              <g transform={`translate(${520 * away} ${-260 * away})`} opacity={up > 0 ? 1 - between(t, T.ghost, T.ghost + 0.6) : 0}>
                <Apple x={APPLE.x} y={APPLE.y} r={34} />
              </g>
            </svg>
          </Lift>
        }>
        <Stick cx={FIG.x + shake} cy={FIG.y} h={210} p={fig} armUp={ghost} />
        {ghost > 0 && <g opacity={ghost}>
          <Pencil d={`M ${FIG.x - 52} ${FIG.y - 250} l -10 -30 M ${FIG.x} ${FIG.y - 262} l 0 -32 M ${FIG.x + 52} ${FIG.y - 250} l 10 -30`} p={ghost} w={4} />
        </g>}
        <House x={HOUSE.x} y={HOUSE.y} w={HOUSE.w} h={HOUSE.h} p={wall} door={door} />
        {/* 苹果还在纸上时 */}
        {up <= 0 && <Apple x={APPLE.x} y={APPLE.y} r={34} p={apple} />}
        {/* 抬起后在纸上的影子 */}
        {up > 0 && <ellipse cx={APPLE.x + 30 * up} cy={APPLE.y + 20 + 30 * up} rx={36 + 30 * up} ry={30 + 22 * up} fill={`rgba(20,16,10,${0.38 * (1 - up) * (1 - away)})`} style={{ filter: `blur(${3 + 18 * up}px)` }} />}
        <foreignObject x={FIG.x - 300} y={HOUSE.y + HOUSE.h + 34} width={600} height={60}>
          <div style={{ textAlign: "center", fontFamily: '"Noto Sans SC", sans-serif', fontSize: 30, letterSpacing: 2, color: "rgba(52,46,38,0.78)", opacity: between(t, T.ghost + 0.8, T.ghost + 1.3) * (1 - between(t, T.same, T.same + 0.5)) }}>（小人：报警电话是多少）</div>
        </foreignObject>
      </Sheet>
      {/* 拉远后：纸的上方，一团看不见的暖光（“谁在看”） */}
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 50% 40% at 50% 8%, rgba(255,214,150,${0.22 * watcher}) 0%, rgba(0,0,0,0) 70%)` }} />
      <Say text="第8期" y={250} size={34} spacing={16} font={FONT_KAI} color="rgba(242,207,138,0.95)" o={titleO} />
      <Say text="四维空间，到底是什么样？" y={312} size={92} spacing={10} o={titleO} />
      <div style={{ position: "absolute", left: 960 - 160 * titleO, width: 320 * titleO, top: 450, height: 1.5, background: "rgba(242,207,138,0.85)", opacity: titleO }} />
    </AbsoluteFill>
  );
};

// ───────── S06《平面国》1884 ─────────
export const S06: S = ({ t }) => {
  const t0 = T.y1884 - 0.3;
  const k = ease(t, t0, T.hero + 0.6);
  const glint = between(t, T.flat - 0.2, T.flat + 1.2);
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse 70% 70% at 45% 45%, #2a2116 0%, #120d08 60%, #060403 100%)" }}>
      <div style={{ position: "absolute", left: 960, top: 540, transform: `translate(-50%,-50%) perspective(1600px) rotateX(${lerp(24, 14, k)}deg) rotateZ(${lerp(-7, -4, k)}deg) scale(${lerp(0.92, 1.02, k)})` }}>
        <div style={{ width: 560, height: 800, borderRadius: "6px 14px 14px 6px", position: "relative", overflow: "hidden",
          background: "linear-gradient(100deg, #1f3a2c 0%, #2c4b39 40%, #23402f 100%)",
          boxShadow: "0 40px 80px rgba(0,0,0,0.7), inset 12px 0 18px rgba(0,0,0,0.45), inset -2px 0 4px rgba(255,255,255,0.08)" }}>
          {/* 布纹 */}
          <div style={{ position: "absolute", inset: 0, opacity: 0.25, background: "repeating-linear-gradient(0deg, rgba(255,255,255,0.05) 0 1px, rgba(0,0,0,0.05) 1px 3px), repeating-linear-gradient(90deg, rgba(255,255,255,0.04) 0 1px, rgba(0,0,0,0.04) 1px 3px)" }} />
          <div style={{ position: "absolute", inset: 26, border: "2px solid rgba(214,180,110,0.65)", borderRadius: 4 }} />
          <div style={{ position: "absolute", left: 0, right: 0, top: 190, textAlign: "center", fontFamily: FONT_EN, fontSize: 76, letterSpacing: 10, color: "#d9b878", textShadow: "0 1px 0 rgba(0,0,0,0.5)" }}>FLATLAND</div>
          <div style={{ position: "absolute", left: 60, right: 60, top: 300, textAlign: "center", fontFamily: FONT_EN, fontStyle: "italic", fontSize: 30, lineHeight: 1.3, color: "#cfae70" }}>A Romance of<br />Many Dimensions</div>
          {/* 封面中央：一个正方形 */}
          <div style={{ position: "absolute", left: 230, top: 430, width: 100, height: 100, border: "3px solid #d9b878", transform: "rotate(45deg)" }} />
          <div style={{ position: "absolute", left: 0, right: 0, top: 640, textAlign: "center", fontFamily: FONT_EN, fontSize: 28, letterSpacing: 4, color: "#cfae70" }}>BY A SQUARE</div>
          <div style={{ position: "absolute", left: 0, right: 0, top: 690, textAlign: "center", fontFamily: FONT_EN, fontSize: 26, letterSpacing: 6, color: "#b89a60" }}>1884</div>
          {/* 一道光扫过烫金 */}
          <div style={{ position: "absolute", inset: 0, background: `linear-gradient(105deg, rgba(255,240,200,0) ${lerp(-30, 110, glint) - 12}%, rgba(255,240,200,0.22) ${lerp(-30, 110, glint)}%, rgba(255,240,200,0) ${lerp(-30, 110, glint) + 12}%)` }} />
        </div>
      </div>
      <Src text="Edwin A. Abbott,《Flatland》，1884（作者署名“一个正方形”）" o={between(t, t0 + 0.6, t0 + 1.4)} />
      <Orb x={1540} y={170} r={6} on={0.0} />
    </AbsoluteFill>
  );
};
