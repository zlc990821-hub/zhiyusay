// EP05 画面零件：落点屏（按真实概率抽样）、双缝石墙、俯视水波、印章、胶片灯箱、大分子、气压表、蜡烛、鞋垫、转场。
import React, { useLayoutEffect, useMemo, useRef } from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { clamp, easeInOut, easeOut, rng } from "../components/anim";

export const ASSET = (f: string) => staticFile(`EP05_观察/assets/${f}`);

// ───────────────────────── 落点 ─────────────────────────
type Pt = { x: number; y: number; r: number; a: number };
const sampleSet = (N: number, seed: number, mode: "fringe" | "bands"): Pt[] => {
  const r = rng(seed);
  const a = 0.16, s = 0.17, k = 34, sb = 0.055;
  const I = (x: number) => {
    if (mode === "bands") return 1.6 * (Math.exp(-((x - a) ** 2) / (2 * sb * sb)) + Math.exp(-((x + a) ** 2) / (2 * sb * sb)));
    const g1 = Math.exp(-((x - a) ** 2) / (2 * s * s)), g2 = Math.exp(-((x + a) ** 2) / (2 * s * s));
    return g1 + g2 + 2 * Math.sqrt(g1 * g2) * Math.cos(k * x);
  };
  const out: Pt[] = [];
  let guard = 0;
  while (out.length < N && guard < N * 60) {
    guard++;
    const x = r() * 1.4 - 0.7;
    if (r() * 4.1 > I(x)) continue;
    out.push({ x, y: (r() - 0.5) * 0.86, r: 0.8 + r() * 0.7, a: 0.55 + r() * 0.45 });
  }
  return out;
};
const CACHE: Record<string, Pt[]> = {};
const pts = (N: number, seed: number, mode: "fringe" | "bands") => (CACHE[`${N}|${seed}|${mode}`] ??= sampleSet(N, seed, mode));

let SPRITE: HTMLCanvasElement | null = null;
const sprite = () => {
  if (SPRITE) return SPRITE;
  const c = document.createElement("canvas"); c.width = c.height = 32;
  const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, "rgba(255,250,235,1)"); gr.addColorStop(0.18, "rgba(255,222,150,0.95)");
  gr.addColorStop(0.45, "rgba(255,190,100,0.28)"); gr.addColorStop(1, "rgba(255,170,80,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
  return (SPRITE = c);
};

/**
 * 探测屏上的落点。n = 已经落下的电子数（可为小数，用来逐颗出现）；V = 干涉可见度（1 条纹，0 两道亮带）；
 * 每颗电子按 V 的比例从“条纹分布”或“亮带分布”里取——这正是气体实验里条纹按比例变淡的样子。
 */
export const Dots: React.FC<{ w: number; h: number; n: number; V?: number; seed?: number; size?: number; maxN?: number; fresh?: number; cool?: boolean }> = ({
  w, h, n, V = 1, seed = 5, size = 1, maxN = 9000, fresh = 0, cool = false,
}) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const F = useMemo(() => pts(maxN, seed, "fringe"), [maxN, seed]);
  const B = useMemo(() => pts(maxN, seed + 101, "bands"), [maxN, seed]);
  const mix = useMemo(() => { const r = rng(seed + 7); return Array.from({ length: maxN }, () => r()); }, [maxN, seed]);
  useLayoutEffect(() => {
    const c = ref.current!; const g = c.getContext("2d")!;
    g.clearRect(0, 0, w, h);
    g.globalCompositeOperation = "lighter";
    const sp = sprite();
    const cnt = Math.min(maxN, Math.floor(n));
    const base = Math.max(2.2, Math.min(9, 5200 / Math.sqrt(Math.max(cnt, 1)) / 10)) * size * (w / 900);
    for (let i = 0; i < cnt; i++) {
      const p = mix[i] < V ? F[i] : B[i];
      const age = cnt - i;
      const pop = fresh > 0 && age <= fresh ? 1 + 2.2 * (1 - age / fresh) : 1;
      const R = base * p.r * pop * 2.2;
      g.globalAlpha = p.a * (cool ? 0.75 : 1);
      g.drawImage(sp, w / 2 + p.x * w * 0.7 - R / 2, h / 2 + p.y * h - R / 2, R, R);
    }
  }, [w, h, n, V, F, B, mix, size, maxN, fresh, cool]);
  return <canvas ref={ref} width={w} height={h} style={{ width: w, height: h, display: "block", filter: cool ? "hue-rotate(170deg) saturate(0.6)" : undefined }} />;
};

/** 暗玻璃探测屏（立在场景里）：x,y 左上角 */
export const Screen: React.FC<{ x: number; y: number; w: number; h: number; n: number; V?: number; seed?: number; fresh?: number; o?: number; shadow?: boolean; label?: string }> = ({
  x, y, w, h, n, V = 1, seed = 5, fresh = 0, o = 1, shadow = true, label,
}) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, height: h, opacity: o }}>
    {shadow && <div style={{ position: "absolute", left: "-4%", right: "-12%", bottom: -h * 0.07, height: h * 0.12, borderRadius: "50%", background: "rgba(6,10,8,0.5)", filter: "blur(12px)" }} />}
    <div style={{ position: "absolute", inset: 0, background: "linear-gradient(160deg, #111722, #06080d)", boxShadow: "0 30px 60px rgba(0,0,0,0.35)", border: "1px solid rgba(255,255,255,0.08)" }} />
    <div style={{ position: "absolute", inset: Math.round(w * 0.022) }}><Dots w={Math.round(w * 0.956)} h={Math.round(h - w * 0.044)} n={n} V={V} seed={seed} fresh={fresh} /></div>
    <div style={{ position: "absolute", inset: 0, background: "linear-gradient(118deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0) 38%)" }} />
    {label && <div style={{ position: "absolute", left: 0, right: 0, top: h + 18, textAlign: "center", fontFamily: '"Noto Serif SC", serif', fontWeight: 500, fontSize: w * 0.07, letterSpacing: w * 0.02, color: "rgba(250,244,230,0.95)", textShadow: "0 2px 16px rgba(0,0,0,0.5)" }}>{label}</div>}
  </div>
);

/** 双缝：一面白色石墙，两道发光窄缝；eye>0 时缝边亮起金色的“眼睛”（探测器） */
export const Monolith: React.FC<{ x: number; y: number; w: number; h: number; glow?: number; eye?: number; o?: number }> = ({ x, y, w, h, glow = 1, eye = 0, o = 1 }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, height: h, opacity: o }}>
    <div style={{ position: "absolute", left: "-6%", right: "-30%", bottom: -h * 0.06, height: h * 0.12, borderRadius: "50%", background: "rgba(8,14,10,0.5)", filter: "blur(10px)" }} />
    <div style={{ position: "absolute", inset: 0, background: "linear-gradient(100deg, #f4efe6 0%, #e9e2d6 55%, #cfc7ba 100%)", boxShadow: "inset -18px 0 30px rgba(60,50,40,0.18)" }} />
    <div style={{ position: "absolute", inset: 0, opacity: 0.35, background: "repeating-linear-gradient(0deg, rgba(0,0,0,0.04) 0 2px, rgba(0,0,0,0) 2px 9px)" }} />
    {[0.42, 0.58].map((fx) => (
      <div key={fx} style={{ position: "absolute", left: `${fx * 100}%`, top: "14%", bottom: "14%", width: Math.max(4, w * 0.023), transform: "translateX(-50%)", background: "#fff6dc", boxShadow: `0 0 ${18 * glow}px ${6 * glow}px rgba(255,205,120,${0.75 * glow})`, borderRadius: 3 }} />
    ))}
    {eye > 0 && (
      <div style={{ position: "absolute", left: "58%", top: "8%", transform: `translate(-50%,-50%) scale(${0.6 + 0.4 * eye})`, opacity: eye }}>
        <svg width={w * 0.34} height={w * 0.2} viewBox="0 0 100 60" style={{ overflow: "visible", filter: `drop-shadow(0 0 ${10 * eye}px rgba(255,200,110,0.9))` }}>
          <path d="M2 30 Q50 -8 98 30 Q50 68 2 30Z" fill="#fff4d6" stroke="#e8b45a" strokeWidth="3" />
          <circle cx="50" cy="30" r="15" fill="#c98b2a" /><circle cx="50" cy="30" r="7" fill="#1b1206" /><circle cx="45" cy="25" r="3" fill="#fff" />
        </svg>
      </div>
    )}
  </div>
);

// ───────────────────────── 俯视水波（两缝出来的波） ─────────────────────────
export const WaveTop: React.FC<{ t: number; w?: number; h?: number; one?: boolean; mean?: number; o?: number }> = ({ t, w = 1920, h = 1080, one = false, mean = 0, o = 1 }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const W = 480, H = 270;
  useLayoutEffect(() => {
    const g = ref.current!.getContext("2d")!;
    const img = g.createImageData(W, H);
    const wx = 0.22 * W, s1 = 0.42 * H, s2 = 0.58 * H, k = 0.62, om = 5.2;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const p = (j * W + i) * 4;
      let R = 10, G = 18, Bc = 40;
      if (i < wx) {
        // 墙左边：平面波
        const c = Math.cos(k * i - om * t);
        const v = Math.max(0, c) ** 2;
        R += 40 * v; G += 90 * v; Bc += 120 * v;
      } else if (i < wx + 3) { R = 235; G = 228; Bc = 214; if (Math.abs(j - s1) < 3 || (!one && Math.abs(j - s2) < 3)) { R = 255; G = 240; Bc = 200; } }
      else {
        const r1 = Math.hypot(i - wx, j - s1), r2 = Math.hypot(i - wx, j - s2);
        const a1 = Math.cos(k * r1 - om * t) / Math.sqrt(r1 + 6), a2 = one ? 0 : Math.cos(k * r2 - om * t) / Math.sqrt(r2 + 6);
        const inst = (a1 + a2) * 3.2;
        // 时间平均的强度：|ψ1+ψ2|² 的明暗带
        const avg = one ? 1 / (r1 + 6) : (1 / (r1 + 6) + 1 / (r2 + 6) + 2 * Math.cos(k * (r1 - r2)) / Math.sqrt((r1 + 6) * (r2 + 6)));
        const v = Math.max(0, inst) ** 2 * (1 - mean) + Math.max(0, avg * 9) * mean;
        R += 70 * v; G += 150 * v; Bc += 190 * v;
        if (mean > 0) { R += 120 * v * mean; G += 60 * v * mean; Bc -= 40 * v * mean; }
      }
      img.data[p] = Math.min(255, R); img.data[p + 1] = Math.min(255, G); img.data[p + 2] = Math.min(255, Math.max(0, Bc)); img.data[p + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  }, [t, one, mean]);
  return <canvas ref={ref} width={W} height={H} style={{ width: w, height: h, display: "block", opacity: o, filter: "blur(1.2px)" }} />;
};

// ───────────────────────── 印章 / 纸条 ─────────────────────────
export const RoughDefs: React.FC = () => (
  <svg width={0} height={0} style={{ position: "absolute" }}>
    <filter id="rough"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={3} /><feDisplacementMap in="SourceGraphic" scale={4} /></filter>
    <filter id="inkbleed"><feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves={3} seed={9} /><feDisplacementMap in="SourceGraphic" scale={14} /></filter>
  </svg>
);

/** 一枚印章“啪”地盖下来 */
export const Stamp: React.FC<{ text: string; x: number; y: number; t: number; at: number; size?: number; color?: string; rot?: number; o?: number; font?: string; paper?: boolean }> = ({
  text, x, y, t, at, size = 64, color = "#d9573c", rot = -8, o = 1, font = '"Noto Serif SC", serif', paper = false,
}) => {
  const p = clamp((t - at) / 0.22);
  if (p <= 0 || o <= 0) return null;
  const s = 1.9 - 0.9 * easeOut(p);
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) rotate(${rot}deg) scale(${s})`, opacity: Math.min(1, p * 3) * o * (paper ? 1 : 0.94), mixBlendMode: paper ? "multiply" : "normal", filter: paper ? undefined : "drop-shadow(0 0 10px rgba(0,0,0,0.35))" }}>
      <div style={{ filter: "url(#rough)", border: `${size * 0.07}px solid ${color}`, borderRadius: size * 0.12, padding: `${size * 0.1}px ${size * 0.28}px`, color, fontFamily: font, fontWeight: 700, fontSize: size, letterSpacing: size * 0.12, whiteSpace: "pre" }}>{text}</div>
    </div>
  );
};

/** 撕纸条上的小字（拼贴感的“画面小字吐槽”） */
export const PaperNote: React.FC<{ text: string; x: number; y: number; o: number; rot?: number; size?: number; font?: string }> = ({ text, x, y, o, rot = -2, size = 30, font = '"Noto Sans SC", sans-serif' }) =>
  o <= 0 ? null : (
    <div style={{ position: "absolute", left: x, top: y, transform: `rotate(${rot}deg) translateY(${(1 - o) * 10}px)`, opacity: o }}>
      <div style={{ background: "#f5efe2", color: "#2b2620", fontFamily: font, fontSize: size, letterSpacing: 2, padding: `${size * 0.35}px ${size * 0.6}px`, boxShadow: "0 6px 14px rgba(0,0,0,0.28)", filter: "url(#rough)", whiteSpace: "pre" }}>{text}</div>
    </div>
  );

// ───────────────────────── 外村彰：灯箱上的胶片 ─────────────────────────
export const FilmStrip: React.FC<{ x: number; y: number; t: number; reveal: number; counts?: number[]; fw?: number }> = ({ x, y, t, reveal, counts = [10, 200, 6000, 40000, 140000], fw = 300 }) => {
  const fh = fw * 0.78, gap = 26;
  const W = counts.length * (fw + gap) + gap;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: W, height: fh + 120 }}>
      <div style={{ position: "absolute", inset: 0, background: "#16130f", boxShadow: "0 20px 60px rgba(0,0,0,0.6)" }} />
      {[0, 1].map((row) => (
        <div key={row} style={{ position: "absolute", left: 0, right: 0, top: row ? fh + 82 : 14, height: 24, background: "repeating-linear-gradient(90deg, rgba(0,0,0,0) 0 22px, rgba(255,240,210,0.85) 22px 40px, rgba(0,0,0,0) 40px 62px)", opacity: 0.85 }} />
      ))}
      {counts.map((c, i) => {
        const p = clamp(reveal * counts.length - i);
        const n = Math.min(c, 9000) * easeInOut(p);
        return (
          <div key={c} style={{ position: "absolute", left: gap + i * (fw + gap), top: 52, width: fw, height: fh, background: "#05060a", overflow: "hidden", boxShadow: p > 0 ? `0 0 ${30 * p}px rgba(255,220,160,${0.25 * p})` : undefined }}>
            {p > 0 && <Dots w={fw} h={fh} n={n} size={c > 20000 ? 0.8 : c > 3000 ? 0.9 : 1.3} seed={11} maxN={9000} />}
            <div style={{ position: "absolute", left: 0, right: 0, bottom: -44, textAlign: "center", fontFamily: '"Noto Sans SC"', fontSize: 22, color: "rgba(255,240,210,0.8)", opacity: p }}>{c.toLocaleString("en-US")}</div>
          </div>
        );
      })}
    </div>
  );
};

// ───────────────────────── 大分子（富勒烯笼） ─────────────────────────
const CAGE = (() => {
  const N = 60, P: [number, number, number][] = [];
  for (let i = 0; i < N; i++) {
    const y = 1 - (2 * (i + 0.5)) / N, r = Math.sqrt(1 - y * y), th = i * Math.PI * (3 - Math.sqrt(5));
    P.push([Math.cos(th) * r, y, Math.sin(th) * r]);
  }
  const E: [number, number][] = [];
  P.forEach((p, i) => {
    const d = P.map((q, j) => [j, (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2] as [number, number]).filter(([j]) => j !== i).sort((a, b) => a[1] - b[1]);
    d.slice(0, 3).forEach(([j]) => { if (i < j) E.push([i, j]); });
  });
  return { P, E };
})();
export const Molecule: React.FC<{ x: number; y: number; r: number; t: number; o?: number }> = ({ x, y, r, t, o = 1 }) => {
  const a = t * 0.7, b = 0.4;
  const pr = CAGE.P.map(([px, py, pz]) => {
    const X = px * Math.cos(a) + pz * Math.sin(a), Z = -px * Math.sin(a) + pz * Math.cos(a);
    const Y = py * Math.cos(b) - Z * Math.sin(b), Z2 = py * Math.sin(b) + Z * Math.cos(b);
    return [X * r, Y * r, Z2];
  });
  return (
    <svg style={{ position: "absolute", left: x - r * 1.4, top: y - r * 1.4, overflow: "visible", opacity: o }} width={r * 2.8} height={r * 2.8}>
      <g transform={`translate(${r * 1.4},${r * 1.4})`}>
        <circle r={r * 1.35} fill="url(#molglow)" />
        <defs><radialGradient id="molglow"><stop offset="0" stopColor="rgba(255,210,140,0.25)" /><stop offset="1" stopColor="rgba(255,210,140,0)" /></radialGradient></defs>
        {CAGE.E.map(([i, j]) => <line key={`${i}-${j}`} x1={pr[i][0]} y1={pr[i][1]} x2={pr[j][0]} y2={pr[j][1]} stroke={`rgba(255,225,170,${0.25 + 0.45 * (1 + (pr[i][2] + pr[j][2]) / 2) / 2})`} strokeWidth={r * 0.025} />)}
        {pr.map(([px, py, pz], i) => <circle key={i} cx={px} cy={py} r={r * (0.045 + 0.025 * (pz + 1) / 2)} fill={`rgba(255,${200 + 40 * (pz + 1) / 2},150,${0.5 + 0.5 * (pz + 1) / 2})`} />)}
      </g>
    </svg>
  );
};

/** 黄铜气压表：v 0–1 */
export const Gauge: React.FC<{ x: number; y: number; r: number; v: number; o?: number }> = ({ x, y, r, v, o = 1 }) => {
  const ang = -130 + 260 * v;
  return (
    <svg style={{ position: "absolute", left: x - r, top: y - r, overflow: "visible", opacity: o, filter: "drop-shadow(0 12px 20px rgba(0,0,0,0.45))" }} width={r * 2} height={r * 2} viewBox="-100 -100 200 200">
      <defs>
        <radialGradient id="brass" cx="35%" cy="30%"><stop offset="0" stopColor="#f6dc9a" /><stop offset="0.6" stopColor="#b98a3a" /><stop offset="1" stopColor="#6d4a18" /></radialGradient>
        <radialGradient id="face" cx="45%" cy="40%"><stop offset="0" stopColor="#fbf6ea" /><stop offset="1" stopColor="#e3d8c0" /></radialGradient>
      </defs>
      <circle r="98" fill="url(#brass)" /><circle r="84" fill="url(#face)" />
      {Array.from({ length: 27 }, (_, i) => { const A = ((-130 + i * 10) * Math.PI) / 180; const L = i % 5 === 0 ? 14 : 7; return <line key={i} x1={Math.sin(A) * 76} y1={-Math.cos(A) * 76} x2={Math.sin(A) * (76 - L)} y2={-Math.cos(A) * (76 - L)} stroke="#3b2f22" strokeWidth={i % 5 === 0 ? 2.4 : 1.2} />; })}
      <text y="42" textAnchor="middle" fontFamily="Noto Serif SC" fontSize="15" fill="#3b2f22">气 压</text>
      <g transform={`rotate(${ang})`}><path d="M-3 10 L0 -66 L3 10 Z" fill="#8f2a1c" /></g>
      <circle r="7" fill="#3b2f22" />
      <ellipse cx="-30" cy="-40" rx="40" ry="18" fill="rgba(255,255,255,0.25)" transform="rotate(-30)" />
    </svg>
  );
};

/** 一支蜡烛（贝克莱段） */
export const Candle: React.FC<{ x: number; y: number; s?: number; t: number; o?: number }> = ({ x, y, s = 1, t, o = 1 }) => {
  const fl = 1 + 0.06 * Math.sin(t * 13.1) + 0.04 * Math.sin(t * 7.3 + 1);
  const sw = 3 * Math.sin(t * 5.7);
  return (
    <div style={{ position: "absolute", left: x, top: y, opacity: o, transform: `scale(${s})`, transformOrigin: "50% 0" }}>
      <div style={{ position: "absolute", left: -380, top: -420, width: 760, height: 760, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,190,110,0.32) 0%, rgba(255,160,80,0.10) 35%, rgba(255,150,60,0) 65%)" }} />
      <div style={{ position: "absolute", left: -14, top: -96 * fl, width: 28, height: 96 * fl, borderRadius: "50% 50% 45% 45% / 70% 70% 30% 30%", transform: `skewX(${sw}deg)`, background: "radial-gradient(ellipse at 50% 80%, #fff 0%, #fff3c4 25%, #ffc25e 55%, rgba(255,120,40,0) 100%)", filter: "blur(1.5px)" }} />
      <div style={{ position: "absolute", left: -2, top: -12, width: 4, height: 16, background: "#2a1d12" }} />
      <div style={{ position: "absolute", left: -46, top: 4, width: 92, height: 330, background: "linear-gradient(90deg, #d8ccb3 0%, #f4ecd9 40%, #e2d6bc 75%, #b8aa8e 100%)", borderRadius: "10px 10px 4px 4px" }} />
    </div>
  );
};

/** 量子鞋垫 */
export const Insole: React.FC<{ x: number; y: number; w: number; o?: number; rot?: number }> = ({ x, y, w, o = 1, rot = -14 }) => (
  <svg style={{ position: "absolute", left: x - w / 2, top: y - w * 1.25, overflow: "visible", opacity: o, transform: `rotate(${rot}deg)`, filter: "drop-shadow(0 26px 30px rgba(0,0,0,0.45))" }} width={w} height={w * 2.5} viewBox="0 0 100 250">
    <defs>
      <pattern id="knit" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#3d5b8a" /><path d="M0 3 L3 0 L6 3 L3 6Z" fill="#46679b" /></pattern>
      <linearGradient id="sheen" x1="0" x2="1"><stop offset="0" stopColor="rgba(255,255,255,0)" /><stop offset="0.5" stopColor="rgba(255,255,255,0.16)" /><stop offset="1" stopColor="rgba(255,255,255,0)" /></linearGradient>
    </defs>
    <path d="M50 4 C82 4 96 40 94 80 C92 118 78 140 76 175 C74 214 70 246 46 246 C22 246 16 220 18 190 C20 160 8 130 8 90 C8 40 20 4 50 4Z" fill="url(#knit)" stroke="#e9dfc8" strokeWidth="2.4" />
    <path d="M50 4 C82 4 96 40 94 80 C92 118 78 140 76 175 C74 214 70 246 46 246 C22 246 16 220 18 190 C20 160 8 130 8 90 C8 40 20 4 50 4Z" fill="url(#sheen)" />
  </svg>
);

/** 光子：一道冷白的短流光 */
export const Photon: React.FC<{ x: number; y: number; ang?: number; len?: number; o?: number; mark?: boolean }> = ({ x, y, ang = 0, len = 90, o = 1, mark = false }) => (
  <div style={{ position: "absolute", left: x, top: y, width: 0, height: 0, transform: `rotate(${ang}deg)`, opacity: o }}>
    <div style={{ position: "absolute", left: -len, top: -2, width: len, height: 4, borderRadius: 2, background: "linear-gradient(90deg, rgba(170,220,255,0), rgba(220,240,255,0.95))", filter: "blur(0.6px)" }} />
    <div style={{ position: "absolute", left: -7, top: -7, width: 14, height: 14, borderRadius: "50%", background: "radial-gradient(circle, #fff 0%, rgba(180,225,255,0.8) 40%, rgba(150,210,255,0) 70%)" }} />
    {mark && <div style={{ position: "absolute", left: -30, top: -14, width: 3, height: 28, background: "#ffd98a", boxShadow: "0 0 8px #ffbf6b" }} />}
  </div>
);

/** 均匀的星空（会微微闪） */
export const Stars: React.FC<{ n?: number; seed?: number; t: number; o?: number; scale?: number }> = ({ n = 420, seed = 13, t, o = 1, scale = 1 }) => {
  const S = useMemo(() => { const r = rng(seed); return Array.from({ length: n }, () => [r() * 1920, r() * 1080, 0.6 + r() * 1.8, r() * 6.28, r()]); }, [n, seed]);
  if (o <= 0) return null;
  return (
    <AbsoluteFill style={{ opacity: o, transform: `scale(${scale})` }}>
      {S.map(([x, y, s, ph, b], i) => <div key={i} style={{ position: "absolute", left: x, top: y, width: s * 1.6, height: s * 1.6, borderRadius: "50%", background: b > 0.8 ? "#ffe2a8" : "#fff", boxShadow: s > 1.8 ? "0 0 6px rgba(255,230,180,0.8)" : undefined, opacity: 0.35 + 0.5 * b + 0.15 * Math.sin(t * 2 + ph) }} />)}
    </AbsoluteFill>
  );
};

// ───────────────────────── 转场 ─────────────────────────
/** 圆形光圈：下一个镜头从一个发光点里长出来（“缩入一点”的反向） */
export const irisClip = (p: number, x: number, y: number) => {
  const R = 2200 * easeInOut(p) ** 1.6;
  return { clipPath: `circle(${R}px at ${x}px ${y}px)`, ring: R };
};
export const IrisRing: React.FC<{ R: number; x: number; y: number; o: number }> = ({ R, x, y, o }) =>
  o <= 0 ? null : (
    <div style={{ position: "absolute", left: x - R, top: y - R, width: 2 * R, height: 2 * R, borderRadius: "50%", border: "2px solid rgba(255,220,160,0.9)", boxShadow: "0 0 30px 8px rgba(255,200,120,0.55), inset 0 0 30px 8px rgba(255,200,120,0.4)", opacity: o, pointerEvents: "none" }} />
  );

/** 撕纸转场：一条带纸边的锯齿线横扫过去，后面是下一个镜头 */
const TEAR = (() => { const r = rng(42); return Array.from({ length: 34 }, (_, i) => ({ y: (i / 33) * 1080, j: (r() - 0.5) * 46 })); })();
export const tearClip = (p: number, dir = 1) => {
  const X = dir > 0 ? 1920 * (1 - easeInOut(p)) - 60 : 1920 * easeInOut(p) + 60;
  const edge = TEAR.map((q) => `${X + q.j}px ${q.y}px`);
  const poly = dir > 0 ? [...edge, "1980px 1080px", "1980px 0px"] : [...edge, "-60px 1080px", "-60px 0px"];
  return { clipPath: `polygon(${poly.join(",")})`, X };
};
export const TearEdge: React.FC<{ X: number; o: number }> = ({ X, o }) =>
  o <= 0 ? null : (
    <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, overflow: "visible", opacity: o, pointerEvents: "none", filter: "drop-shadow(-6px 0 10px rgba(0,0,0,0.35))" }}>
      <polyline points={TEAR.map((q) => `${X + q.j},${q.y}`).join(" ")} fill="none" stroke="#f3ecdd" strokeWidth={14} strokeLinejoin="round" style={{ filter: "url(#rough)" }} />
    </svg>
  );

/** 光扫转场：一道暖光横扫，光过之处换成下一个镜头 */
export const sweepClip = (p: number) => {
  const X = -300 + 2520 * easeInOut(p);
  return { clipPath: `polygon(0 0, ${X + 160}px 0, ${X - 160}px 1080px, 0 1080px)`, X };
};
export const SweepBeam: React.FC<{ X: number; o: number }> = ({ X, o }) =>
  o <= 0 ? null : (
    <div style={{ position: "absolute", left: X - 260, top: -100, width: 520, height: 1280, transform: "skewX(-16deg)", background: "linear-gradient(90deg, rgba(255,214,150,0) 0%, rgba(255,226,170,0.55) 50%, rgba(255,214,150,0) 100%)", mixBlendMode: "screen", opacity: o, pointerEvents: "none" }} />
  );

export const Credit: React.FC<{ text: string; o?: number; dark?: boolean }> = ({ text, o = 1, dark = false }) =>
  o <= 0 ? null : (
    <div style={{ position: "absolute", right: 60, bottom: 40, fontFamily: '"Noto Sans SC"', fontSize: 18, letterSpacing: 1, color: dark ? "rgba(30,26,20,0.7)" : "rgba(255,255,255,0.62)", opacity: o, textShadow: dark ? undefined : "0 1px 6px rgba(0,0,0,0.5)" }}>{text}</div>
  );

export const Full: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => <AbsoluteFill style={style}>{children}</AbsoluteFill>;
export { Img };
