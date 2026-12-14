// EP08 S07–S09：平面国——正方形、穿过纸面的球、从里面碰肚子、被带到三维、球也被困在三维里 → 那个球，就是我们
import React from "react";
import { AbsoluteFill } from "remotion";
import { T } from "./timing";
import { Aside8, between, clamp, ease, easeInOut, easeOut, FONT_KAI, GOLD, GRAPHITE, Glass, lerp, Lift, Pencil, Plate8, Say, Sheet } from "./kit";

type S = React.FC<{ t: number }>;

const SQ = { x: 900, y: 600, a: 120 };
const BALL = { x: 1170, y: 560, R: 120 };
const HOUSES: [number, number, number][] = [[420, 330, -10], [1500, 300, 14], [360, 840, 6], [1540, 830, -8], [960, 190, 0]];

const pent = (x: number, y: number, r: number, rot: number) =>
  Array.from({ length: 5 }, (_, i) => {
    const a = ((rot - 90 + i * 72) * Math.PI) / 180;
    return `${i ? "L" : "M"} ${x + r * Math.cos(a)} ${y + r * Math.sin(a)}`;
  }).join(" ") + " Z";
const tri = (x: number, y: number, r: number, rot = 0) =>
  [0, 1, 2].map((i) => { const a = ((rot - 90 + i * 120) * Math.PI) / 180; return `${i ? "L" : "M"} ${x + r * Math.cos(a)} ${y + r * Math.sin(a)}`; }).join(" ") + " Z";

/** 正方形本人：铅笔方块 + 一只眼（look: -1 左 … 1 右；up 时眼睛乱转） */
const Square: React.FC<{ x: number; y: number; a: number; p?: number; look?: number; shake?: number; o?: number; glow?: number }> = ({ x, y, a, p = 1, look = 1, shake = 0, o = 1, glow = 0 }) => (
  <g transform={`translate(${x + shake} ${y})`} opacity={o}>
    <rect x={-a / 2} y={-a / 2} width={a} height={a} fill={`rgba(242,207,138,${0.16 + 0.3 * glow})`} />
    <Pencil d={`M ${-a / 2} ${-a / 2} L ${a / 2} ${-a / 2} L ${a / 2} ${a / 2} L ${-a / 2} ${a / 2} Z`} p={p} w={5} len={800} />
    <ellipse cx={a * 0.5 * look * 0.62} cy={-a * 0.12} rx={a * 0.13} ry={a * 0.09} fill="#fbf7ee" stroke={GRAPHITE} strokeWidth={2.5} opacity={p} />
    <circle cx={a * 0.5 * look * 0.62 + look * a * 0.04} cy={-a * 0.12} r={a * 0.045} fill={GRAPHITE} opacity={p} />
  </g>
);

const People: React.FC<{ bare: number }> = ({ bare }) => (
  <>
    {HOUSES.map(([x, y, r], i) => (
      <g key={i}>
        <Pencil d={pent(x, y, 118, r)} w={4} p={1} len={1200} o={0.8} />
        <Pencil d={tri(x - 30, y + 12, 26, r * 2)} w={3} p={1} o={0.75} />
        <Pencil d={pent(x + 34, y - 6, 24, r)} w={3} p={1} o={0.75} />
        {/* 肚子里：俯视时一览无余 */}
        <circle cx={x - 30} cy={y + 14} r={6} fill={`rgba(214,120,60,${0.75 * bare})`} />
        <circle cx={x + 34} cy={y - 6} r={6} fill={`rgba(214,120,60,${0.75 * bare})`} />
        <circle cx={x + 4} cy={y + 52} r={10} fill={`rgba(242,207,138,${0.5 * bare})`} />
      </g>
    ))}
  </>
);

// ───────── S07 平面国 ─────────
export const S07: S = ({ t }) => {
  const t0 = T.hero - 0.3;
  // 球心离纸面的高度 z（>0 在上，<0 在下）
  const zPass = lerp(BALL.R + 10, -BALL.R - 10, easeInOut(between(t, T.dot - 0.1, T.shrink + 2.6)));
  const zBack = lerp(-BALL.R - 10, BALL.R + 170, easeInOut(between(t, T.fromAbove - 0.2, T.fromAbove + 1.6)));
  const bob = t > T.explain ? Math.sin((t - T.explain) * 3.2) * 18 * (1 - between(t, T.poke, T.poke + 0.4)) : 0;
  // 去碰正方形：移到正方形正上方，往下沉，截面出现在方块里面
  const go = easeInOut(between(t, T.poke + 0.0, T.poke + 1.6));
  const dip = easeInOut(between(t, T.inside - 0.5, T.inside + 0.3)) * (1 - easeInOut(between(t, T.inside + 0.6, T.scream + 0.6)));
  const lift0 = easeInOut(between(t, T.lifted, T.lifted + 2.0));
  const bx = lerp(BALL.x, SQ.x, go) + 330 * lift0, by = lerp(BALL.y, SQ.y, go) - 60 * lift0;
  let z = t < T.fromAbove - 0.2 ? zPass : zBack + bob;
  z = lerp(z, BALL.R - 40, dip);
  const ballOn = between(t, T.ball - 0.2, T.ball + 0.8);
  const zStart = BALL.R + 420 * (1 - easeOut(between(t, T.ball, T.dot - 0.1)));
  if (t < T.dot - 0.1) z = zStart;
  const cr = Math.abs(z) < BALL.R ? Math.sqrt(BALL.R * BALL.R - z * z) : 0;
  // 正方形：眼睛左右找“上面”
  const search = t > T.up && t < T.explain ? Math.sin((t - T.up) * 4.2) : 1;
  const hurt = between(t, T.inside, T.inside + 0.15) * (1 - between(t, T.scream + 1.2, T.scream + 2.0));
  const shake = hurt > 0 ? Math.sin(t * 70) * 5 * hurt : 0;
  // 其他图形冲过来抓“妖怪”
  const rush = easeOut(between(t, T.scream + 0.4, T.scream + 2.4));
  // 被带到三维：正方形离开纸面
  const lift = easeInOut(between(t, T.lifted, T.lifted + 2.0));
  const bare = between(t, T.houses - 0.2, T.houses + 0.8);
  // 镜头
  const focus = ease(t, T.up - 0.4, T.up + 0.8) * (1 - ease(t, T.poke - 0.3, T.poke + 0.9));
  const wide = ease(t, T.lifted + 0.4, T.look + 1.0);
  const tilt = lerp(lerp(56, 50, focus), 26, wide);
  const s = lerp(lerp(1.22, 1.55, focus), 0.9, wide);
  const cx = lerp(lerp(1030, SQ.x + 60, focus), 960, wide), cy = lerp(580, 560, wide);
  const dirs = between(t, T.dirs + 0.2, T.dirs + 0.9) * (1 - between(t, T.ball - 0.4, T.ball + 0.2));
  const noUp = between(t, T.dirs + 1.2, T.dirs + 1.8);
  return (
    <Sheet tilt={tilt} s={s} x={(960 - cx) * s} y={(540 - cy) * s} bg="#0a0b0e"
      above={
        <>
          {/* 球（始终面向镜头） */}
          <Lift z={z}>
            <div style={{ position: "absolute", left: bx - BALL.R, top: by - BALL.R, width: 2 * BALL.R, height: 2 * BALL.R, transform: `rotateX(${-tilt}deg)`, transformOrigin: "50% 50%" }}>
              <Glass x={BALL.R} y={BALL.R} r={BALL.R} o={ballOn} />
            </div>
          </Lift>
          {/* 被带离纸面的正方形 */}
          {lift > 0 && (
            <Lift z={340 * lift}>
              <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
                <Square x={SQ.x} y={SQ.y} a={SQ.a} look={-0.2} />
              </svg>
            </Lift>
          )}
          {/* “上”：纸里没有这个方向 */}
          {noUp > 0 && t < T.ball + 0.6 && (
            <Lift z={0}>
              <div style={{ position: "absolute", left: SQ.x - 2, top: SQ.y - 260, width: 4, height: 260, transformOrigin: "50% 100%", transform: `rotateX(${-90}deg)`, background: `repeating-linear-gradient(180deg, rgba(242,207,138,0.95) 0 14px, rgba(0,0,0,0) 14px 24px)`, opacity: noUp * (1 - between(t, T.ball - 0.3, T.ball + 0.4)) }} />
            </Lift>
          )}
        </>
      }>
      <People bare={bare} />
      {/* 前后左右：纸里有的四个方向 */}
      {dirs > 0 && (
        <g opacity={dirs} style={{ filter: "drop-shadow(0 0 4px rgba(255,200,110,0.5))" }}>
          {[[1, 0, "右"], [-1, 0, "左"], [0, -1, "前"], [0, 1, "后"]].map(([dx, dy, l], i) => (
            <g key={i}>
              <line x1={SQ.x + (dx as number) * 80} y1={SQ.y + (dy as number) * 80} x2={SQ.x + (dx as number) * 210} y2={SQ.y + (dy as number) * 210} stroke={GOLD} strokeWidth={4} strokeLinecap="round" />
              <text x={SQ.x + (dx as number) * 250} y={SQ.y + (dy as number) * 250 + 14} textAnchor="middle" fontFamily={FONT_KAI} fontSize={40} fill="#b98a3a">{l as string}</text>
            </g>
          ))}
        </g>
      )}
      {/* 截面：正方形能看到的，只有这个圆 */}
      {cr > 0 && ballOn > 0 && (
        <g>
          <circle cx={bx} cy={by} r={cr} fill="rgba(242,207,138,0.28)" />
          <circle cx={bx} cy={by} r={cr} fill="none" stroke="#c98d2e" strokeWidth={4} style={{ filter: "drop-shadow(0 0 6px rgba(255,190,90,0.8))" }} />
        </g>
      )}
      {lift <= 0 && <Square x={SQ.x} y={SQ.y} a={SQ.a} look={t > T.up && t < T.explain ? search : t < T.dot ? -0.3 : 1} shake={shake} glow={hurt} />}
      {lift > 0 && <rect x={SQ.x - SQ.a / 2} y={SQ.y - SQ.a / 2} width={SQ.a} height={SQ.a} fill="none" stroke="rgba(60,58,56,0.25)" strokeWidth={3} strokeDasharray="8 8" opacity={1 - lift} />}
      {/* 正方形四处找“上面”：问号 */}
      {t > T.up + 0.3 && t < T.explain + 0.6 && (
        <g opacity={between(t, T.up + 0.3, T.up + 0.7) * (1 - between(t, T.explain, T.explain + 0.6))}>
          <text x={SQ.x - 120} y={SQ.y - 100} fontFamily={FONT_KAI} fontSize={64} fill={GRAPHITE}>?</text>
          <text x={SQ.x + 80} y={SQ.y - 120} fontFamily={FONT_KAI} fontSize={52} fill={GRAPHITE}>?</text>
        </g>
      )}
      {/* 被碰到肚子：几道惊吓线 */}
      {hurt > 0 && (
        <g opacity={hurt}>
          <Pencil d={`M ${SQ.x - 90} ${SQ.y - 90} l -28 -28 M ${SQ.x + 90} ${SQ.y - 90} l 28 -28 M ${SQ.x - 100} ${SQ.y + 10} l -36 0 M ${SQ.x + 100} ${SQ.y + 10} l 36 0`} p={hurt} w={4} color="#b3261e" />
        </g>
      )}
      {/* 邻居们冲过来抓妖怪 */}
      {rush > 0 && (
        <g opacity={between(t, T.scream + 0.3, T.scream + 0.8) * (1 - lift)}>
          <Pencil d={tri(lerp(260, SQ.x - 190, rush), SQ.y + 20, 44, 90)} w={4} p={1} />
          <Pencil d={tri(lerp(220, SQ.x - 230, rush), SQ.y + 120, 36, 90)} w={4} p={1} />
          <Pencil d={tri(lerp(1700, SQ.x + 190, rush), SQ.y + 30, 44, -90)} w={4} p={1} />
        </g>
      )}
      <foreignObject x={SQ.x - 520} y={SQ.y + 150} width={1040} height={70}>
        <div style={{ textAlign: "center", fontFamily: '"Noto Sans SC", sans-serif', fontSize: 40, letterSpacing: 2, color: "rgba(52,46,38,0.85)", opacity: between(t, T.scream + 0.2, T.scream + 0.7) * (1 - between(t, T.lifted - 0.3, T.lifted + 0.2)) }}>（正方形：救命！有妖怪在我肚子里）</div>
      </foreignObject>
    </Sheet>
  );
};

// ───────── S08 正方形要看球的肚子；球也被困在三维里 ─────────
/** 金线立方体（三维的笼子），绕竖轴慢转 */
const Cage: React.FC<{ x: number; y: number; r: number; t: number; p: number }> = ({ x, y, r, t, p }) => {
  if (p <= 0) return null;
  const a = t * 0.35, b = 0.42;
  const V = [-1, 1].flatMap((i) => [-1, 1].flatMap((j) => [-1, 1].map((k) => [i, j, k])));
  const P = V.map(([X, Y, Z]) => {
    const x1 = X * Math.cos(a) + Z * Math.sin(a), z1 = -X * Math.sin(a) + Z * Math.cos(a);
    const y1 = Y * Math.cos(b) - z1 * Math.sin(b), z2 = Y * Math.sin(b) + z1 * Math.cos(b);
    const k = 4 / (4 - z2);
    return [x + x1 * r * k, y + y1 * r * k, z2];
  });
  const E: [number, number][] = [];
  V.forEach((v, i) => V.forEach((w, j) => { if (i < j && v.filter((c, q) => c !== w[q]).length === 1) E.push([i, j]); }));
  return (
    <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, filter: "drop-shadow(0 0 6px rgba(255,200,110,0.6))" }}>
      {E.map(([i, j], k) => {
        const L = Math.hypot(P[j][0] - P[i][0], P[j][1] - P[i][1]);
        return <line key={k} x1={P[i][0]} y1={P[i][1]} x2={P[j][0]} y2={P[j][1]} stroke={`rgba(242,207,138,${0.45 + 0.4 * ((P[i][2] + P[j][2]) / 4 + 0.5)})`} strokeWidth={3} strokeDasharray={L} strokeDashoffset={L * (1 - clamp(p * 1.4 - k * 0.03))} />;
      })}
    </svg>
  );
};

export const S08: S = ({ t }) => {
  const t0 = T.ask - 0.3;
  const k = ease(t, t0, T.us + 0.5);
  const cage = between(t, T.trapped + 0.1, T.trapped + 1.8);
  const lookAt = between(t, T.askB - 0.2, T.askB + 0.5);
  const sx = 600, sy = 560;
  return (
    <AbsoluteFill style={{ background: "#07080b" }}>
      {/* 远处脚下的平面国 */}
      <Sheet tilt={72} s={0.75} y={420} light={0.55} bg="transparent">
        <People bare={1} />
      </Sheet>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(7,8,11,1) 0%, rgba(7,8,11,0.85) 45%, rgba(7,8,11,0.2) 100%)" }} />
      <div style={{ position: "absolute", inset: 0, transform: `scale(${lerp(1, 1.08, k)})`, transformOrigin: "1180px 470px" }}>
        <Glass x={1180} y={470} r={220} />
        <Cage x={1180} y={470} r={235} t={t} p={cage} />
        <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
          <rect x={sx - 60} y={sy - 60} width={120} height={120} fill="#efe9dc" opacity={0.92} />
          <Pencil d={`M ${sx - 60} ${sy - 60} L ${sx + 60} ${sy - 60} L ${sx + 60} ${sy + 60} L ${sx - 60} ${sy + 60} Z`} w={5} len={800} />
          <ellipse cx={sx + 37} cy={sy - 14} rx={15} ry={11} fill="#fbf7ee" stroke={GRAPHITE} strokeWidth={2.5} />
          <circle cx={sx + 37 + 5 * lookAt} cy={sy - 14 - 2 * lookAt} r={5.4} fill={GRAPHITE} />
        </svg>
      </div>
      <Aside8 text="（球：请尊重我的隐私）" x={1270} y={760} o={between(t, T.stomach + 1.0, T.stomach + 1.5) * (1 - between(t, T.laugh, T.laugh + 0.5))} />
    </AbsoluteFill>
  );
};

// ───────── S09 那个球，就是我们 ─────────
export const S09: S = ({ t }) => (
  <AbsoluteFill style={{ background: "#020308" }}>
    <Plate8 src="plate_L188.jpg" t={t} t0={T.us - 0.3} t1={T.zz + 1.0} zoom={[1.0, 1.07]} ox={960} oy={520} />
  </AbsoluteFill>
);
export const BALL_US = { x: 1180, y: 470 };
export { SQ };
export const sayLabel = Say;
