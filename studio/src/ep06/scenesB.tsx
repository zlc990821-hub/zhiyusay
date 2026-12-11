// EP06 镜头 S14–S34（第二条“宇宙在算” → 结尾）。分镜：episodes/EP06_计算/SHOTLIST.md
import React from "react";
import { AbsoluteFill, Img } from "remotion";
import { clamp, easeInOut, easeOut, fade, rng } from "../components/anim";
import { Stamp } from "../ep05/fx";
import { Aside6, Cam, Cut6, FONT_EN, FONT_KAI, Ledger, P6, Plate6, Say, Sky, Src, between } from "./kit";
import { Doubling, Num, pow2, sup } from "./sims";
import { ROWS, ledgerShot } from "./scenesA";
import { T } from "./timing";

type S = React.FC<{ t: number }>;

// ───────── S14 石头落地、光穿过玻璃：按规则把这一刻变成下一刻 ─────────
const STONE = { x: 600, y0: 210, g: 520 }; // 频闪：每帧间隔 Δt，y = y0 + g·(iΔt)²
export const S14: S = ({ t }) => {
  const N = 9, dt = 0.1;
  const shown = (t - T.stone - 0.2) / 0.22;
  // 光线：从左上射入玻璃，n = 1.5，入射 50° → 折射 30.7°，出射后与入射平行
  const G = { x0: 1120, x1: 1500, y0: 470, y1: 680 };
  const ang = (50 * Math.PI) / 180, angR = Math.asin(Math.sin(ang) / 1.5);
  const hit = { x: 1250, y: G.y0 };
  const p0 = { x: hit.x - Math.tan(ang) * (hit.y - 270), y: 270 };
  const p2 = { x: hit.x + Math.tan(angR) * (G.y1 - G.y0), y: G.y1 };
  const p3 = { x: p2.x + Math.tan(ang) * 240, y: G.y1 + 240 };
  const L = (a: { x: number; y: number }, b: { x: number; y: number }, k: number) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });
  const ray = between(t, T.stone + 1.4, T.stone + 2.8) * 3;
  const seg = (i: number) => clamp(ray - i);
  const e1 = L(p0, hit, seg(0)), e2 = L(hit, p2, seg(1)), e3 = L(p2, p3, seg(2));
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 40%, #1b1f28 0%, #07080c 80%)" }}>
      {Array.from({ length: N }, (_, i) => {
        const o = clamp(shown - i);
        if (o <= 0) return null;
        const y = STONE.y0 + STONE.g * (i * dt) ** 2 * 9;
        const latest = i === Math.min(N - 1, Math.floor(shown));
        return (
          <React.Fragment key={i}>
            <div style={{ position: "absolute", left: STONE.x - 34, top: y - 26, width: 68, height: 52, borderRadius: "48% 52% 45% 55%", background: "radial-gradient(circle at 35% 30%, #b9b3aa 0%, #6e685f 60%, #3a3630 100%)", opacity: o * (latest ? 1 : 0.42), boxShadow: latest ? "0 0 18px rgba(255,240,210,0.25)" : undefined }} />
            <div style={{ position: "absolute", left: STONE.x + 60, top: y - 16, fontFamily: FONT_EN, fontSize: 26, color: "rgba(255,236,200,0.55)", opacity: o }}>{i + 1}</div>
          </React.Fragment>
        );
      })}
      <div style={{ position: "absolute", left: G.x0, top: G.y0, width: G.x1 - G.x0, height: G.y1 - G.y0, background: "linear-gradient(135deg, rgba(200,230,255,0.16), rgba(200,230,255,0.05))", border: "1.5px solid rgba(220,240,255,0.55)", boxShadow: "inset 0 0 40px rgba(180,220,255,0.12)", opacity: easeOut(between(t, T.stone + 0.9, T.stone + 1.5)) }} />
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        {[[p0, e1, 0], [hit, e2, 1], [p2, e3, 2]].map(([a, b, i], k) => seg(i as number) > 0 && (
          <g key={k}>
            <line x1={(a as any).x} y1={(a as any).y} x2={(b as any).x} y2={(b as any).y} stroke="rgba(255,220,150,0.35)" strokeWidth={12} style={{ filter: "blur(5px)" }} />
            <line x1={(a as any).x} y1={(a as any).y} x2={(b as any).x} y2={(b as any).y} stroke="rgba(255,244,220,0.95)" strokeWidth={2.5} />
          </g>
        ))}
      </svg>
      <Say text="这一刻  →  下一刻" y={100} size={46} o={fade(t, T.rule + 0.3, T.lloyd, 0.5, 0.3)} />
      <Say text="＝ 计算？" y={178} size={40} color="rgba(255,226,170,0.9)" o={fade(t, T.compute + 0.6, T.lloyd, 0.5, 0.3)} />
    </AbsoluteFill>
  );
};

// ───────── S15 劳埃德的账：10¹²⁰ 次运算 ─────────
export const S15: S = ({ t }) => (
  <AbsoluteFill style={{ background: "#fbfaf8" }}>
    <Plate6 src="plate_L128.jpg" t={t} t0={T.lloyd} t1={T.wheeler + 1} zoom={[1.0, 1.07]} ox={1150} oy={540} pan={[180, 0]} />
    <div style={{ position: "absolute", left: 250, top: 330, fontFamily: FONT_EN, fontSize: 210, color: "#231c14", opacity: fade(t, T.ops + 0.4, T.wheeler, 0.6, 0.3), letterSpacing: 4 }}>
      10<span style={{ fontSize: 110, verticalAlign: "super", marginLeft: 6 }}>120</span>
    </div>
    <Say text="次运算" x={262} y={590} size={46} color="rgba(35,28,20,0.85)" o={fade(t, T.ops + 0.8, T.wheeler, 0.6, 0.3)} />
    <Say text="从大爆炸到现在" x={262} y={260} size={34} color="rgba(35,28,20,0.6)" o={fade(t, T.bang + 0.2, T.wheeler, 0.6, 0.3)} />
    <Aside6 text="（而且从不卡顿）" x={262} y={680} o={fade(t, T.ops + 2.2, T.wheeler, 0.3, 0.3)} dark />
    <Src text="Lloyd, Phys. Rev. Lett. 88, 237901（2002）" dark o={fade(t, T.lloyd + 0.5, T.wheeler, 0.5, 0.3)} />
  </AbsoluteFill>
);

// ───────── S16 惠勒：万物源于比特 ─────────
export const S16: S = ({ t }) => {
  const k = between(t, T.wheeler, T.ok2 + 1);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Cam s={1.02 + 0.08 * k} r={-2 + 4 * k} ox={1180} oy={600}>
        <Img src={P6("plate_L154.jpg")} style={{ width: 1920, height: 1080 }} />
      </Cam>
      <Say text="It from bit." y={110} size={76} font={FONT_EN} italic spacing={4} o={fade(t, T.wheeler + 0.6, T.ok2, 0.6, 0.3)} />
      <Say text="万物源于比特" y={210} size={36} color="rgba(255,236,200,0.8)" o={fade(t, T.wheeler + 1.0, T.ok2, 0.6, 0.3)} />
      <Stamp text="猜想" x={1560} y={800} t={t} at={T.guess + 0.2} size={60} color="#c9a76a" rot={-8} o={fade(t, T.guess, T.ok2, 0.1, 0.3)} font={FONT_KAI} />
      <Src text="Wheeler, 1989" o={fade(t, T.wheeler + 0.5, T.ok2, 0.5, 0.3)} />
    </AbsoluteFill>
  );
};

export const S17 = ledgerShot(1.1, 600, 1.14, T.ok2, T.lastEp);

// ───────── S18 月亮：天天被阳光和尘埃“看着” ─────────
const DUST = (() => { const r = rng(55); return Array.from({ length: 26 }, () => ({ a: r() * Math.PI * 2, ph: r(), sp: 0.5 + r() * 0.6 })); })();
export const S18: S = ({ t }) => {
  const R = 330, cx = 960, cy = 500;
  return (
    <AbsoluteFill style={{ background: "#020308" }}>
      <Sky seed={21} n={240} t={t} tint="#050a1a" />
      <Cam s={1 + 0.05 * between(t, T.lastEp, T.feynman + 1)} ox={cx} oy={cy}>
        <div style={{ position: "absolute", left: cx - R * 1.6, top: cy - R * 1.6, width: R * 3.2, height: R * 3.2, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,240,210,0.12), rgba(255,240,210,0) 60%)" }} />
        <Img src={P6("moon_disc.png")} style={{ position: "absolute", left: cx - R, top: cy - R, width: 2 * R, height: 2 * R }} />
        <div style={{ position: "absolute", left: cx - R, top: cy - R, width: 2 * R, height: 2 * R, borderRadius: "50%", background: "radial-gradient(circle at 25% 40%, rgba(255,240,210,0.18) 0%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.55) 100%)" }} />
        {/* 尘埃一颗颗撞上来，撞到就亮一下：每一次都是一次“看” */}
        {DUST.map((d, i) => {
          const ph = ((t - T.lastEp) * d.sp * 0.5 + d.ph) % 1;
          const r0 = R * 2.6, r1 = R * 0.98;
          const rr = r0 + (r1 - r0) * ph;
          const x = cx + Math.cos(d.a) * rr, y = cy + Math.sin(d.a) * rr;
          const flash = ph > 0.92 ? (1 - ph) / 0.08 : 0;
          return (
            <React.Fragment key={i}>
              <div style={{ position: "absolute", left: x - 2, top: y - 2, width: 4, height: 4, borderRadius: "50%", background: "#ffe9c4", opacity: 0.25 + 0.6 * ph }} />
              {flash > 0 && <div style={{ position: "absolute", left: cx + Math.cos(d.a) * r1 - 10, top: cy + Math.sin(d.a) * r1 - 10, width: 20, height: 20, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,240,200,0.95), rgba(255,240,200,0) 70%)", opacity: flash }} />}
            </React.Fragment>
          );
        })}
      </Cam>
      <Aside6 text="（月亮：我被看得够够的）" x={1260} y={180} o={fade(t, T.noSave + 0.2, T.feynman, 0.3, 0.3)} />
      <Src text="月球：NASA LRO / SVS CGI Moon Kit" o={fade(t, T.lastEp + 0.3, T.feynman, 0.5, 0.3)} />
    </AbsoluteFill>
  );
};

// ───────── S19 费曼：每多一个粒子，要记的数翻一倍 ─────────
const nAt = (t: number) => {
  if (t < T.double) return 1;
  if (t < T.three00) return 1 + Math.floor(9 * between(t, T.double + 0.2, T.three00 - 0.2));
  return 10 + Math.floor(290 * Math.pow(between(t, T.three00, T.atoms + 0.4), 2));
};
export const S19: S = ({ t }) => {
  const n = nAt(t);
  const heat = easeInOut(between(t, T.notSave, T.burn));
  const shake = heat > 0.5 ? (heat - 0.5) * 6 : 0;
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 45%, rgb(${20 + 30 * heat},${18 + 4 * heat},${24 - 10 * heat}) 0%, #06060a 80%)` }}>
      <div style={{ position: "absolute", inset: 0, transform: `translate(${Math.sin(t * 61) * shake}px, ${Math.cos(t * 47) * shake}px)` }}>
        <Doubling n={n} heat={heat} x={960} y={470} size={560} />
      </div>
      <Num text={`粒子  ${n}`} x={560} y={300} size={44} align="right" o={fade(t, T.double, T.burn, 0.4, 0.3)} />
      <Num text="要记的数" x={1360} y={300} size={30} o={fade(t, T.double, T.burn, 0.4, 0.3) * 0.7} />
      <Num text={pow2(n)} x={1360} y={350} size={n > 40 ? 52 : n > 20 ? 34 : 44} o={fade(t, T.double, T.burn, 0.4, 0.3)} color={heat > 0.3 ? "rgba(255,170,120,0.98)" : undefined} />
      <Num text={`宇宙里的原子 ≈ 10${sup(80)}`} x={1360} y={440} size={34} color="rgba(190,210,255,0.85)" o={fade(t, T.atoms + 0.4, T.burn, 0.5, 0.3)} />
      <Src text="Feynman, 1981 演讲（1982 年发表）· 示意" o={fade(t, T.feynman + 0.5, T.double + 1, 0.5, 0.3)} />
    </AbsoluteFill>
  );
};

// ───────── S20 全宇宙最烧显卡 ─────────
export const S20: S = ({ t }) => {
  const hot = easeOut(between(t, T.burn, T.burn + 1.2));
  const sh = 3 * hot * (0.5 + 0.5 * Math.sin(t * 9));
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 55%, #2a1408 0%, #07050a 75%)" }}>
      {[0, 1, 2, 3, 4].map((i) => {
        const ph = ((t - T.burn) * 0.35 + i / 5) % 1;
        return <div key={i} style={{ position: "absolute", left: 860 + 120 * Math.sin(i * 1.7 + t * 0.6), top: 380 - ph * 420, width: 260, height: 260, borderRadius: "50%", background: "radial-gradient(circle, rgba(140,130,125,0.35), rgba(140,130,125,0) 70%)", opacity: hot * Math.sin(ph * Math.PI), filter: "blur(18px)" }} />;
      })}
      <div style={{ position: "absolute", inset: 0, transform: `translate(${Math.sin(t * 53) * sh}px, ${Math.cos(t * 41) * sh}px)` }}>
        <div style={{ position: "absolute", left: 960 - 420, top: 500 - 420, width: 840, height: 840, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,120,40,0.45), rgba(255,80,20,0) 65%)", opacity: hot }} />
        <Cut6 src="cut_L201.png" cx={960} by={900} h={780} shadow={0} filter={`brightness(${0.85 + 0.25 * hot}) saturate(${1 + 0.3 * hot}) sepia(${0.25 * hot})`} />
        <div style={{ position: "absolute", left: 960 - 300, top: 420 - 300, width: 600, height: 600, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,150,60,0.75), rgba(255,90,30,0) 60%)", mixBlendMode: "screen", opacity: hot * (0.75 + 0.25 * Math.sin(t * 13)) }} />
      </div>
      <Aside6 text="（显卡：？）" x={1420} y={260} o={fade(t, T.burn + 0.9, T.bad3, 0.3, 0.3)} />
    </AbsoluteFill>
  );
};

export const S21 = ledgerShot(1.1, 720, 1.14, T.bad3, T.fsaid);

// ───────── S22 费曼：大自然不是经典的（布洛赫球） ─────────
export const S22: S = ({ t }) => {
  const R = 250, cx = 960, cy = 520, tilt = 0.28;
  const th = (55 * Math.PI) / 180 + 0.25 * Math.sin(t * 0.7), ph = t * 0.9;
  const vx = R * Math.sin(th) * Math.cos(ph), vy = -R * Math.cos(th) + R * Math.sin(th) * Math.sin(ph) * tilt;
  const o = easeOut(between(t, T.fsaid, T.fsaid + 1));
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, #10182a 0%, #03050b 80%)" }}>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, opacity: o }}>
        <defs><radialGradient id="bloch" cx="38%" cy="35%"><stop offset="0" stopColor="rgba(180,210,255,0.22)" /><stop offset="1" stopColor="rgba(40,60,110,0.05)" /></radialGradient></defs>
        <circle cx={cx} cy={cy} r={R} fill="url(#bloch)" stroke="rgba(200,225,255,0.6)" strokeWidth={1.6} />
        <ellipse cx={cx} cy={cy} rx={R} ry={R * tilt} fill="none" stroke="rgba(200,225,255,0.35)" strokeWidth={1.2} />
        <ellipse cx={cx} cy={cy} rx={R * tilt} ry={R} fill="none" stroke="rgba(200,225,255,0.18)" strokeWidth={1} />
        <line x1={cx} y1={cy - R - 30} x2={cx} y2={cy + R + 30} stroke="rgba(200,225,255,0.3)" strokeWidth={1} strokeDasharray="4 6" />
        <line x1={cx} y1={cy} x2={cx + vx} y2={cy + vy} stroke="rgba(255,226,170,0.35)" strokeWidth={12} style={{ filter: "blur(5px)" }} />
        <line x1={cx} y1={cy} x2={cx + vx} y2={cy + vy} stroke="#ffe2aa" strokeWidth={3} />
        <circle cx={cx + vx} cy={cy + vy} r={9} fill="#fff4dc" />
        <text x={cx + 18} y={cy - R - 14} fill="rgba(220,235,255,0.8)" fontFamily="Cormorant Garamond" fontSize={34}>|0⟩</text>
        <text x={cx + 18} y={cy + R + 40} fill="rgba(220,235,255,0.8)" fontFamily="Cormorant Garamond" fontSize={34}>|1⟩</text>
      </svg>
      <Say text="Nature isn't classical, dammit." y={70} size={52} font={FONT_EN} italic spacing={2} o={fade(t, T.fsaid + 0.5, T.toss, 0.6, 0.3)} />
      <Say text="大自然不是经典的，见鬼。" y={150} size={32} color="rgba(255,236,200,0.8)" o={fade(t, T.fsaid + 0.9, T.toss, 0.6, 0.3)} />
      <Say text="一个量子比特：同时带着“是”和“否”" y={820} size={30} color="rgba(200,225,255,0.75)" spacing={4} o={fade(t, T.qc + 0.3, T.toss, 0.5, 0.3)} />
      <Src text="Feynman, Int. J. Theor. Phys. 21（1982）" o={fade(t, T.fsaid + 0.5, T.qc, 0.5, 0.3)} />
    </AbsoluteFill>
  );
};

// ───────── S23 博斯特罗姆：光柱里的另一个世界 ─────────
export const S23: S = ({ t }) => (
  <AbsoluteFill style={{ background: "#2a3640" }}>
    <Plate6 src="plate_L203.jpg" t={t} t0={T.toss} t1={T.more + 1} zoom={[1.0, 1.22]} ox={930} oy={560} />
    <Src text="Bostrom, 2003 · 牛津（模拟论证）" o={fade(t, T.bostrom + 0.4, T.conscious, 0.5, 0.3)} />
  </AbsoluteFill>
);

// ───────── S24 大楼大衣：你随便是谁（一扇窗亮起） ─────────
export const S24: S = ({ t }) => {
  const k = easeInOut(between(t, T.more, T.three + 1));
  const lit = easeOut(between(t, T.you2 + 0.3, T.you2 + 1.0));
  const strike = easeInOut(between(t, T.didnt + 0.2, T.didnt + 0.8));
  return (
    <AbsoluteFill style={{ background: "#e4e6e6" }}>
      <Cam s={1 + 0.35 * k} ox={1010} oy={560}>
        <Img src={P6("plate_L165.jpg")} style={{ width: 1920, height: 1080 }} />
        <div style={{ position: "absolute", left: 1010 - 60, top: 560 - 60, width: 120, height: 120, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,214,140,0.85), rgba(255,180,90,0) 65%)", mixBlendMode: "screen", opacity: lit }} />
      </Cam>
      <Stamp text="科学证明了？" x={380} y={330} t={t} at={T.proved + 0.5} size={52} color="#b8452e" rot={-5} paper font={FONT_KAI} o={fade(t, T.proved, T.three, 0.1, 0.4)} />
      {strike > 0 && <div style={{ position: "absolute", left: 380 - 225, top: 326, width: 450 * strike, height: 6, background: "#2b2620", transform: "rotate(-5deg)", transformOrigin: "0 50%", opacity: fade(t, T.didnt, T.three, 0.1, 0.4) }} />}
    </AbsoluteFill>
  );
};

// ───────── S25 三张牌：至少有一件是真的 ─────────
const CARDS = [
  { n: "①", txt: "文明\n几乎都走不到\n那一天", at: T.c1 },
  { n: "②", txt: "走到了\n也没兴趣\n模拟", at: T.c2 },
  { n: "③", txt: "我们\n几乎肯定\n活在模拟里", at: T.c3 },
];
export const S25: S = ({ t }) => {
  const cold = easeInOut(between(t, T.uneasy, T.uneasy + 1.4));
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 40%, #2a2219 0%, #0b0907 80%)", perspective: 1600 }}>
      <Say text="至少有一件是真的" y={110} size={46} o={fade(t, T.least, T.q4, 0.5, 0.4)} />
      {CARDS.map((c, i) => {
        const f = easeInOut(clamp((t - c.at + 0.1) / 0.7));
        const x = 960 + (i - 1) * 440;
        return (
          <div key={i} style={{ position: "absolute", left: x - 180, top: 280, width: 360, height: 480, transform: `rotateY(${180 - 180 * f}deg)`, transformStyle: "preserve-3d", opacity: easeOut(between(t, T.three, T.three + 0.8)) }}>
            <div style={{ position: "absolute", inset: 0, backfaceVisibility: "hidden", background: "#f2ead8", boxShadow: "0 18px 40px rgba(0,0,0,0.45)", borderRadius: 6, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 26 }}>
              <div style={{ fontFamily: FONT_EN, fontSize: 64, color: "#a33a24" }}>{c.n}</div>
              <div style={{ fontFamily: FONT_KAI, fontSize: 42, lineHeight: 1.5, letterSpacing: 4, color: "#231c14", textAlign: "center", whiteSpace: "pre" }}>{c.txt}</div>
            </div>
            <div style={{ position: "absolute", inset: 0, backfaceVisibility: "hidden", transform: "rotateY(180deg)", background: "repeating-linear-gradient(45deg, #6e2a1c 0 12px, #7c3222 12px 24px)", border: "10px solid #f2ead8", boxShadow: "0 18px 40px rgba(0,0,0,0.45)", borderRadius: 6 }} />
          </div>
        );
      })}
      <AbsoluteFill style={{ background: "rgba(60,110,180,0.32)", mixBlendMode: "color", opacity: cold }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 40%, rgba(0,4,12,0.6) 100%)", opacity: cold }} />
      <Src text="Bostrom, Philosophical Quarterly 53（2003）" o={fade(t, T.three + 0.5, T.c1, 0.5, 0.3)} />
    </AbsoluteFill>
  );
};

export const S25b = ledgerShot(1.1, 800, 1.14, T.q4, T.y2012b);

// ───────── S26 宇宙有像素吗：宇宙射线 + 假设的格子 ─────────
export const S26: S = ({ t }) => {
  const z = 1 + 0.6 * easeInOut(between(t, T.y2012b, T.inside + 1));
  const lat = fade(t, T.lattice + 0.2, T.notSeen + 0.8, 0.8, 0.8);
  const ray = between(t, T.ray + 0.4, T.ray + 1.6);
  return (
    <AbsoluteFill style={{ background: "#020308" }}>
      <Cam s={z} ox={960} oy={540}><Sky seed={31} n={420} t={t} tint="#0a1230" /></Cam>
      {lat > 0 && (
        <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, opacity: lat }}>
          {Array.from({ length: 23 }, (_, i) => <line key={"v" + i} x1={i * 90 - 30} y1={0} x2={i * 90 - 30} y2={1080} stroke="rgba(120,200,255,0.22)" strokeWidth={1} />)}
          {Array.from({ length: 13 }, (_, i) => <line key={"h" + i} x1={0} y1={i * 90} x2={1920} y2={i * 90} stroke="rgba(120,200,255,0.22)" strokeWidth={1} />)}
        </svg>
      )}
      {ray > 0 && ray < 1 && (
        <div style={{ position: "absolute", left: -300 + 2400 * ray - 380, top: 450, width: 380, height: 3, background: "linear-gradient(90deg, rgba(255,240,210,0), rgba(255,250,235,1))", boxShadow: "0 0 18px 4px rgba(255,220,160,0.6)" }} />
      )}
      <Aside6 text="（假设的格子）" x={1340} y={470} o={fade(t, T.lattice + 1.0, T.notSeen, 0.4, 0.4)} />
      <Aside6 text="（宇宙：画质拉满）" x={1290} y={220} o={fade(t, T.noLeak + 0.6, T.inside, 0.3, 0.3)} />
      <Src text="Beane, Davoudi & Savage, 2012（arXiv:1210.1847）" o={fade(t, T.y2012b + 0.4, T.ray, 0.5, 0.3)} />
    </AbsoluteFill>
  );
};

// ───────── S27–S28 庄周梦蝶 ─────────
export const S27: S = ({ t }) => (
  <AbsoluteFill style={{ background: "#c9b9a6" }}>
    <Plate6 src="plate_L200.jpg" t={t} t0={T.inside} t1={T.woke + 1} zoom={[1.0, 1.1]} ox={980} oy={560} pan={[-40, 0]} />
  </AbsoluteFill>
);
export const S28: S = ({ t }) => (
  <AbsoluteFill style={{ background: "#050608" }}>
    <Plate6 src="plate_L199.jpg" t={t} t0={T.woke} t1={T.descartes + 1} zoom={[1.0, 1.12]} ox={960} oy={640} />
    {["不知周之梦为胡蝶与", "胡蝶之梦为周与"].map((s, i) => (
      <div key={i} style={{ position: "absolute", left: 1240 - i * 70, top: 110, writingMode: "vertical-rl", fontFamily: FONT_KAI, fontSize: 46, letterSpacing: 10, color: "rgba(250,244,230,0.95)", textShadow: "0 2px 16px rgba(0,0,0,0.6)", opacity: fade(t, (i ? T.zq2 : T.zq1) + 0.1, T.descartes, 0.8, 0.3) }}>{s}</div>
    ))}
    <Src text="《庄子·齐物论》" o={fade(t, T.zq1, T.descartes, 0.5, 0.3)} />
  </AbsoluteFill>
);

// ───────── S29 笛卡尔：我在怀疑，所以我在 ─────────
export const S29: S = ({ t }) => (
  <AbsoluteFill style={{ background: "radial-gradient(ellipse at 40% 50%, #2e2820 0%, #0c0a08 80%)" }}>
    <Cam s={1 + 0.05 * between(t, T.descartes, T.ruler + 1)} ox={760} oy={540}>
      <div style={{ position: "absolute", left: 760 - 420, top: 540 - 420, width: 840, height: 840, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,220,170,0.18), rgba(0,0,0,0) 65%)" }} />
      <Cut6 src="cut_L169.png" cx={720} by={930} h={790} shadow={0.35} filter={`brightness(${0.9 - 0.25 * fade(t, T.devil, T.found, 0.4, 0.6)}) sepia(0.2)`} />
    </Cam>
    <Say text="我在怀疑，" x={1180} y={380} size={58} align="left" o={fade(t, T.doubt + 0.2, T.ruler, 0.6, 0.3)} />
    <Say text="所以，我在。" x={1180} y={470} size={58} align="left" o={fade(t, T.doubt + 1.0, T.ruler, 0.6, 0.3)} />
    <Src text="笛卡尔《第一哲学沉思集》1641" o={fade(t, T.descartes + 0.4, T.ruler, 0.5, 0.3)} />
  </AbsoluteFill>
);

// ───────── S30 镜子里的尺子：梦里的实验用梦里的尺子 ─────────
const MIR = { h: 780, cx: 960, by: 960 }; // cut_L037 587×786；镜面椭圆中心约 (296,410)，半轴 180×250，右倾 18°
export const S30: S = ({ t }) => {
  const sc = MIR.h / 786;
  const left = MIR.cx - (587 * sc) / 2, top = MIR.by - MIR.h;
  const ex = left + 296 * sc, ey = top + 410 * sc, ax = 172 * sc, ay = 244 * sc;
  const draw = easeInOut(between(t, T.ruler + 0.3, T.ruler + 1.6));
  const warm = easeInOut(between(t, T.curious, T.curious + 1.2));
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, #1d222a 0%, #07080b 80%)" }}>
      <div style={{ position: "absolute", left: 960 - 560, top: 540 - 520, width: 1120, height: 1040, borderRadius: "50%", background: `radial-gradient(circle, rgba(255,214,150,${0.08 + 0.2 * warm}), rgba(0,0,0,0) 65%)` }} />
      <Cut6 src="cut_L037.png" cx={MIR.cx} by={MIR.by} h={MIR.h} shadow={0} filter={`brightness(${0.85 + 0.15 * warm})`} />
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <defs><clipPath id="mir"><ellipse cx={ex} cy={ey} rx={ax} ry={ay} transform={`rotate(18 ${ex} ${ey})`} /></clipPath></defs>
        <g clipPath="url(#mir)" opacity={0.92}>
          <g transform={`rotate(18 ${ex} ${ey})`}>
            <rect x={ex - 34} y={ey - ay - 40} width={68} height={(2 * ay + 80) * draw} fill="rgba(238,222,180,0.88)" stroke="rgba(80,60,30,0.6)" />
            {Array.from({ length: 40 }, (_, i) => {
              const y = ey - ay - 30 + i * 13;
              if (y > ey - ay - 40 + (2 * ay + 80) * draw) return null;
              return <line key={i} x1={ex - 34} y1={y} x2={ex - 34 + (i % 5 === 0 ? 30 : 16)} y2={y} stroke="rgba(60,44,20,0.8)" strokeWidth={1.4} />;
            })}
          </g>
        </g>
      </svg>
    </AbsoluteFill>
  );
};

// ───────── S31 回到开头：世界全部加载 ─────────
export const S31: S = ({ t }) => (
  <AbsoluteFill style={{ background: "#061024" }}>
    <Cam s={1.07 - 0.07 * easeInOut(between(t, T.back, T.four + 1))} ox={980} oy={620}>
      <Img src={P6("plate_world.jpg")} style={{ position: "absolute", width: 1920, height: 1080 }} />
      <div style={{ position: "absolute", left: 1520, top: 100, width: 180, height: 180, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,240,210,0.35) 0%, rgba(255,240,210,0) 70%)" }} />
      <Img src={P6("moon_disc.png")} style={{ position: "absolute", left: 1555, top: 135, width: 110, height: 110, filter: "brightness(1.15)" }} />
    </Cam>
  </AbsoluteFill>
);

// ───────── S32 验货单总结 ─────────
export const S32: S = ({ t }) => {
  const hi = t < T.r2 ? 0 : t < T.r3 ? 1 : t < T.r4 ? 2 : 3;
  const hiAt = [T.four + 0.6, T.r2, T.r3, T.r4][hi];
  return <Ledger t={t} rows={ROWS} hi={hi} hiAt={hiAt} zoom={1.02 - 0.02 * between(t, T.four, T.whose)} zy={560} />;
};

// ───────── S33 这个问题本身也是一个比特：灯泡里的宇宙，亮 / 灭 ─────────
export const S33: S = ({ t }) => {
  const yes = fade(t, T.yesNo + 0.05, T.yesNo + 0.9, 0.12, 0.2);
  const no = fade(t, T.yesNo + 0.95, T.untold, 0.12, 0.3);
  return (
    <AbsoluteFill style={{ background: "#efe9df" }}>
      <Plate6 src="plate_L205.jpg" t={t} t0={T.whose} t1={T.untold + 1} zoom={[1.0, 1.12]} ox={960} oy={470} />
      <div style={{ position: "absolute", left: 960 - 260, top: 420 - 260, width: 520, height: 520, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,214,140,0.85), rgba(255,180,90,0) 60%)", mixBlendMode: "screen", opacity: yes }} />
      <div style={{ position: "absolute", left: 960 - 200, top: 420 - 200, width: 400, height: 400, borderRadius: "50%", background: "radial-gradient(circle, rgba(20,16,12,0.55), rgba(20,16,12,0) 60%)", mixBlendMode: "multiply", opacity: no }} />
      <Say text="是" x={560} y={420} size={70} align="left" color="rgba(36,30,24,0.9)" o={yes} />
      <Say text="否" x={1300} y={420} size={70} align="left" color="rgba(36,30,24,0.9)" o={no} />
    </AbsoluteFill>
  );
};

// ───────── S33b 宇宙还没告诉我们：电话悬在半空，没人接 ─────────
export const S33b: S = ({ t }) => {
  const k = easeInOut(between(t, T.untold, T.dunno + 1));
  const sway = 1.2 * Math.sin((t - T.untold) * 1.6);
  return (
    <AbsoluteFill style={{ background: "#7d97ac" }}>
      <Cam s={1.0 + 0.12 * k} ox={912} oy={760} r={sway * 0.15}>
        <Img src={P6("plate_L197.jpg")} style={{ width: 1920, height: 1080 }} />
      </Cam>
    </AbsoluteFill>
  );
};

// ───────── S34 继续探索：通往月亮的路 ─────────
export const S34: S = ({ t }) => (
  <AbsoluteFill style={{ background: "#0b1018" }}>
    <Plate6 src="plate_L204.jpg" t={t} t0={T.dunno} t1={T.dunno + 11} zoom={[1.0, 1.18]} ox={960} oy={300} />
    <AbsoluteFill style={{ background: "linear-gradient(to top, rgba(4,7,14,0.72) 0%, rgba(4,7,14,0.45) 26%, rgba(4,7,14,0) 48%)", opacity: fade(t, T.explore + 2.4, 400, 1.4, 0.5) }} />
    <Say text="下一期：人为什么会做梦？" y={850} size={46} spacing={10} o={fade(t, T.explore + 3.0, 400, 1.0, 0.5)} />
  </AbsoluteFill>
);
