// EP08 S17–S21：第四个方向在哪 → 绳结 → 头发丝 → 施莱夫利画出六种影子 → 结尾：谁在低头看你
import React from "react";
import { AbsoluteFill } from "remotion";
import { POLYS, TESSERACT } from "./poly4";
import { T, T_END } from "./timing";
import {
  Aside8, between, clamp, ease, easeInOut, easeOut, FONT_EN, FONT_KAI, FONT_NOTE, GOLD, lerp, Pencil, Plate8, PolyShadow, Say, Sheet, Src, Stick,
} from "./kit";

type S = React.FC<{ t: number }>;

// ───────── S17 第四个方向：和三根轴都垂直，指向哪？ ─────────
export const S17: S = ({ t }) => {
  const t0 = T.exist - 0.3;
  const p = between(t, t0, t0 + 1.4);
  const O = { x: 960, y: 600 }, L = 360;
  const ax: [number, number][] = [[1, 0], [0, -1], [-0.78, 0.62]];
  // 一根虚线在找第四个方向：每找一次，都和某根轴不垂直
  const tries = [35, 135, 215, 300, 70];
  const seg = (t - (T.exist + 0.8)) / 0.9;
  const i = clamp(Math.floor(seg), 0, tries.length - 1);
  const f = seg - Math.floor(seg);
  const ang = seg < 0 ? tries[0] : lerp(tries[i], tries[Math.min(i + 1, tries.length - 1)], easeInOut(clamp(f * 1.6)));
  const searchO = between(t, T.exist + 0.6, T.exist + 1.0) * (1 - between(t, T.notYet + 0.6, T.notYet + 1.2));
  const q = between(t, T.notYet + 0.8, T.notYet + 1.4);
  const k = ease(t, t0, T.special);
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse 70% 70% at 50% 55%, #141a26 0%, #07090f 70%, #030407 100%)" }}>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, transform: `scale(${lerp(1, 1.06, k)})`, transformOrigin: `${O.x}px ${O.y}px`, filter: "drop-shadow(0 0 6px rgba(255,200,110,0.5))" }}>
        {ax.map(([dx, dy], j) => {
          const n = Math.hypot(dx, dy), kk = easeOut(clamp(p * 3 - j));
          return <line key={j} x1={O.x - (dx / n) * L * kk} y1={O.y - (dy / n) * L * kk} x2={O.x + (dx / n) * L * kk} y2={O.y + (dy / n) * L * kk} stroke={GOLD} strokeWidth={3} strokeLinecap="round" />;
        })}
        {searchO > 0 && (
          <line x1={O.x} y1={O.y} x2={O.x + Math.cos((ang * Math.PI) / 180) * 330} y2={O.y - Math.sin((ang * Math.PI) / 180) * 330} stroke="rgba(255,236,200,0.85)" strokeWidth={3} strokeDasharray="12 12" opacity={searchO} />
        )}
        <text x={O.x + 300} y={O.y - 300} textAnchor="middle" fontFamily={FONT_EN} fontSize={140} fill="rgba(242,207,138,0.95)" opacity={q}>?</text>
      </svg>
      <Say text="第四个方向：和这三根都垂直" y={150} size={40} spacing={8} color="rgba(242,207,138,0.92)" o={between(t, T.exist + 0.8, T.exist + 1.4) * (1 - between(t, T.special - 0.6, T.special))} />
    </AbsoluteFill>
  );
};

// ───────── S18 绳结：三维里打得住，四维里一拉就开 ─────────
const knotPath = (m: number, cx: number, cy: number, R: number, t: number, over = false) => {
  const N = 220;
  let d = "", pen = false;
  for (let i = 0; i <= N; i++) {
    const s = (i / N) * Math.PI * 2;
    const kx = (Math.sin(s) + 2 * Math.sin(2 * s)) / 3, ky = (Math.cos(s) - 2 * Math.cos(2 * s)) / 3;
    const ux = Math.cos(s + t * 0.2), uy = Math.sin(s + t * 0.2);
    const x = cx + R * lerp(kx, ux, m), y = cy + R * lerp(ky, uy, m) * lerp(1, 0.94, m);
    const top = -Math.sin(3 * s) > 0.15;
    if (over && !top) { pen = false; continue; }
    d += `${pen ? "L" : "M"} ${x.toFixed(1)} ${y.toFixed(1)} `;
    pen = true;
  }
  return d;
};
export const S18: S = ({ t }) => {
  const t0 = T.special - 0.3;
  const draw = easeOut(between(t, T.knot - 0.4, T.knot + 1.6));
  const m = easeInOut(between(t, T.undo + 0.4, T.undo + 2.2));
  const d = knotPath(m, 960, 520, 300, t);
  const dOver = knotPath(m, 960, 520, 300, t, true);
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse 70% 70% at 50% 50%, #17130e 0%, #080706 70%, #020202 100%)" }}>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <path d={d} fill="none" stroke="rgba(0,0,0,0.9)" strokeWidth={30} strokeDasharray={4000} strokeDashoffset={4000 * (1 - draw)} strokeLinejoin="round" />
        <path d={d} fill="none" stroke={GOLD} strokeWidth={16} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={4000} strokeDashoffset={4000 * (1 - draw)} style={{ filter: "drop-shadow(0 0 10px rgba(255,200,110,0.55))" }} />
        <path d={d} fill="none" stroke="rgba(255,250,235,0.55)" strokeWidth={4} strokeDasharray={4000} strokeDashoffset={4000 * (1 - draw)} transform="translate(-3 -4)" />
        {/* 上面那一股：压过下面那一股（交叉处留出缝） */}
        <g opacity={(1 - m) * clamp(draw * 3 - 2)}>
          <path d={dOver} fill="none" stroke="rgba(8,7,6,1)" strokeWidth={30} strokeLinecap="butt" />
          <path d={dOver} fill="none" stroke={GOLD} strokeWidth={16} strokeLinecap="butt" />
          <path d={dOver} fill="none" stroke="rgba(255,250,235,0.55)" strokeWidth={4} transform="translate(-3 -4)" />
        </g>
      </svg>
      <Say text="三维：系得住" y={850} size={40} spacing={8} color="rgba(242,207,138,0.9)" o={between(t, T.knot + 0.6, T.knot + 1.2) * (1 - between(t, T.undo, T.undo + 0.4))} />
      <Say text="四维：一拉就开" y={850} size={40} spacing={8} color="rgba(242,207,138,0.9)" o={between(t, T.undo + 1.4, T.undo + 2.0) * (1 - between(t, T.small - 0.6, T.small))} />
      <Aside8 text="（四维鞋店：只卖魔术贴）" x={1240} y={760} o={between(t, T.lace + 1.0, T.lace + 1.5)} />
      <Src text="数学上：一维的绳圈只有在三维空间里才能打结" o={between(t, t0 + 0.8, t0 + 1.6)} />
    </AbsoluteFill>
  );
};

// ───────── S19 一根头发丝那么短：引力仍守三维的规矩 ─────────
export const S19: S = ({ t }) => {
  const t0 = T.small - 0.3;
  const k = ease(t, t0, T.never);
  const bar = easeOut(between(t, T.hair + 0.4, T.hair + 1.4));
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse 80% 80% at 50% 50%, #1b1814 0%, #0a0908 70%, #030303 100%)" }}>
      <AbsoluteFill style={{ transform: `scale(${lerp(1.0, 1.1, k)}) rotate(-14deg)`, transformOrigin: "960px 540px" }}>
        {/* 显微镜下的一根头发：粗粗的一条，表面有鳞片 */}
        <div style={{ position: "absolute", left: -900, right: -900, top: 430, height: 220, borderRadius: 110,
          background: "linear-gradient(180deg, #120d09 0%, #4a3423 18%, #8a6646 34%, #6b4c33 52%, #3a2818 78%, #0e0a07 100%)", boxShadow: "0 30px 60px rgba(0,0,0,0.7)" }}>
          <div style={{ position: "absolute", inset: 0, borderRadius: 110, opacity: 0.35, background: "repeating-linear-gradient(100deg, rgba(255,230,190,0) 0 70px, rgba(255,230,190,0.35) 72px, rgba(255,230,190,0) 80px)" }} />
          <div style={{ position: "absolute", left: 0, right: 0, top: 46, height: 18, borderRadius: 9, background: "linear-gradient(90deg, rgba(255,240,215,0), rgba(255,240,215,0.45), rgba(255,240,215,0))" }} />
        </div>
      </AbsoluteFill>
      {/* 比例尺：头发的直径 */}
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, filter: "drop-shadow(0 0 6px rgba(255,200,110,0.5))" }}>
        <g opacity={bar}>
          <line x1={1360} y1={540 - 120 * bar} x2={1360} y2={540 + 120 * bar} stroke={GOLD} strokeWidth={3} />
          <line x1={1340} y1={540 - 120 * bar} x2={1380} y2={540 - 120 * bar} stroke={GOLD} strokeWidth={3} />
          <line x1={1340} y1={540 + 120 * bar} x2={1380} y2={540 + 120 * bar} stroke={GOLD} strokeWidth={3} />
        </g>
      </svg>
      <div style={{ position: "absolute", left: 1410, top: 500, fontFamily: FONT_KAI, fontSize: 44, color: "rgba(242,207,138,0.95)", opacity: bar, textShadow: "0 2px 12px rgba(0,0,0,0.6)" }}>约 0.05 毫米</div>
      <Say text="测到这么近，引力还守着三维的规矩" y={810} size={38} spacing={6} color="rgba(250,246,236,0.9)" o={between(t, T.still3 - 0.2, T.still3 + 0.5)} />
      <Src text="Lee et al., Phys. Rev. Lett. 124, 101101 (2020)：扭秤实验，间距小到 52 微米" o={between(t, T.hair, T.hair + 0.8)} />
    </AbsoluteFill>
  );
};

// ───────── S20 一百七十多年前，灯下的施莱夫利 ─────────
export const LAMP = { x: 1160, y: 270 };
export const S20: S = ({ t }) => {
  const t0 = T.never - 0.3;
  return (
    <AbsoluteFill style={{ background: "#0a0607" }}>
      <Plate8 src="plate_L224.jpg" t={t} t0={t0} t1={T.pen + 1.4} zoom={[1.0, 1.14]} ox={LAMP.x} oy={LAMP.y + 120} />
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 40% 40% at ${LAMP.x}px ${LAMP.y}px, rgba(255,220,150,${0.12 * between(t, T.y1850, T.y1850 + 1)}) 0%, rgba(0,0,0,0) 70%)` }} />
      <div style={{ position: "absolute", left: 150, top: 760, opacity: between(t, T.name - 0.1, T.name + 0.6) }}>
        <div style={{ fontFamily: FONT_EN, fontSize: 64, letterSpacing: 2, color: "rgba(250,246,236,0.95)", textShadow: "0 2px 16px rgba(0,0,0,0.6)" }}>Ludwig Schläfli</div>
        <div style={{ fontFamily: FONT_NOTE, fontSize: 24, letterSpacing: 4, color: "rgba(242,207,138,0.9)", marginTop: 8 }}>瑞士数学家 · 1814–1895 · 手稿成于约 1852 年</div>
      </div>
    </AbsoluteFill>
  );
};

// ───────── S20b 手稿上的六种影子 → 超立方体放大 → 纸上的正方形抬头看 ─────────
const GRID = [[560, 330], [960, 330], [1360, 330], [560, 690], [960, 690], [1360, 690]];
export const S20b: S = ({ t }) => {
  const t0 = T.pen - 0.3;
  const big = easeInOut(between(t, T.drew - 0.2, T.drew + 1.6));
  const sq = between(t, T.squareUp - 0.1, T.squareUp + 0.8);
  const a = t * 0.42, b = t * 0.27;
  const tess = 1; // 超立方体在 POLYS 里的序号
  return (
    <Sheet tilt={lerp(12, 0, ease(t, t0, T.six))} s={1.04} paper="paper_white.jpg" bg="#120c08" light={0.95}>
      {null}
      <foreignObject x={0} y={0} width={1920} height={1080}>
        <div style={{ position: "relative", width: 1920, height: 1080 }}>
          {POLYS.map((poly, i) => {
            const on = between(t, T.pen + 0.6 + i * 0.35, T.pen + 1.2 + i * 0.35);
            const isT = i === tess;
            const x = isT ? lerp(GRID[i][0], 960, big) : GRID[i][0];
            const y = isT ? lerp(GRID[i][1], 500, big) : GRID[i][1];
            const R = isT ? lerp(115, 330, big) : 115;
            const o = on * (isT ? 1 : 1 - big * 0.9);
            return (
              <React.Fragment key={i}>
                <PolyShadow poly={poly} x={x} y={y} R={R * (poly.V.length > 100 ? 0.95 : 1)} a={a + i} b={b + i * 0.5} o={o} color="70,52,30" glow={0} w={isT ? lerp(2, 3, big) : 1.8} />
                <div style={{ position: "absolute", left: GRID[i][0] - 150, width: 300, top: GRID[i][1] + 140, textAlign: "center", fontFamily: FONT_KAI, fontSize: 30, color: "rgba(60,48,32,0.85)", opacity: between(t, T.six, T.six + 0.6) * (1 - big) }}>{poly.name}</div>
              </React.Fragment>
            );
          })}
          {/* 纸上的正方形：抬头看着这个影子 */}
          <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
            <g opacity={sq}>
              <Pencil d="M 420 850 L 520 850 L 520 950 L 420 950 Z" p={sq} w={4} len={600} />
              <ellipse cx={490} cy={872} rx={13} ry={9} fill="#fbf7ee" stroke="#3b3a38" strokeWidth={2.5} />
              <circle cx={494} cy={868} r={4.5} fill="#3b3a38" />
            </g>
          </svg>
          <div style={{ position: "absolute", left: 1300, top: 880, fontFamily: FONT_NOTE, fontSize: 22, color: "rgba(60,48,32,0.75)", opacity: big }}>超立方体在三维里的影子，再画到纸上</div>
        </div>
      </foreignObject>
    </Sheet>
  );
};
void TESSERACT;

// ───────── S21 结尾：纸上的小人 → 镜头升起 → 那双眼睛 ─────────
export const S21: S = ({ t }) => {
  const t0 = T.next - 0.3;
  const up = easeInOut(between(t, T.someone - 0.4, T.lookDown + 1.2));
  return (
    <Sheet tilt={0} s={lerp(1.25, 0.32, up)} paper="paper_white.jpg" bg="#050506" light={lerp(1, 0.7, up)}>
      <Stick cx={960} cy={600} h={150} face={0} p={between(t, t0, t0 + 1.2)} w={4} />
      <text x={960} y={690} textAnchor="middle" fontFamily={FONT_NOTE} fontSize={22} fill="rgba(60,48,32,0.7)" opacity={between(t, T.cantSee, T.cantSee + 0.6) * (1 - up)}>（小人：今天也很平。）</text>
    </Sheet>
  );
};
export const S21b: S = ({ t }) => {
  const end = between(t, T.dunno + 3.6, T.dunno + 4.6);
  return (
    <AbsoluteFill style={{ background: "#020308" }}>
      <Plate8 src="plate_L191.jpg" t={t} t0={T.lookDown - 0.6} t1={T_END} zoom={[1.0, 1.1]} ox={960} oy={235} filter={`brightness(${lerp(1, 0.7, between(t, T.dunno, T.dunno + 4))})`} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(2,3,8,0) 50%, rgba(2,3,8,0.92) 100%)", opacity: end }} />
      <Say text="第一季 · 完" y={890} size={46} spacing={20} color="rgba(248,220,160,1)" shadow="0 0 18px rgba(0,0,0,0.95), 0 2px 6px rgba(0,0,0,0.9)" o={end} />
    </AbsoluteFill>
  );
};
export const UNUSED = { Stick, clamp };
