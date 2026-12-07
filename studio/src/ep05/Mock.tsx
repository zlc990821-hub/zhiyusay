// EP05 拼贴风格小样：每一帧是一个镜头的关键画面（用于给用户确认方向）。
import React, { useLayoutEffect, useMemo, useRef } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { rng } from "../components/anim";
import { FONT_SANS, FONT_SERIF, loadFonts } from "../components/theme";
import { Aside, Cut, Electron, Finish, Plate, Words } from "./collage";

export const MOCK_FRAMES = 4;

/** 探测屏上的电子落点：按双缝概率 |ψ|² 抽样（两束高斯包络 + 干涉项，V=可见度） */
export const DotScreen: React.FC<{ w: number; h: number; n: number; V?: number; seed?: number; tint?: string }> = ({ w, h, n, V = 1, seed = 5, tint = "255,214,140" }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = ref.current!; const g = c.getContext("2d")!;
    g.clearRect(0, 0, w, h);
    const r = rng(seed);
    const a = 0.16, s = 0.17, k = 34;
    const I = (x: number) => {
      const g1 = Math.exp(-((x - a) ** 2) / (2 * s * s)), g2 = Math.exp(-((x + a) ** 2) / (2 * s * s));
      return g1 + g2 + 2 * V * Math.sqrt(g1 * g2) * Math.cos(k * x);
    };
    let placed = 0, guard = 0;
    while (placed < n && guard < n * 40) {
      guard++;
      const x = r() * 1.4 - 0.7;
      if (r() * 4.1 > I(x)) continue;
      const y = (r() - 0.5) * 0.86;
      const px = w / 2 + x * w * 0.7, py = h / 2 + y * h;
      const rad = 1.3 + r() * 1.1;
      g.fillStyle = `rgba(${tint},${0.55 + r() * 0.45})`;
      g.shadowColor = `rgba(${tint},0.9)`; g.shadowBlur = 5;
      g.beginPath(); g.arc(px, py, rad, 0, Math.PI * 2); g.fill();
      placed++;
    }
  }, [w, h, n, V, seed, tint]);
  return <canvas ref={ref} width={w} height={h} style={{ width: w, height: h, display: "block" }} />;
};

const Sub: React.FC<{ text: string }> = ({ text }) => (
  <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 70 }}>
    <div style={{ fontFamily: FONT_SANS, fontWeight: 500, fontSize: 46, letterSpacing: 2, color: "#fbf8f1", textShadow: "0 0 12px rgba(0,0,0,0.55), 0 2px 4px rgba(0,0,0,0.5)" }}>{text}</div>
  </AbsoluteFill>
);

/** 双缝装置：旷野里一面白色石墙，两道发光窄缝 */
const Monolith: React.FC<{ x: number; y: number; w: number; h: number; glow: number }> = ({ x, y, w, h, glow }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, height: h }}>
    <div style={{ position: "absolute", left: "-6%", right: "-30%", bottom: -h * 0.06, height: h * 0.12, borderRadius: "50%", background: "rgba(8,14,10,0.5)", filter: "blur(10px)" }} />
    <div style={{ position: "absolute", inset: 0, background: "linear-gradient(100deg, #f4efe6 0%, #e9e2d6 55%, #cfc7ba 100%)", boxShadow: "inset -18px 0 30px rgba(60,50,40,0.18)" }} />
    <div style={{ position: "absolute", inset: 0, opacity: 0.35, background: "repeating-linear-gradient(0deg, rgba(0,0,0,0.04) 0 2px, rgba(0,0,0,0) 2px 9px)" }} />
    {[0.42, 0.56].map((fx) => (
      <div key={fx} style={{ position: "absolute", left: `${fx * 100}%`, top: "14%", bottom: "14%", width: 7, transform: "translateX(-50%)", background: "#fff6dc", boxShadow: `0 0 ${18 * glow}px ${6 * glow}px rgba(255,205,120,${0.75 * glow})`, borderRadius: 3 }} />
    ))}
  </div>
);

export const Mock: React.FC = () => {
  const frame = useCurrentFrame();
  useMemo(() => loadFonts("你一回头它立刻站好电子我什么都没干一颗活成了支队伍自己卷是的意识逼做选择维格纳·1961？墙开两条窄缝后面块屏幕往上颗地打观察到底改变"), []);
  const t = 2.0;
  if (frame === 0) {
    // 木头人：一回头，全员定住（电子 = 这些奔跑的人）
    return (
      <AbsoluteFill style={{ background: "#0d2a5c" }}>
        <Plate src="plate_field.jpg" t={t} dur={6} zoom={[1.02, 1.02]} />
        {/* 一束暖光从左边扫进来 = “回头” */}
        <AbsoluteFill style={{ background: "linear-gradient(100deg, rgba(255,214,150,0.38) 0%, rgba(255,214,150,0.10) 38%, rgba(255,214,150,0) 60%)", mixBlendMode: "screen" }} />
        <Cut src="cut_L014.png" cx={1430} by={700} h={150} shadow={0.35} />
        <Cut src="cut_L021.png" cx={560} by={760} h={240} shadow={0.4} />
        <Cut src="cut_L007.png" cx={1160} by={880} h={330} shadow={0.45} />
        <Cut src="cut_L006.png" cx={820} by={1000} h={420} shadow={0.5} />
        <Electron x={1452} y={530} r={6} />
        <Electron x={575} y={500} r={7} />
        <Electron x={1150} y={525} r={8} />
        <Electron x={800} y={560} r={9} />
        <Aside text="（电子：我什么都没干）" x={1270} y={300} o={1} font={FONT_SANS} />
        <Finish frame={frame} />
        <Sub text="你一回头，它立刻站好。" />
      </AbsoluteFill>
    );
  }
  if (frame === 1) {
    // 双缝：旷野里的白墙 + 远处一块暗玻璃屏，条纹由真实概率抽样的落点组成
    return (
      <AbsoluteFill style={{ background: "#0d2a5c" }}>
        <Plate src="plate_field.jpg" t={t} dur={6} zoom={[1.0, 1.0]} />
        <div style={{ position: "absolute", left: 1180, top: 300, width: 470, height: 380, background: "linear-gradient(160deg, #10151d, #070a10)", boxShadow: "0 30px 50px rgba(0,0,0,0.35)", border: "1px solid rgba(255,255,255,0.08)" }}>
          <div style={{ position: "absolute", inset: 10 }}><DotScreen w={450} h={360} n={2600} V={1} /></div>
          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(120deg, rgba(255,255,255,0.07) 0%, rgba(255,255,255,0) 40%)" }} />
        </div>
        <div style={{ position: "absolute", left: 1170, right: 260, top: 676, height: 30, borderRadius: "50%", background: "rgba(8,14,10,0.45)", filter: "blur(10px)" }} />
        <Monolith x={600} y={420} w={300} h={260} glow={1} />
        {/* 电子一颗颗飞向窄缝 */}
        {[0, 1, 2, 3, 4].map((i) => <Electron key={i} x={170 + i * 92} y={556 - i * 2} r={3 + i * 0.6} glow={0.4 + i * 0.12} o={0.35 + i * 0.15} />)}
        <Cut src="cut_L026.png" cx={1010} by={760} h={120} shadow={0.4} />
        <Finish frame={frame} />
        <Sub text="一面墙，开两条窄缝，后面一块屏幕。" />
      </AbsoluteFill>
    );
  }
  if (frame === 2) {
    // 意识：云做的头
    return (
      <AbsoluteFill style={{ background: "#0a1640" }}>
        <Plate src="plate_L018.jpg" t={t} dur={6} zoom={[1.04, 1.04]} />
        <Electron x={1268} y={612} r={9} wave={0.9} t={0.3} />
        <Words text="意识？" y={170} size={78} spacing={30} font={FONT_SERIF} />
        <Words text="维格纳 · 1961" y={280} size={30} spacing={10} font={FONT_SERIF} color="rgba(240,226,190,0.85)" />
        <Finish frame={frame} vignette={0.45} />
        <Sub text="是你的意识，逼电子做了选择。" />
      </AbsoluteFill>
    );
  }
  return (
    // 一支队伍：同一个骑手复制成一队，骑在波上
    <AbsoluteFill style={{ background: "#5a7aa5" }}>
      <Plate src="plate_L016.jpg" t={t} dur={6} zoom={[1.0, 1.0]} />
      <Aside text="（自己卷自己）" x={1340} y={210} o={1} font={FONT_SANS} />
      <Finish frame={frame} vignette={0.35} />
      <Sub text="一颗电子，硬是活成了一支队伍。" />
    </AbsoluteFill>
  );
};
