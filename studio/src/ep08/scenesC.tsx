// EP08 S10–S16：庄子 → 四维球穿过房间 → 镜像（纸上小人翻面 / 你被翻面）→ 镜像分子 → 降维打击 → 大胆的猜想
import React from "react";
import { AbsoluteFill, Img } from "remotion";
import { T } from "./timing";
import {
  Aside8, between, clamp, ease, easeInOut, easeOut, FONT_EN, FONT_KAI, FONT_NOTE, GOLD, GRAPHITE, heartPath, lerp, Lift, Orb, P8, Pencil, Plate8, Say, Sheet, Src, Stick, Vertical,
} from "./kit";

type S = React.FC<{ t: number }>;

// ───────── S10 宣纸：井蛙、夏虫 ─────────
export const S10: S = ({ t }) => {
  const t0 = T.zz - 0.3;
  const k = ease(t, t0, T.three + 0.5);
  return (
    <AbsoluteFill style={{ background: "#e9e1cf" }}>
      <AbsoluteFill style={{ transform: `scale(${lerp(1.04, 1.0, k)})` }}>
        <Img src={P8("paper_xuan.jpg")} style={{ width: 1920, height: 1080 }} />
      </AbsoluteFill>
      <Vertical cols={["井蛙不可以语于海者", "拘于虚也"]} t={t} at={T.zz + 0.4} x={1330} y={150} size={66} gap={104} per={0.12} />
      <Vertical cols={["夏虫不可以语于冰者", "笃于时也"]} t={t} at={T.zz2 - 0.1} x={960} y={150} size={66} gap={104} per={0.12} />
      {/* 朱印 */}
      <div style={{ position: "absolute", left: 640, top: 760, width: 74, height: 74, border: "3px solid rgba(170,40,30,0.85)", color: "rgba(170,40,30,0.85)", fontFamily: FONT_KAI, fontSize: 30, lineHeight: "34px", textAlign: "center", padding: 2, boxSizing: "border-box", opacity: between(t, T.zz3, T.zz3 + 0.4), transform: `scale(${lerp(1.3, 1, easeOut(between(t, T.zz3, T.zz3 + 0.3)))})` }}>秋水</div>
      <Src text="《庄子·秋水》" o={between(t, t0 + 0.8, t0 + 1.6)} dark />
    </AbsoluteFill>
  );
};

// ───────── S10b 三个方向：一个小人站在原点 ─────────
export const AX0 = { x: 960, y: 640 };
/** 三根金色坐标轴（斜二测） */
const Axes: React.FC<{ p: number; x?: number; y?: number; L?: number; o?: number }> = ({ p, x = AX0.x, y = AX0.y, L = 420, o = 1 }) => {
  const ax: [number, number, string][] = [[1, 0, "左右"], [0, -1, "上下"], [-0.62, 0.5, "前后"]];
  return (
    <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, overflow: "visible", opacity: o, filter: "drop-shadow(0 0 6px rgba(255,200,110,0.55))" }}>
      {ax.map(([dx, dy, l], i) => {
        const k = easeOut(clamp(p * 3 - i));
        const n = Math.hypot(dx, dy);
        return (
          <g key={i} opacity={k}>
            <line x1={x - (dx / n) * L * k} y1={y - (dy / n) * L * k} x2={x + (dx / n) * L * k} y2={y + (dy / n) * L * k} stroke={GOLD} strokeWidth={3} strokeLinecap="round" />
            <text x={x + (dx / n) * (L + 60)} y={y + (dy / n) * (L + 60) + 12} textAnchor="middle" fontFamily={FONT_KAI} fontSize={34} fill="rgba(242,207,138,0.9)">{l}</text>
          </g>
        );
      })}
    </svg>
  );
};
export const S10b: S = ({ t }) => {
  const k = ease(t, T.three - 0.3, T.room + 0.4);
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse 70% 70% at 50% 55%, #141a26 0%, #07090f 70%, #030407 100%)" }}>
      <AbsoluteFill style={{ transform: `scale(${lerp(1.12, 1, k)})`, transformOrigin: `${AX0.x}px ${AX0.y}px` }}>
        <Axes p={between(t, T.three - 0.2, T.three + 1.6)} />
        <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
          <Stick cx={AX0.x} cy={AX0.y} h={70} color="rgba(250,246,236,0.9)" w={3} p={between(t, T.three - 0.3, T.three + 0.6)} />
        </svg>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ───────── S11 四维的球穿过你的房间 ─────────
export const POP = { x: 690, y: 560 };
export const S11: S = ({ t }) => {
  // 四维球的三维切片：凭空出现 → 越胀越大 → 缩小 → 消失
  const g = between(t, T.pop - 0.1, T.untouched - 0.6);
  const R = g <= 0 || g >= 1 ? 0 : 230 * Math.sqrt(Math.max(0, 1 - (2 * g - 1) * (2 * g - 1)));
  const dim = 1 - 0.18 * (R / 230);
  return (
    <AbsoluteFill style={{ background: "#0a0806" }}>
      <Plate8 src="plate_L181.jpg" t={t} t0={T.room - 0.4} t1={T.trick} zoom={[1.0, 1.08]} ox={760} oy={560} filter={`brightness(${dim})`} />
      {R > 0 && (
        <>
          <div style={{ position: "absolute", left: POP.x - R * 2.2, top: POP.y - R * 2.2, width: R * 4.4, height: R * 4.4, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,214,150,0.32) 0%, rgba(255,180,90,0.08) 40%, rgba(0,0,0,0) 70%)" }} />
          <div style={{ position: "absolute", left: POP.x - R, top: POP.y - R, width: 2 * R, height: 2 * R, borderRadius: "50%",
            background: "radial-gradient(circle at 36% 32%, rgba(255,252,240,0.95) 0%, rgba(255,226,170,0.55) 22%, rgba(242,190,110,0.25) 60%, rgba(255,240,210,0.6) 96%, rgba(255,255,255,0) 100%)",
            boxShadow: `0 0 ${R * 0.4}px rgba(255,200,120,0.6)` }} />
        </>
      )}
      <Orb x={POP.x} y={POP.y} r={5} on={between(t, T.pop - 0.4, T.pop) * (1 - between(t, T.pop, T.pop + 0.4))} />
    </AbsoluteFill>
  );
};

// ───────── S12 镜像：纸上小人只能在纸上转；拿起来翻个面，就朝右了 ─────────
const MF = { x: 960, y: 690 };
export const S12: S = ({ t }) => {
  const t0 = T.trick - 0.3;
  const draw = between(t, T.left - 0.3, T.left + 1.0);
  const spin = easeInOut(between(t, T.spin + 0.3, T.spin + 2.4)) * 360;
  const up = ease(t, T.flip - 0.1, T.flip + 0.8) * (1 - ease(t, T.flip + 1.6, T.right - 0.1));
  const flip = ease(t, T.flip + 0.5, T.flip + 1.7) * 180;
  const tilt = lerp(30, 40, ease(t, t0, T.you));
  const ghost = between(t, T.flip, T.flip + 0.4);
  const tick = between(t, T.right + 0.1, T.right + 0.6);
  return (
    <AbsoluteFill style={{ background: "#0b0b0d" }}>
      <Sheet tilt={tilt} s={1.12} y={30}
        above={
          <Lift z={280 * up}>
            <div style={{ position: "absolute", inset: 0, transformOrigin: `${MF.x}px ${MF.y - 100}px`, transform: `rotateZ(${spin}deg) rotateY(${flip}deg)`, transformStyle: "preserve-3d" }}>
              <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
                <Stick cx={MF.x} cy={MF.y} h={220} face={-1} p={draw} w={5} />
              </svg>
            </div>
          </Lift>
        }>
        {/* 原来的位置：虚线轮廓 */}
        {up > 0 && <ellipse cx={MF.x} cy={MF.y - 100} rx={70 + 40 * up} ry={130 + 30 * up} fill={`rgba(20,16,10,${0.22 * (1 - up * 0.6)})`} style={{ filter: `blur(${6 + 14 * up}px)` }} opacity={ghost} />}
        {/* 纸上只有左右、前后：转来转去，脸还是朝着“逆时针那一侧” */}
        {t > T.spin && t < T.flip && (
          <path d={`M ${MF.x + 200} ${MF.y - 100} A 200 200 0 1 1 ${MF.x + 199} ${MF.y - 130}`} fill="none" stroke="rgba(185,138,58,0.75)" strokeWidth={3} strokeDasharray="10 10" opacity={between(t, T.spin, T.spin + 0.4) * (1 - between(t, T.flip - 0.6, T.flip))} />
        )}
        <text x={MF.x - 250} y={MF.y + 90} textAnchor="middle" fontFamily={FONT_KAI} fontSize={44} fill="#b98a3a" opacity={between(t, T.left, T.left + 0.6) * (1 - between(t, T.flip, T.flip + 0.4))}>← 朝左</text>
        <text x={MF.x + 250} y={MF.y + 90} textAnchor="middle" fontFamily={FONT_KAI} fontSize={44} fill="#b98a3a" opacity={tick}>朝右 →</text>
      </Sheet>
    </AbsoluteFill>
  );
};

// ───────── S13 你被拎出三维、翻个面放回来：心脏长到了右边 ─────────
const Torso: React.FC<{ x: number; y: number; s: number; side: number; p: number }> = ({ x, y, s, side, p }) => {
  // side: +1 正常（心在身体左侧 = 画面右侧），-1 镜像
  const hx = x + side * 34 * s;
  return (
    <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, overflow: "visible", filter: "drop-shadow(0 0 8px rgba(255,200,110,0.5))" }}>
      <g opacity={p}>
        <circle cx={x} cy={y - 340 * s} r={50 * s} fill="none" stroke={GOLD} strokeWidth={3} />
        <path d={`M ${x - 22 * s} ${y - 292 * s} L ${x - 40 * s} ${y - 270 * s} M ${x + 22 * s} ${y - 292 * s} L ${x + 40 * s} ${y - 270 * s} M ${x - 150 * s} ${y - 220 * s} Q ${x - 160 * s} ${y - 100 * s} ${x - 120 * s} ${y + 60 * s} L ${x - 100 * s} ${y + 160 * s} M ${x + 150 * s} ${y - 220 * s} Q ${x + 160 * s} ${y - 100 * s} ${x + 120 * s} ${y + 60 * s} L ${x + 100 * s} ${y + 160 * s} M ${x - 150 * s} ${y - 220 * s} Q ${x - 80 * s} ${y - 250 * s} ${x - 40 * s} ${y - 270 * s} M ${x + 150 * s} ${y - 220 * s} Q ${x + 80 * s} ${y - 250 * s} ${x + 40 * s} ${y - 270 * s}`}
          fill="none" stroke={GOLD} strokeWidth={3} strokeLinecap="round" />
        <path d={heartPath(hx, y - 140 * s, 22 * s)} fill="rgba(200,48,40,0.9)" />
        <path d={heartPath(x - side * 34 * s, y - 140 * s, 22 * s)} fill="none" stroke="rgba(242,207,138,0.55)" strokeWidth={2} strokeDasharray="6 6" />
      </g>
    </svg>
  );
};
export const S13: S = ({ t }) => {
  const t0 = T.you - 0.3;
  const k = ease(t, t0, T.wake + 0.2);
  const turn = easeInOut(between(t, T.yank + 0.4, T.wake - 0.3));
  const hand = 1 - ease(t, T.wake - 0.4, T.wake + 0.6);
  const torso = between(t, T.wake + 0.2, T.wake + 1.0);
  const sx = Math.cos(turn * Math.PI);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <div style={{ position: "absolute", left: 960, top: lerp(600, 520, k) - 200 * (1 - hand), transform: `translate(-50%,-50%) scale(${lerp(0.9, 1.0, k)}) rotateY(0deg)`, opacity: hand }}>
        <div style={{ transform: `scaleX(${Math.abs(sx) < 0.04 ? 0.04 : sx})`, transformOrigin: "50% 50%" }}>
          <Img src={P8("print_L038.jpg")} style={{ height: 900 }} />
        </div>
      </div>
      <Torso x={960} y={600} s={1.25} side={-1} p={torso} />
      <Say text="镜像的你" y={880} size={34} color="rgba(242,207,138,0.85)" spacing={10} o={torso * (1 - between(t, T.worse + 0.4, T.worse + 1.0))} />
    </AbsoluteFill>
  );
};

// ───────── S14 左手分子、右手分子 ─────────
/** 一个四面体碳：中心 + 四个不同颜色的基团；mir=-1 为镜像 */
const Chiral: React.FC<{ x: number; y: number; r: number; mir: number; t: number; o?: number }> = ({ x, y, r, mir, t, o = 1 }) => {
  const a = Math.sin(t * 0.6) * 0.35;
  const base: [number, number, number, string][] = [
    [0, -1, 0.1, "#e8e2d6"], [0.94, 0.33, 0.3, "#d4573f"], [-0.47, 0.33, -0.82, "#4f7fbf"], [-0.47, 0.33, 0.82, "#6aa35a"],
  ];
  const pts = base.map(([X, Y, Z, c]) => {
    const X1 = (X * Math.cos(a) + Z * Math.sin(a)) * mir, Z1 = -X * Math.sin(a) + Z * Math.cos(a);
    return { x: x + X1 * r, y: y + Y * r + Z1 * r * 0.18, z: Z1, c };
  }).sort((p, q) => p.z - q.z);
  return (
    <g opacity={o}>
      {pts.map((p, i) => <line key={`l${i}`} x1={x} y1={y} x2={p.x} y2={p.y} stroke="rgba(242,207,138,0.7)" strokeWidth={6} />)}
      <circle cx={x} cy={y} r={r * 0.2} fill="#3a3632" stroke="rgba(242,207,138,0.8)" strokeWidth={2} />
      {pts.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={r * (0.24 + 0.05 * p.z)} fill={p.c} stroke="rgba(0,0,0,0.35)" strokeWidth={2} />
      ))}
    </g>
  );
};
export const S14: S = ({ t }) => {
  const t0 = T.worse - 0.3;
  const k = ease(t, t0, T.santi);
  const rt = between(t, T.chiral + 0.2, T.chiral + 1.2);
  const lock = between(t, T.food - 0.2, T.food + 0.5);
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse 70% 70% at 50% 50%, #151a22 0%, #07090d 70%, #020304 100%)" }}>
      <AbsoluteFill style={{ transform: `scale(${lerp(1.06, 1, k)})` }}>
        <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
          <Chiral x={640} y={520} r={170} mir={1} t={t} o={between(t, t0, t0 + 0.8)} />
          <Chiral x={1280} y={520} r={170} mir={-1} t={t} o={rt} />
          {/* 中间一面镜子 */}
          <line x1={960} y1={250} x2={960} y2={800} stroke="rgba(200,220,240,0.6)" strokeWidth={2} strokeDasharray="4 10" opacity={rt} />
          <text x={640} y={820} textAnchor="middle" fontFamily={FONT_KAI} fontSize={38} fill="rgba(242,207,138,0.85)" opacity={between(t, t0 + 0.4, t0 + 1.2)}>左手</text>
          <text x={1280} y={820} textAnchor="middle" fontFamily={FONT_KAI} fontSize={38} fill="rgba(242,207,138,0.85)" opacity={rt}>右手</text>
          {/* 镜像的你：配不上的锁 */}
          <g opacity={lock} transform={`translate(1280 300)`}>
            <circle r={40} fill="rgba(179,38,30,0.18)" stroke="#c0392b" strokeWidth={4} />
            <line x1={-26} y1={-26} x2={26} y2={26} stroke="#c0392b" strokeWidth={5} strokeLinecap="round" />
          </g>
        </svg>
      </AbsoluteFill>
      <Aside8 text="（外卖平台：已为您推荐镜像套餐）" x={1120} y={900} o={between(t, T.food + 1.0, T.food + 1.5)} />
    </AbsoluteFill>
  );
};

// ───────── S15 降维打击：一颗星球被压进一张画 ─────────
export const S15: S = ({ t }) => {
  const t0 = T.santi - 0.3;
  const drop = easeInOut(between(t, T.foil + 0.2, T.foil + 2.6));
  const z = lerp(360, 0, drop);
  const flat = easeOut(between(t, T.foil + 1.8, T.worst + 0.6));
  const ball = 1 - between(t, T.foil + 2.2, T.foil + 2.9);
  const R = 150;
  const k = ease(t, t0, T.bold + 1.0);
  const tilt = lerp(58, 0, ease(t, T.worst, T.bold + 0.8));
  const s = lerp(1.0, 0.9, k);
  return (
    <Sheet tilt={tilt} s={s} paper="" bg="#04050a"
      above={
        <Lift z={z}>
          <div style={{ position: "absolute", left: 960 - R, top: 520 - R, width: 2 * R, height: 2 * R, transform: `rotateX(${-tilt}deg)`, opacity: ball }}>
            <div style={{ width: "100%", height: "100%", borderRadius: "50%", background: "radial-gradient(circle at 36% 32%, #d9e4ef 0%, #6f93b8 26%, #2f5578 58%, #0e1c2c 100%)", boxShadow: "0 0 60px rgba(120,170,220,0.35)" }} />
          </div>
        </Lift>
      }>
      {/* 薄薄的一片：二向箔 */}
      <rect x={600} y={150} width={720} height={4} fill={GOLD} opacity={between(t, T.foil - 0.2, T.foil + 0.3) * (1 - drop)} style={{ filter: "drop-shadow(0 0 8px rgba(255,210,130,0.9))" }} />
      {/* 压扁后的画：同心的色环向外摊开 */}
      {flat > 0 && (
        <g opacity={flat}>
          {[["#0e1c2c", 2.6], ["#2f5578", 2.1], ["#6f93b8", 1.55], ["#d9e4ef", 0.9]].map(([c, m], i) => (
            <ellipse key={i} cx={960} cy={520} rx={R * (m as number) * (0.4 + 0.6 * flat) * (1 + 0.03 * Math.sin(t + i))} ry={R * (m as number) * (0.4 + 0.6 * flat) * 0.92} fill={c as string} opacity={0.85} style={{ filter: "url(#rough)" }} />
          ))}
        </g>
      )}
    </Sheet>
  );
};

// ───────── S16 大胆的猜想：一颗“球”在上面，我们只是它投下的光斑 ─────────
export const SPOT = { x: 1006, y: 966 };
export const S16: S = ({ t }) => {
  const t0 = T.painting - 0.3;
  const pulse = between(t, T.like, T.like + 0.6) * (0.7 + 0.3 * Math.sin((t - T.like) * 3));
  const layer = easeOut(between(t, T.layer, T.layer + 1.4));
  return (
    <AbsoluteFill style={{ background: "#030405" }}>
      <Plate8 src="plate_L203.jpg" t={t} t0={t0} t1={T.exist} zoom={[1.18, 1.0]} ox={SPOT.x} oy={SPOT.y - 160} />
      <div style={{ position: "absolute", left: SPOT.x - 260, top: SPOT.y - 60, width: 520, height: 120, borderRadius: "50%", background: `radial-gradient(ellipse, rgba(255,246,220,${0.5 * pulse}) 0%, rgba(255,230,180,0) 70%)` }} />
      {/* 我们这一层：一条金线 */}
      <div style={{ position: "absolute", left: 960 - 900 * layer, width: 1800 * layer, top: SPOT.y - 6, height: 2, background: "linear-gradient(90deg, rgba(242,207,138,0), rgba(242,207,138,0.9) 20%, rgba(242,207,138,0.9) 80%, rgba(242,207,138,0))", opacity: layer * (1 - between(t, T.exist - 0.8, T.exist)) }} />
      <div style={{ position: "absolute", left: 120, top: SPOT.y - 50, fontFamily: FONT_NOTE, fontSize: 24, letterSpacing: 4, color: "rgba(242,207,138,0.9)", opacity: between(t, T.layer + 0.6, T.layer + 1.2) * (1 - between(t, T.exist - 0.8, T.exist)) }}>我们这一层</div>
      {/* 小章：猜想 */}
      <div style={{ position: "absolute", right: 110, top: 110, padding: "10px 22px", border: "2px solid rgba(242,207,138,0.85)", borderRadius: 4, fontFamily: FONT_KAI, fontSize: 32, letterSpacing: 6, color: "rgba(242,207,138,0.95)", transform: `rotate(-3deg) scale(${lerp(1.25, 1, easeOut(between(t, T.untestable, T.untestable + 0.35)))})`, opacity: between(t, T.untestable, T.untestable + 0.3) }}>猜想 · 今天还无法检验</div>
    </AbsoluteFill>
  );
};
export { FONT_EN, GRAPHITE, Pencil };
