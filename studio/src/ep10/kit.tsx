// EP10 共用件：全部代码画（用户 2026-12-21：画幅不合适的图不用，一律代码画）。
// 画风：黑金细线（暖近黑底、金 / 象牙白细线、暖金光尘、轻辉光、字少而大）。见 docs/画面美学规范.md 二·五·二。
import React from "react";
import { AbsoluteFill } from "remotion";
import { clamp, easeInOut, easeOut, rng } from "../components/anim";
import { between, ease, lerp, FONT_KAI, FONT_NOTE } from "../ep08/kit";

export { Cam, Say, Aside8, Src, between, ease, lerp, FONT_KAI, FONT_NOTE, FONT_EN } from "../ep08/kit";
export { Flame, Halo, pulsePath, personPath, LayerMeter, Dust } from "../ep09/kit";
export { Stamp } from "../ep05/fx";
export { clamp, easeInOut, easeOut };

// ───────── 色板 ─────────
export const C = {
  bg0: "#050404", bg1: "#0b0a08", bg2: "#17130d",
  ivory: "#eee7da", gold: "#e6c88c", goldHi: "#f3e1b6", goldDk: "#8a6a3c", muted: "#9a9284", warn: "#e0644c",
};
export const ga = (o: number) => `rgba(230,200,140,${o})`; // gold with alpha
export const ia = (o: number) => `rgba(238,231,218,${o})`; // ivory with alpha
export const wa = (o: number) => `rgba(224,100,76,${o})`; // warn with alpha

/** 暖近黑底 + 视差金尘 */
const DUST10 = (() => { const r = rng(1010); return Array.from({ length: 90 }, () => ({ x: r(), y: r(), z: 0.3 + r() * 0.7, s: 0.6 + r() * 1.8, ph: r() * 6.28 })); })();
export const Bg: React.FC<{ t: number; warm?: number; dust?: number; drift?: number; cx?: number; cy?: number }> = ({ t, warm = 1, dust = 1, drift = 0, cx = 50, cy = 48 }) => (
  <AbsoluteFill>
    <AbsoluteFill style={{ background: `radial-gradient(ellipse 80% 75% at ${cx}% ${cy}%, rgba(${23 + 8 * warm},${19 + 3 * warm},${13},1) 0%, ${C.bg1} 58%, ${C.bg0} 100%)` }} />
    {dust > 0 && (
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        {DUST10.map((p, i) => {
          const x = ((p.x * 1920 + t * 8 * p.z + drift * p.z) % 1960) - 20;
          const y = p.y * 1080 - t * 5 * p.z + 6 * Math.sin(t * 0.5 + p.ph);
          const yy = ((y % 1080) + 1080) % 1080;
          const tw = 0.5 + 0.5 * Math.sin(t * 1.3 + p.ph * 3);
          return <circle key={i} cx={x} cy={yy} r={p.s * p.z} fill={ga((0.12 + 0.3 * tw) * p.z * dust)} />;
        })}
      </svg>
    )}
  </AbsoluteFill>
);

/** SVG 滤镜：金线辉光 */
export const Defs10: React.FC = () => (
  <svg width={0} height={0} style={{ position: "absolute" }}>
    <defs>
      <filter id="g10" x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="5" result="b" />
        <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
      </filter>
      <filter id="g10s" x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="12" result="b" />
        <feMerge><feMergeNode in="b" /><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
      </filter>
    </defs>
  </svg>
);

/** 全屏 SVG 画布 */
export const Svg: React.FC<{ children: React.ReactNode; o?: number; style?: React.CSSProperties }> = ({ children, o = 1, style }) =>
  o <= 0 ? null : (
    <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0, overflow: "visible", opacity: o, ...style }}>{children}</svg>
  );

/** 一条会“画出来”的线 */
export const Ln: React.FC<{ d: string; p?: number; w?: number; color?: string; o?: number; fill?: string; glow?: boolean; cap?: "round" | "butt"; dash?: string }> = ({
  d, p = 1, w = 2.5, color = C.gold, o = 1, fill = "none", glow = true, cap = "round", dash,
}) =>
  p <= 0 || o <= 0 ? null : (
    <path d={d} pathLength={1} fill={fill} stroke={color} strokeWidth={w} strokeLinecap={cap} strokeLinejoin="round" opacity={o}
      strokeDasharray={dash ?? (p < 1 ? "1 1" : undefined)} strokeDashoffset={dash ? undefined : p < 1 ? 1 - easeOut(p) : undefined} filter={glow ? "url(#g10)" : undefined} />
  );

/** 大字：一个字一个字落下（模糊 + 缩放，间隔 0.05 秒），字后面垫一层暗底 */
export const Big: React.FC<{ text: string; t: number; at: number; y: number; x?: number; size?: number; color?: string; out?: number; gap?: number; patch?: number; font?: string; spacing?: number; weight?: number }> = ({
  text, t, at, y, x = 960, size = 120, color = C.ivory, out = 1e9, gap = 0.05, patch = 0.55, font = FONT_KAI, spacing = 0.08, weight = 400,
}) => {
  const lines = text.split("\n");
  const oOut = 1 - clamp((t - out) / 0.45);
  if (t < at || oOut <= 0) return null;
  let idx = 0;
  const pk = clamp((t - at) / 0.4) * oOut;
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: "translate(-50%,0)", opacity: oOut }}>
      {patch > 0 && <div style={{ position: "absolute", left: "50%", top: "50%", width: size * Math.max(...lines.map((l) => l.length)) * 1.4 + 200, height: size * lines.length * 1.4 + 160, transform: "translate(-50%,-50%)",
        background: `radial-gradient(ellipse 50% 50% at 50% 50%, rgba(5,4,4,${patch * pk}) 0%, rgba(5,4,4,${patch * 0.6 * pk}) 45%, rgba(5,4,4,0) 75%)` }} />}
      {lines.map((ln, li) => (
        <div key={li} style={{ position: "relative", whiteSpace: "pre", textAlign: "center", fontFamily: font, fontWeight: weight, fontSize: size, lineHeight: 1.3, letterSpacing: `${spacing}em`, color }}>
          {[...ln].map((ch, ci) => {
            const k = clamp((t - at - (idx++) * gap) / 0.35);
            const e = easeOut(k);
            return <span key={ci} style={{ display: "inline-block", opacity: e, transform: `translateY(${(1 - e) * -size * 0.22}px) scale(${1.25 - 0.25 * e})`, filter: `blur(${(1 - e) * 8}px)`,
              textShadow: "0 0 28px rgba(5,4,4,0.8), 0 0 60px rgba(230,200,140,0.12)" }}>{ch}</span>;
          })}
        </div>
      ))}
    </div>
  );
};

/** 画面小字（吐槽）：象牙色细字 + 金色左括号线 */
export const Aside: React.FC<{ text: string; x: number; y: number; t: number; at: number; out?: number; size?: number }> = ({ text, x, y, t, at, out = 1e9, size = 32 }) => {
  const o = ease(t, at, at + 0.4) * (1 - ease(t, out, out + 0.4));
  if (o <= 0) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y, opacity: o, transform: `translateY(${(1 - o) * 10}px)`, fontFamily: FONT_NOTE, fontSize: size, letterSpacing: 2, color: ia(0.86), whiteSpace: "pre",
      textShadow: "0 1px 12px rgba(0,0,0,0.85)", padding: "6px 16px", borderLeft: `2px solid ${ga(0.7)}`, background: "linear-gradient(90deg, rgba(5,4,4,0.55), rgba(5,4,4,0))" }}>{text}</div>
  );
};

// ───────── 物件（全部细线） ─────────

/** 一扇门（正面看）：门框 + 门板绕左边铰链转；open 0=关上 1=开到 70° */
export const Door: React.FC<{ x: number; y: number; w?: number; h?: number; open: number; crack?: number; o?: number; shake?: number }> = ({ x, y, w = 300, h = 560, open, crack = 0, o = 1, shake = 0 }) => {
  const ang = 72 * clamp(open);
  const cos = Math.cos((ang * Math.PI) / 180);
  const pw = w * cos; // 门板投影宽
  const dz = w * Math.sin((ang * Math.PI) / 180) * 0.16; // 透视：门板外沿变高一点
  const sx = shake * Math.sin(shake * 60) * 6;
  const L = x - w / 2 + sx, T = y - h / 2;
  return (
    <Svg o={o}>
      {/* 门里的光 */}
      <path d={`M ${L} ${T} L ${L + w} ${T} L ${L + w} ${T + h} L ${L} ${T + h} Z`} fill={`rgba(255,226,170,${0.06 + 0.4 * clamp(open) + 0.5 * crack})`} filter="url(#g10s)" />
      {crack > 0 && <rect x={L + w - 6} y={T} width={6 + 8 * crack} height={h} fill={`rgba(255,236,196,${crack})`} filter="url(#g10s)" />}
      {/* 门框 */}
      <Ln d={`M ${L - 18} ${T + h + 6} L ${L - 18} ${T - 18} L ${L + w + 18} ${T - 18} L ${L + w + 18} ${T + h + 6}`} w={3} />
      {/* 门板 */}
      <path d={`M ${L} ${T} L ${L + pw} ${T - dz} L ${L + pw} ${T + h + dz} L ${L} ${T + h} Z`} fill="rgba(18,14,10,0.96)" stroke={C.gold} strokeWidth={2.5} filter="url(#g10)" />
      <path d={`M ${L + pw * 0.12} ${T + h * 0.08} L ${L + pw * 0.88} ${T + h * 0.08 - dz * 0.8} L ${L + pw * 0.88} ${T + h * 0.45 - dz * 0.3} L ${L + pw * 0.12} ${T + h * 0.45} Z`} fill="none" stroke={ga(0.45)} strokeWidth={1.5} />
      <path d={`M ${L + pw * 0.12} ${T + h * 0.53} L ${L + pw * 0.88} ${T + h * 0.53 + dz * 0.1} L ${L + pw * 0.88} ${T + h * 0.92 + dz * 0.8} L ${L + pw * 0.12} ${T + h * 0.92} Z`} fill="none" stroke={ga(0.45)} strokeWidth={1.5} />
      <circle cx={L + pw * 0.86} cy={T + h * 0.5} r={7} fill={C.goldHi} filter="url(#g10)" />
      {/* 地面 */}
      <Ln d={`M ${x - 520} ${T + h + 6} L ${x + 520} ${T + h + 6}`} w={1.5} color={ga(0.35)} glow={false} />
    </Svg>
  );
};

/** 对话气泡（细线），tail 朝左下 */
export const bubblePath = (x: number, y: number, w: number, h: number) => {
  const r = h / 2;
  return `M ${x - w / 2 + r} ${y - h / 2} L ${x + w / 2 - r} ${y - h / 2} A ${r} ${r} 0 0 1 ${x + w / 2 - r} ${y + h / 2} L ${x - w / 2 + r * 1.4} ${y + h / 2} L ${x - w / 2 + r * 0.2} ${y + h / 2 + r * 0.7} L ${x - w / 2 + r * 0.8} ${y + h / 2} A ${r} ${r} 0 0 1 ${x - w / 2 + r} ${y - h / 2} Z`;
};

/** 一只伸出去的手（侧面细线）：手腕在 (x,y)，朝 ang 度方向，open 0 握 1 张 */
export const Hand: React.FC<{ x: number; y: number; ang?: number; s?: number; open?: number; o?: number; arm?: number; color?: string }> = ({ x, y, ang = 0, s = 1, open = 1, o = 1, arm = 260, color = C.gold }) => {
  if (o <= 0) return null;
  const f = (len: number, base: number, spread: number) => {
    const a = (spread * open * Math.PI) / 180;
    const cx = 70 + len * Math.cos(a), cy = base + len * Math.sin(a);
    return `M 62 ${base} Q ${62 + len * 0.6 * Math.cos(a * 0.5)} ${base + len * 0.5 * Math.sin(a * 0.5) - 6} ${cx} ${cy}`;
  };
  return (
    <g transform={`translate(${x} ${y}) rotate(${ang}) scale(${s})`} opacity={o} filter="url(#g10)" fill="none" stroke={color} strokeWidth={2.6 / s} strokeLinecap="round">
      <path d={`M ${-arm} -16 L 0 -18 M ${-arm} 18 L 0 20`} />
      <path d="M 0 -18 C 24 -30 52 -26 64 -16 L 64 18 C 50 30 20 30 0 20" />
      <path d={f(40, -13, -10)} />
      <path d={f(46, -3, -3)} />
      <path d={f(43, 7, 4)} />
      <path d={f(34, 16, 10)} />
      <path d={`M 18 -22 Q ${30 + 20 * open} ${-48 - 10 * open} ${44 + 18 * open} ${-52 - 8 * open}`} />
    </g>
  );
};

/** 一个人的上半身剪影（细线），面向右；mouth 张嘴 0→1 */
export const Bust: React.FC<{ x: number; y: number; s?: number; o?: number; mouth?: number; flush?: number; color?: string; flip?: boolean }> = ({ x, y, s = 1, o = 1, mouth = 0, flush = 0, color = C.gold, flip = false }) =>
  o <= 0 ? null : (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`} opacity={o}>
      {flush > 0 && <ellipse cx={34} cy={-128} rx={46} ry={34} fill={wa(0.5 * flush)} filter="url(#g10s)" />}
      <path filter="url(#g10)" fill="rgba(10,8,6,0.85)" stroke={color} strokeWidth={2.6 / s} strokeLinejoin="round" strokeLinecap="round"
        d={`M -70 -175 C -78 -240 -30 -280 10 -278 C 52 -276 82 -244 80 -198 C 80 -184 86 -176 96 -160 C 100 -152 92 -148 86 -147
            L ${88 + 6 * mouth} ${-136 + 4 * mouth} L 80 ${-128 + 12 * mouth} C 82 -116 80 -104 66 -102 C 54 -100 46 -98 44 -84
            L 46 -62 C 110 -50 150 -20 160 40 L -170 40 C -160 -20 -120 -50 -66 -62 L -60 -100 C -72 -120 -72 -150 -70 -175 Z`} />
      {/* 眼 */}
      <path d="M 52 -196 L 66 -194" stroke={color} strokeWidth={2.4 / s} strokeLinecap="round" fill="none" />
    </g>
  );

/** 一口锅（细线）：lid 盖子抬起 0→1，tilt 盖子转动角度 */
export const Pot: React.FC<{ x: number; y: number; lid?: number; tilt?: number; o?: number; heat?: number; t: number }> = ({ x, y, lid = 0, tilt = 0, o = 1, heat = 0, t }) => {
  if (o <= 0) return null;
  const ly = -lid * 220, rot = tilt;
  return (
    <g transform={`translate(${x} ${y})`} opacity={o}>
      {/* 火 */}
      {[...Array(7)].map((_, i) => {
        const fx = -150 + i * 50, h = (30 + 26 * Math.abs(Math.sin(t * 9 + i * 1.7))) * heat;
        return h > 1 ? <path key={i} d={`M ${fx - 12} 170 Q ${fx} ${170 - h * 1.6} ${fx + 12} 170`} fill={wa(0.25)} stroke={wa(0.85)} strokeWidth={2} filter="url(#g10)" /> : null;
      })}
      <path d="M -230 160 L 230 160" stroke={ga(0.5)} strokeWidth={2} />
      <path d="M -200 -10 L -200 120 C -200 150 -170 160 -140 160 L 140 160 C 170 160 200 150 200 120 L 200 -10 Z" fill="rgba(14,11,8,0.95)" stroke={C.gold} strokeWidth={2.6} filter="url(#g10)" />
      <path d="M -200 20 L -250 20 M 200 20 L 250 20" stroke={C.gold} strokeWidth={6} strokeLinecap="round" filter="url(#g10)" />
      <path d="M -170 60 Q 0 75 170 60" stroke={ga(0.25)} strokeWidth={1.5} fill="none" />
      <g transform={`translate(0 ${ly}) rotate(${rot} 0 -10)`}>
        <path d="M -214 -10 Q 0 -70 214 -10 Z" fill="rgba(14,11,8,0.95)" stroke={C.gold} strokeWidth={2.6} filter="url(#g10)" />
        <path d="M -20 -52 Q 0 -78 20 -52" stroke={C.gold} strokeWidth={3} fill="none" filter="url(#g10)" />
      </g>
    </g>
  );
};

/** 一缕蒸汽（S 形），k 0→1 上升 */
export const steamPath = (x: number, y: number, h: number, ph: number) => {
  const pts: string[] = [];
  for (let i = 0; i <= 20; i++) {
    const u = i / 20;
    pts.push(`${(x + Math.sin(u * 6 + ph) * 18 * (0.3 + u)).toFixed(1)},${(y - u * h).toFixed(1)}`);
  }
  return "M " + pts.join(" L ");
};

/** 小铃铛（警报）：ring 晃动幅度 */
export const Bell: React.FC<{ x: number; y: number; s?: number; ring?: number; t: number; o?: number; color?: string }> = ({ x, y, s = 1, ring = 0, t, o = 1, color = C.gold }) => {
  if (o <= 0) return null;
  const a = ring * 18 * Math.sin(t * 28);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={o}>
      {ring > 0 && [0, 1, 2].map((i) => {
        const r = 70 + ((t * 120 + i * 40) % 120);
        return <circle key={i} cx={0} cy={-10} r={r} fill="none" stroke={wa(ring * 0.5 * (1 - (r - 70) / 120))} strokeWidth={2} />;
      })}
      <g transform={`rotate(${a} 0 -62)`} filter="url(#g10)">
        <path d="M -46 30 C -46 -20 -38 -52 0 -56 C 38 -52 46 -20 46 30 L 56 40 L -56 40 Z" fill="rgba(14,11,8,0.95)" stroke={ring > 0.3 ? C.warn : color} strokeWidth={2.6 / s} />
        <circle cx={0} cy={-62} r={7} fill="none" stroke={color} strokeWidth={2.4 / s} />
        <circle cx={a * 0.6} cy={48} r={10} fill={ring > 0.3 ? C.warn : color} />
      </g>
    </g>
  );
};

/** 一卷胶片（金线），格子里画代码小图；offset 左移像素 */
export const Strip: React.FC<{ x: number; y: number; fw?: number; n: number; offset?: number; o?: number; cell: (i: number, w: number, h: number) => React.ReactNode; cellLight?: (i: number) => number }> = ({
  x, y, fw = 300, n, offset = 0, o = 1, cell, cellLight = () => 0,
}) => {
  if (o <= 0) return null;
  const fh = fw * 0.75, gap = fw * 0.08, rail = fw * 0.17, H = fh + 2 * rail, W = n * (fw + gap) + gap;
  const holes = Math.floor(W / (fw * 0.12));
  return (
    <g transform={`translate(${x - offset} ${y - H / 2})`} opacity={o}>
      <rect x={0} y={0} width={W} height={H} rx={4} fill="rgba(20,15,10,0.94)" stroke={ga(0.6)} strokeWidth={1.6} />
      {[...Array(holes)].map((_, i) => [rail * 0.32, H - rail * 0.68].map((hy) => (
        <rect key={`${i}-${hy}`} x={fw * 0.04 + i * fw * 0.12} y={hy} width={fw * 0.055} height={rail * 0.36} rx={2} fill={ga(0.35)} />
      )))}
      {[...Array(n)].map((_, i) => {
        const cx = gap + i * (fw + gap), lit = clamp(cellLight(i));
        return (
          <g key={i} transform={`translate(${cx} ${rail})`}>
            <rect x={0} y={0} width={fw} height={fh} fill={`rgba(${30 + 40 * lit},${24 + 32 * lit},${16 + 18 * lit},1)`} stroke={lit > 0 ? ga(0.5 + 0.5 * lit) : ga(0.35)} strokeWidth={lit > 0 ? 2.5 : 1.2} filter={lit > 0.2 ? "url(#g10)" : undefined} />
            <svg x={0} y={0} width={fw} height={fh} viewBox={`0 0 ${fw} ${fh}`} overflow="hidden">{cell(i, fw, fh)}</svg>
          </g>
        );
      })}
    </g>
  );
};

/** 胶片卷轴（侧面一个圆盘，带辐条），spin 角度 */
export const Reel: React.FC<{ x: number; y: number; r?: number; spin: number; o?: number }> = ({ x, y, r = 120, spin, o = 1 }) =>
  o <= 0 ? null : (
    <g transform={`translate(${x} ${y}) rotate(${spin})`} opacity={o} filter="url(#g10)">
      <circle r={r} fill="rgba(16,12,9,0.95)" stroke={C.gold} strokeWidth={2.6} />
      <circle r={r * 0.82} fill="none" stroke={ga(0.3)} strokeWidth={10} />
      <circle r={r * 0.2} fill="none" stroke={C.gold} strokeWidth={2.4} />
      {[0, 120, 240].map((a) => (
        <path key={a} transform={`rotate(${a})`} d={`M ${-r * 0.16} ${-r * 0.3} L ${-r * 0.3} ${-r * 0.66} A ${r * 0.7} ${r * 0.7} 0 0 1 ${r * 0.3} ${-r * 0.66} L ${r * 0.16} ${-r * 0.3} Z`} fill="none" stroke={C.gold} strokeWidth={2} />
      ))}
    </g>
  );

/** 麦克风（细线） */
export const Mic: React.FC<{ x: number; y: number; s?: number; rot?: number; o?: number; hot?: number }> = ({ x, y, s = 1, rot = 0, o = 1, hot = 0 }) =>
  o <= 0 ? null : (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} opacity={o} filter="url(#g10)">
      {hot > 0 && <circle cx={0} cy={-70} r={90} fill={wa(0.18 * hot)} filter="url(#g10s)" />}
      <rect x={-40} y={-140} width={80} height={130} rx={40} fill="rgba(16,12,9,0.95)" stroke={hot > 0.5 ? C.warn : C.gold} strokeWidth={2.6 / s} />
      {[-110, -90, -70, -50].map((yy) => <path key={yy} d={`M -30 ${yy} L 30 ${yy}`} stroke={ga(0.4)} strokeWidth={1.5} />)}
      <path d="M -62 -70 C -62 0 62 0 62 -70" fill="none" stroke={C.gold} strokeWidth={2.6 / s} />
      <path d="M 0 -8 L 0 70 M -44 70 L 44 70" stroke={C.gold} strokeWidth={2.6 / s} strokeLinecap="round" />
    </g>
  );

/** 印章（侧面细线）：pressed 0 抬起 1 按下 */
export const Seal: React.FC<{ x: number; y: number; s?: number; lift?: number; o?: number; color?: string }> = ({ x, y, s = 1, lift = 0, o = 1, color = C.gold }) =>
  o <= 0 ? null : (
    <g transform={`translate(${x} ${y - lift * 90}) scale(${s})`} opacity={o} filter="url(#g10)" fill="rgba(16,12,9,0.95)" stroke={color} strokeWidth={2.6 / s}>
      <path d="M -50 0 L 50 0 L 44 -40 L -44 -40 Z" />
      <path d="M -18 -40 L -14 -100 L 14 -100 L 18 -40" />
      <circle cx={0} cy={-122} r={26} />
    </g>
  );

/** 信封（细线）：flap 0 封 1 开；seal 火漆亮度 */
export const Envelope: React.FC<{ x: number; y: number; w?: number; flap?: number; o?: number; seal?: number; rot?: number; glow?: number }> = ({ x, y, w = 360, flap = 0, o = 1, seal = 1, rot = 0, glow = 0 }) => {
  if (o <= 0) return null;
  const h = w * 0.62, L = -w / 2, T = -h / 2;
  const fy = T + h * 0.55 * (1 - 2 * clamp(flap)); // 盖子尖：往下 → 往上翻
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`} opacity={o}>
      {glow > 0 && <rect x={L - 6} y={T - 6} width={w + 12} height={h + 12} rx={12} fill={`rgba(255,226,170,${0.05 * glow})`} filter="url(#g10s)" />}
      <rect x={L} y={T} width={w} height={h} rx={6} fill="rgba(20,16,11,0.96)" stroke={C.gold} strokeWidth={2.6} filter="url(#g10)" />
      <path d={`M ${L} ${T + h} L 0 ${T + h * 0.42} L ${-L} ${T + h}`} fill="none" stroke={ga(0.5)} strokeWidth={1.6} />
      <path d={`M ${L} ${T} L 0 ${fy} L ${-L} ${T}`} fill="rgba(24,19,13,0.96)" stroke={C.gold} strokeWidth={2.6} filter="url(#g10)" />
      {seal > 0 && flap < 0.2 && <g opacity={seal * (1 - flap * 5)}><circle cx={0} cy={fy - 4} r={w * 0.06} fill="#b2452f" stroke={C.goldHi} strokeWidth={1.5} filter="url(#g10)" /><circle cx={0} cy={fy - 4} r={w * 0.035} fill="none" stroke="rgba(255,210,180,0.6)" strokeWidth={1.4} /></g>}
    </g>
  );
};

/** 大脑侧面线描（面朝右），cx,cy 中心，s 缩放 */
export const BRAIN = {
  outline: "M -250 40 C -280 -60 -230 -170 -120 -200 C -40 -240 80 -230 150 -180 C 230 -130 270 -50 250 20 C 240 60 210 80 180 84 C 170 110 140 120 110 110 L 40 104 C 0 120 -60 120 -100 104 C -170 110 -230 90 -250 40 Z",
  folds: [
    "M -180 -120 C -140 -80 -100 -140 -60 -100 C -20 -60 20 -130 60 -90",
    "M -210 -20 C -170 -50 -130 10 -90 -20 C -50 -50 -10 10 30 -30 C 70 -70 110 -10 150 -50",
    "M -150 60 C -110 30 -70 80 -30 50",
    "M 40 -170 C 50 -130 90 -150 100 -110 C 110 -70 160 -90 180 -60",
    "M 120 20 C 150 0 180 30 210 0",
  ],
  cerebellum: "M -170 104 C -200 130 -160 170 -110 160 C -80 154 -70 130 -90 110",
  stem: "M -40 112 C -36 150 -30 190 -24 230 M 0 110 C 0 150 4 190 10 230",
};
export const Brain: React.FC<{ x: number; y: number; s?: number; p?: number; o?: number; vm?: number; amy?: number; amyDim?: number }> = ({ x, y, s = 1, p = 1, o = 1, vm = 0, amy = 0, amyDim = 0 }) =>
  o <= 0 ? null : (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={o}>
      <path d={BRAIN.outline} fill="rgba(16,12,9,0.6)" stroke="none" />
      {vm > 0 && <ellipse cx={200} cy={50} rx={58} ry={34} fill={`rgba(0,0,0,${0.7 * vm})`} stroke={ga(0.6 * vm)} strokeDasharray="4 6" strokeWidth={2 / s} />}
      {amy > 0 && <circle cx={60} cy={56} r={16 + 10 * amy * (1 - amyDim)} fill={wa(amy * (1 - 0.8 * amyDim))} filter="url(#g10s)" />}
      <Ln d={BRAIN.outline} p={p} w={2.8 / s} />
      {BRAIN.folds.map((d, i) => <Ln key={i} d={d} p={clamp(p * 1.4 - 0.2 - i * 0.05)} w={1.8 / s} color={ga(0.6)} />)}
      <Ln d={BRAIN.cerebellum} p={clamp(p * 1.3 - 0.3)} w={2 / s} color={ga(0.7)} />
      <Ln d={BRAIN.stem} p={clamp(p * 1.3 - 0.3)} w={2 / s} color={ga(0.7)} />
    </g>
  );

/** 杯子（咖啡） */
export const Cup: React.FC<{ x: number; y: number; s?: number; t: number; o?: number }> = ({ x, y, s = 1, t, o = 1 }) =>
  o <= 0 ? null : (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={o} fill="none" stroke={C.gold} strokeWidth={2.4 / s} strokeLinecap="round" filter="url(#g10)">
      <path d="M -40 -30 L -34 40 C -32 52 32 52 34 40 L 40 -30 Z" fill="rgba(16,12,9,0.9)" />
      <path d="M 40 -14 C 66 -14 66 22 36 22" />
      <path d="M -60 52 L 60 52" />
      {[-14, 4, 22].map((dx, i) => <path key={i} d={steamPath(dx - 4, -44, 50, t * 3 + i * 2)} stroke={ga(0.55)} strokeWidth={1.6 / s} />)}
    </g>
  );

/** 简笔脸（正面）：mood angry / scared / love */
export const Face: React.FC<{ x: number; y: number; s?: number; mood: "angry" | "scared" | "love"; o?: number; t: number }> = ({ x, y, s = 1, mood, o = 1, t }) => {
  if (o <= 0) return null;
  const st = { fill: "none", stroke: C.gold, strokeWidth: 2.4 / s, strokeLinecap: "round" as const };
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={o} filter="url(#g10)">
      <circle r={52} {...st} fill="rgba(16,12,9,0.9)" />
      {mood === "angry" && <>
        <path d="M -30 -22 L -10 -12 M 30 -22 L 10 -12" {...st} stroke={C.warn} />
        <circle cx={-18} cy={-2} r={3.5} fill={C.gold} /><circle cx={18} cy={-2} r={3.5} fill={C.gold} />
        <path d="M -16 28 Q 0 18 16 28" {...st} />
      </>}
      {mood === "scared" && <>
        <path d="M -30 -24 Q -20 -32 -8 -26 M 30 -24 Q 20 -32 8 -26" {...st} />
        <circle cx={-18} cy={-6} r={7} {...st} /><circle cx={18} cy={-6} r={7} {...st} />
        <ellipse cx={0} cy={26} rx={8} ry={11} {...st} />
        <path d={`M 56 -20 q 6 ${10 + 2 * Math.sin(t * 6)} 0 18`} {...st} stroke={ga(0.6)} />
      </>}
      {mood === "love" && <>
        <path d="M -26 -6 Q -18 -14 -10 -6 M 26 -6 Q 18 -14 10 -6" {...st} />
        <path d="M -14 22 Q 0 34 14 22" {...st} />
        <ellipse cx={-30} cy={12} rx={9} ry={5} fill={wa(0.45)} /><ellipse cx={30} cy={12} rx={9} ry={5} fill={wa(0.45)} />
        <path transform={`translate(0 ${-84 - 6 * Math.sin(t * 3)}) scale(${1 + 0.08 * Math.sin(t * 8)})`} d="M 0 10 C -24 -8 -14 -28 0 -16 C 14 -28 24 -8 0 10 Z" fill={wa(0.7)} stroke={C.warn} strokeWidth={1.6 / s} />
      </>}
    </g>
  );
};

/** 心电线（加速 / 变红） */
export const Ecg: React.FC<{ x0: number; x1: number; y: number; amp?: number; period?: number; t: number; speed?: number; hot?: number; o?: number; p?: number }> = ({ x0, x1, y, amp = 60, period = 260, t, speed = 140, hot = 0, o = 1, p = 1 }) =>
  o <= 0 ? null : (
    <g opacity={o}>
      <path d={pulsePathLocal(x0, x0 + (x1 - x0) * clamp(p), y, amp, period, t * speed)} fill="none" stroke={hot > 0 ? `rgb(${lerp(230, 224, hot)},${lerp(200, 100, hot)},${lerp(140, 76, hot)})` : C.gold} strokeWidth={3} strokeLinejoin="round" filter="url(#g10)" />
    </g>
  );
// 本地拷贝，避免循环引用时的 undefined
const pulsePathLocal = (x0: number, x1: number, y: number, amp: number, period: number, phase = 0) => {
  const pts: string[] = [];
  for (let x = x0; x <= x1; x += 4) {
    const u = ((((x - x0 + phase) % period) + period) % period) / period;
    let v = 0;
    if (u > 0.4 && u < 0.44) v = -0.15 * Math.sin(((u - 0.4) / 0.04) * Math.PI);
    else if (u > 0.47 && u < 0.5) v = 0.25 * ((u - 0.47) / 0.03);
    else if (u >= 0.5 && u < 0.53) v = 0.25 - 1.25 * ((u - 0.5) / 0.03);
    else if (u >= 0.53 && u < 0.56) v = -1.0 + 1.3 * ((u - 0.53) / 0.03);
    else if (u >= 0.56 && u < 0.58) v = 0.3 - 0.3 * ((u - 0.56) / 0.02);
    else if (u > 0.66 && u < 0.76) v = -0.22 * Math.sin(((u - 0.66) / 0.1) * Math.PI);
    pts.push(`${x},${(y + v * amp).toFixed(1)}`);
  }
  return pts.length ? "M " + pts.join(" L ") : "";
};

/** 屏幕上的字幕条（迹给心跳配的“字幕”）：打字机 */
export const Caption: React.FC<{ text: string; x: number; y: number; t: number; at: number; size?: number; color?: string; o?: number; box?: boolean; per?: number }> = ({ text, x, y, t, at, size = 64, color = C.ivory, o = 1, box = true, per = 0.12 }) => {
  if (t < at || o <= 0) return null;
  const n = Math.min(text.length, Math.floor((t - at) / per) + 1);
  const cur = n < text.length || Math.floor(t * 2.5) % 2 === 0;
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: "translate(-50%,-50%)", opacity: o, fontFamily: FONT_KAI, fontSize: size, letterSpacing: "0.12em", color, whiteSpace: "pre",
      padding: box ? `${size * 0.12}px ${size * 0.45}px` : 0, background: box ? "rgba(5,4,4,0.7)" : undefined, border: box ? `1px solid ${ga(0.45)}` : undefined, borderRadius: 6, textShadow: "0 0 20px rgba(0,0,0,0.8)" }}>
      {text.slice(0, n)}<span style={{ opacity: cur && n <= text.length ? 0.8 : 0, color: C.gold }}>▏</span>
    </div>
  );
};

/** 一把椅子（正面细线） */
export const Chair: React.FC<{ x: number; y: number; s?: number; o?: number; lit?: number }> = ({ x, y, s = 1, o = 1, lit = 0 }) =>
  o <= 0 ? null : (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={o} fill="none" stroke={lit > 0 ? `rgba(243,225,182,${0.6 + 0.4 * lit})` : C.gold} strokeWidth={2.4 / s} strokeLinecap="round" filter="url(#g10)">
      <path d="M -60 -160 L -60 40 M 60 -160 L 60 40 M -60 -160 Q 0 -184 60 -160 M -60 -60 L 60 -60" />
      <path d="M -74 -10 L 74 -10 M -70 -10 L -76 90 M 70 -10 L 76 90" />
    </g>
  );

/** 日历（一页），页上写一个字 */
export const CalPage: React.FC<{ x: number; y: number; w?: number; label: string; o?: number; flip?: number; sub?: string }> = ({ x, y, w = 360, label, o = 1, flip = 0, sub }) => {
  if (o <= 0) return null;
  const h = w * 1.05;
  const sc = Math.cos(clamp(flip) * Math.PI * 0.5); // 绕上边翻过去
  return (
    <div style={{ position: "absolute", left: x - w / 2, top: y - h / 2, width: w, height: h, opacity: o, transform: `perspective(1400px) rotateX(${clamp(flip) * 88}deg)`, transformOrigin: "50% 0%" }}>
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, #1d1710, #120e0a)", border: `2px solid ${ga(0.85)}`, borderRadius: 10, boxShadow: `0 0 24px ${ga(0.25)}, 0 20px 40px rgba(0,0,0,0.6)` }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: h * 0.2, background: "rgba(224,100,76,0.82)", borderRadius: "10px 10px 0 0" }} />
      {[0.25, 0.75].map((px) => <div key={px} style={{ position: "absolute", left: w * px - 8, top: -14, width: 16, height: 30, borderRadius: 8, border: `2px solid ${C.gold}`, background: C.bg1 }} />)}
      <div style={{ position: "absolute", left: 0, right: 0, top: h * 0.3, textAlign: "center", fontFamily: FONT_KAI, fontSize: w * 0.3, color: C.ivory, letterSpacing: "0.1em", opacity: sc > 0.2 ? 1 : 0 }}>{label}</div>
      {sub && <div style={{ position: "absolute", left: 0, right: 0, top: h * 0.72, textAlign: "center", fontFamily: FONT_NOTE, fontSize: w * 0.07, color: C.muted, letterSpacing: "0.2em" }}>{sub}</div>}
    </div>
  );
};

export { easeOut as eo };
