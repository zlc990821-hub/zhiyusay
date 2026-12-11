// EP06 镜头 S01–S13（开场 → 第一条“信息是物理的”）。分镜：episodes/EP06_计算/SHOTLIST.md
import React from "react";
import { AbsoluteFill, Img } from "remotion";
import { clamp, easeInOut, easeOut, fade, rng } from "../components/anim";
import { FONT_SERIF } from "../components/theme";
import { PaperNote, Stamp } from "../ep05/fx";
import { Aside6, Bit, Cam, Cut6, FONT_EN, FONT_KAI, Ledger, P6, Plate6, Row, Say, Sky, Src, between } from "./kit";
import { BOX, DemonBox, Num, TwentyQ } from "./sims";
import { T } from "./timing";

type S = React.FC<{ t: number }>;

// ───────── 验货单（全片共用一张，每次回来都是同一张纸） ─────────
export const ROWS: Row[] = [
  { q: "一  电脑算的是什么？", at: T.q1 + 0.15, ans: "信息", ansAt: T.info + 0.05, stamp: "对上了", stampAt: T.ok1 + 0.45, color: "#b8452e" },
  { q: "二  宇宙真的在“算”吗？", at: T.q2 + 0.15, stamp: "说得通", stampAt: T.ok2 + 0.45, color: "#8c7a4a" },
  { q: "三  它真的在省显卡吗？", at: T.q3 + 0.15, stamp: "反  了", stampAt: T.bad3 + 0.45, color: "#d2301f" },
  { q: "四  宇宙有像素吗？", at: T.q4 + 0.15, pencil: "没找到", pencilAt: T.r4 + 0.2 },
];

// ───────── S01 世界：你看到哪里，哪里才加载 ─────────
const GAZE = (t: number) => {
  // 视线从房子出发向右扫，最后停在 (985, 700)，下一镜的台灯光锥从这里亮起
  const k = easeInOut(between(t, T.render + 0.2, T.gpu));
  return { x: 620 + (985 - 620) * k + 260 * Math.sin(k * Math.PI), y: 560 - 160 * Math.sin(k * Math.PI) + 140 * k, r: 330 * easeOut(between(t, T.render, T.render + 0.7)) };
};
const World: React.FC<{ t: number; scan: number; gaze?: { x: number; y: number; r: number }; moonGlow?: number }> = ({ t, scan, gaze, moonGlow = 0 }) => {
  const X = -120 + 2160 * scan; // 扫描线：左边已经变回线框
  const masks = [`linear-gradient(90deg, transparent ${X - 90}px, black ${X + 90}px)`];
  if (gaze && gaze.r > 0) masks.push(`radial-gradient(circle ${gaze.r}px at ${gaze.x}px ${gaze.y}px, black 55%, transparent 100%)`);
  const m = masks.join(", ");
  return (
    <AbsoluteFill>
      <Img src={P6("wire_world.jpg")} style={{ position: "absolute", width: 1920, height: 1080 }} />
      <div style={{ position: "absolute", left: 1555, top: 135, width: 110, height: 110, borderRadius: "50%", border: "1.5px solid rgba(120,200,255,0.7)" }} />
      <AbsoluteFill style={{ maskImage: m, WebkitMaskImage: m }}>
        <Img src={P6("plate_world.jpg")} style={{ position: "absolute", width: 1920, height: 1080 }} />
        <div style={{ position: "absolute", left: 1520, top: 100, width: 180, height: 180, borderRadius: "50%", background: `radial-gradient(circle, rgba(255,240,210,${0.25 + 0.2 * moonGlow}) 0%, rgba(255,240,210,0) 70%)` }} />
        <Img src={P6("moon_disc.png")} style={{ position: "absolute", left: 1555, top: 135, width: 110, height: 110, filter: "brightness(1.15)" }} />
      </AbsoluteFill>
      {scan > 0 && scan < 1 && <div style={{ position: "absolute", left: X - 2, top: 0, width: 4, height: 1080, background: "rgba(150,220,255,0.75)", boxShadow: "0 0 30px 10px rgba(120,200,255,0.35)" }} />}
    </AbsoluteFill>
  );
};
export const S01: S = ({ t }) => {
  const scan = easeInOut(between(t, T.code + 0.2, T.code + 1.7));
  const z = 1 + 0.07 * easeInOut(between(t, 0, T.gpu + 1));
  return (
    <AbsoluteFill style={{ background: "#061024" }}>
      <Cam s={z} ox={980} oy={620}><World t={t} scan={scan} gaze={GAZE(t)} moonGlow={fade(t, T.moon, T.code, 0.4, 0.6)} /></Cam>
      <Aside6 text="（这台电脑：省电模式）" x={120} y={130} o={fade(t, T.stingy + 0.5, T.gpu, 0.4, 0.3)} />
    </AbsoluteFill>
  );
};

// ───────── S02 台灯照到哪里，城市才在哪里 ─────────
export const S02: S = ({ t }) => {
  const pulse = 0.5 + 0.5 * Math.sin((t - T.gpu) * 2.2);
  return (
    <AbsoluteFill style={{ background: "#efe4d2" }}>
      <Plate6 src="plate_L206.jpg" t={t} t0={T.gpu} t1={T.ep + 1} zoom={[1.0, 1.1]} ox={985} oy={650} />
      <div style={{ position: "absolute", left: 985 - 420, top: 700 - 360, width: 840, height: 720, background: "radial-gradient(ellipse, rgba(255,214,150,0.4), rgba(255,214,150,0) 65%)", mixBlendMode: "soft-light", opacity: 0.6 + 0.4 * pulse }} />
      <Aside6 text="（加载中……）" x={1250} y={300} o={fade(t, T.gpu + 0.8, T.ep, 0.4, 0.3)} dark />
    </AbsoluteFill>
  );
};

// ───────── S03 宇宙装在一台旧电脑里 ─────────
const PC = { h: 560, cx: 960, by: 800 }; // cut_L047 664×634，屏幕在 x145–403, y32–256
const pcScale = PC.h / 634;
const SCR = { x: PC.cx - (664 * pcScale) / 2 + 145 * pcScale, y: PC.by - PC.h + 32 * pcScale, w: 258 * pcScale, h: 224 * pcScale };
export const S03: S = ({ t }) => {
  const push = easeInOut(between(t, T.title + 2.4, T.q1 + 0.2));
  const z = 1 + 0.04 * between(t, T.ep, T.title) + push * 9;
  const sc = { x: SCR.x + SCR.w / 2, y: SCR.y + SCR.h / 2 };
  return (
    <AbsoluteFill style={{ background: "#03050c" }}>
      <Sky seed={7} n={260} t={t} />
      <Cam s={z} ox={sc.x} oy={sc.y} x={(960 - sc.x) * push} y={(540 - sc.y) * push}>
        <div style={{ position: "absolute", left: PC.cx - 420, top: PC.by - 520, width: 840, height: 600, background: "radial-gradient(ellipse, rgba(120,160,255,0.16), rgba(0,0,0,0) 65%)" }} />
        <Cut6 src="cut_L047.png" cx={PC.cx} by={PC.by} h={PC.h} shadow={0} filter="brightness(0.82) saturate(0.85)" />
        <div style={{ position: "absolute", left: SCR.x, top: SCR.y, width: SCR.w, height: SCR.h, overflow: "hidden", borderRadius: 18 }}>
          <div style={{ position: "absolute", left: -SCR.x, top: -SCR.y, width: 1920, height: 1080 }}><Sky seed={7} n={260} t={t} tint="#1a2c66" /></div>
          <Bit x={SCR.w * 0.62} y={SCR.h * 0.38} r={4} on={0.9} />
          <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.55) 100%)", boxShadow: "inset 0 0 30px rgba(140,180,255,0.35)" }} />
        </div>
      </Cam>
      <Say text="宇宙，会不会是一台计算机？" y={110} size={64} o={fade(t, T.title + 0.1, T.q1, 0.6, 0.6) * (1 - push)} />
    </AbsoluteFill>
  );
};

// ───────── 验货单镜头（每次回来盖一个章） ─────────
export const ledgerShot = (zoom: number, zy: number, z2 = zoom, t0 = 0, t1 = 1): S => ({ t }) => (
  <Ledger t={t} rows={ROWS} zoom={zoom + (z2 - zoom) * easeInOut(between(t, t0, t1))} zy={zy} />
);
export const S04 = ledgerShot(1.16, 320, 1.2, T.q1, T.game);

// ───────── S05 二十个问题：一百万个点，每问一次砍一半 ─────────
const qTimes = (() => {
  const a = [T.ask + 1.3, T.alive + 0.45];
  const s = T.half + 0.3, e = T.cut20 + 2.2;
  for (let i = 0; i < 18; i++) a.push(s + (e - s) * Math.pow(i / 17, 0.85));
  return a; // 20 个时刻
})();
export const S05: S = ({ t }) => {
  let k = 0; while (k < 20 && t >= qTimes[k] + 0.35) k++;
  const p = k < 20 ? clamp((t - qTimes[k]) / 0.35) : 0;
  const cam = Math.min(20, k + (k < 20 ? easeInOut(p) : 0));
  const left = Math.pow(2, 20 - k - (k < 20 && p > 0.5 ? 1 : 0));
  const appear = easeOut(between(t, T.game, T.game + 1.2));
  const dot = between(t, qTimes[19] + 0.4, qTimes[19] + 1.0);
  return (
    <AbsoluteFill style={{ background: "#05070e" }}>
      <AbsoluteFill style={{ opacity: appear }}><TwentyQ k={k} p={p} cam={cam} sx={960} sy={540} dot={dot} /></AbsoluteFill>
      <Num text={k === 0 ? "1,048,576 人" : `还剩 ${Math.round(left).toLocaleString("en-US")} 人`} x={960} y={44} size={50} align="center" o={appear} />
      <Num text={`${k} / 20 问`} x={1800} y={52} size={36} align="right" o={appear * 0.8} color="rgba(255,236,200,0.7)" />
      <Aside6 text="是男的吗？" x={1180} y={180} o={fade(t, T.ask + 0.8, T.alive, 0.3, 0.3)} />
      <Aside6 text="还在世吗？" x={560} y={760} o={fade(t, T.alive + 0.1, T.good + 0.6, 0.3, 0.3)} />
    </AbsoluteFill>
  );
};

// ───────── S06 一个比特：森林里一盏灯 ─────────
export const S06: S = ({ t }) => {
  const k = easeInOut(between(t, T.bit, T.shannon + 0.5));
  return (
    <AbsoluteFill style={{ background: "#0b120e" }}>
      <Cam s={1.9 - 0.85 * k} ox={968} oy={430} x={(960 - 968) * (1 - k)} y={(540 - 430) * (1 - k)}>
        <Img src={P6("plate_L202.jpg")} style={{ width: 1920, height: 1080 }} />
      </Cam>
      <Say text="一个比特" y={110} size={58} o={fade(t, T.bit + 0.9, T.shannon, 0.6, 0.4)} />
      <Say text="bit" y={190} size={40} font={FONT_EN} italic spacing={8} color="rgba(255,226,170,0.85)" o={fade(t, T.bit + 1.3, T.shannon, 0.6, 0.4)} />
    </AbsoluteFill>
  );
};

// ───────── S07 香农：从琴键（0/1）一路向上到星空 ─────────
const BITS = (() => { const r = rng(1948); return Array.from({ length: 40 }, () => (r() > 0.5 ? "1" : "0")).join(" "); })();
export const S07: S = ({ t }) => {
  const k = easeInOut(between(t, T.shannon - 0.4, T.maxwell + 0.6));
  const typed = Math.floor(BITS.length * between(t, T.yesno, T.but + 1.2));
  return (
    <AbsoluteFill style={{ background: "#05060a", overflow: "hidden" }}>
      <Img src={P6("plate_L151_tall.jpg")} style={{ position: "absolute", left: 0, top: -(2358 - 1080) * (1 - k), width: 1920, height: 2358 }} />
      <Src text="Shannon, 1948《通信的数学理论》" o={fade(t, T.shannon + 0.5, T.yesno, 0.5, 0.4)} />
      <Aside6 text="（包括不想给人看的那张）" x={1260} y={760} o={fade(t, T.selfie + 1.3, T.yesno + 0.3, 0.3, 0.3)} />
      <Num text={BITS.slice(0, typed)} x={160} y={120} size={40} color="rgba(255,226,170,0.85)" o={fade(t, T.yesno, T.real + 0.8, 0.2, 0.6)} />
    </AbsoluteFill>
  );
};

// ───────── S08 麦克斯韦妖 ─────────
const MW0 = T.maxwell; // 模拟从这一镜开始计时
const WALL = T.door - MW0 + 0.1, RULE = T.fast - MW0;
export const S08: S = ({ t }) => (
  <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 55%, #121a2c 0%, #04060c 75%)" }}>
    <DemonBox tau={t - MW0} wallAt={WALL} ruleAt={RULE} eye={easeOut(between(t, T.demon, T.demon + 0.8))} labels={fade(t, T.free + 0.6, T.argue, 0.5, 0.5)} />
    <Src text="Maxwell, 1867（思想实验，粒子为代码模拟）" o={fade(t, T.maxwell + 0.5, T.door + 1, 0.5, 0.4)} />
    <Aside6 text="（热力学第二定律：？）" x={1180} y={210} o={fade(t, T.reverse + 0.3, T.argue + 0.6, 0.3, 0.3)} />
  </AbsoluteFill>
);

// ───────── S09 删除，要交热量（ESC 键） ─────────
export const S09: S = ({ t }) => {
  const puffs = [0, 1, 2, 3, 4, 5];
  return (
    <AbsoluteFill style={{ background: "#ececea" }}>
      <Plate6 src="plate_L166.jpg" t={t} t0={T.landauer} t1={T.bennett + 1} zoom={[1.0, 1.08]} ox={900} oy={420} />
      {puffs.map((i) => {
        const ph = ((t - T.erase) * 0.45 + i / puffs.length) % 1;
        const on = between(t, T.erase, T.erase + 0.6);
        return <div key={i} style={{ position: "absolute", left: 860 + 70 * Math.sin(i * 2.1 + t), top: 420 - ph * 300, width: 160, height: 160, marginLeft: -80, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,120,60,0.35), rgba(255,120,60,0) 70%)", opacity: on * Math.sin(ph * Math.PI), filter: "blur(10px)" }} />;
      })}
      <Say text="删除，要交热量。" y={130} size={60} color="rgba(36,30,24,0.92)" o={fade(t, T.erase + 0.3, T.bennett, 0.5, 0.3)} />
      <Src text="Landauer, 1961 · IBM" dark o={fade(t, T.landauer + 0.4, T.bennett, 0.5, 0.3)} />
    </AbsoluteFill>
  );
};

// ───────── S10 小妖精的记性：记满了就得删，一删热量就交回去 ─────────
const TAPE = { n: 24, x: 384, y: 905, w: 48, h: 50 };
const TAPE_BITS = (() => { const r = rng(82); return Array.from({ length: TAPE.n }, () => (r() > 0.5 ? "1" : "0")); })();
export const S10: S = ({ t }) => {
  const tau = T.cheat - MW0 + 1.4 + (t - T.bennett); // 接着上一回的模拟继续跑
  const filled = TAPE.n * between(t, T.remember + 0.3, T.full + 0.3);
  const er = between(t, T.delete + 0.3, T.delete + 1.9); // 从右往左删
  const eq = easeInOut(between(t, T.heat, T.heat + 1.6));
  const fullFlash = fade(t, T.full + 0.3, T.delete + 0.3, 0.2, 0.3);
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, #121a2c 0%, #04060c 75%)" }}>
      <AbsoluteFill style={{ transform: "translateY(-120px) scale(0.86)", transformOrigin: "960px 540px" }}>
        <DemonBox tau={tau} wallAt={WALL} ruleAt={RULE} eq={eq} />
      </AbsoluteFill>
      {Array.from({ length: TAPE.n }, (_, i) => {
        const on = clamp(filled - i);
        const gone = clamp(er * TAPE.n - (TAPE.n - 1 - i));
        const x = TAPE.x + i * TAPE.w;
        const puffK = clamp((t - (T.delete + 0.3 + ((TAPE.n - 1 - i) / TAPE.n) * 1.6)) / 1.6);
        return (
          <React.Fragment key={i}>
            <div style={{ position: "absolute", left: x, top: TAPE.y, width: TAPE.w - 4, height: TAPE.h, border: `1.5px solid rgba(${fullFlash > 0 ? "255,120,90" : "230,240,255"},${0.35 + 0.4 * fullFlash})`, borderRadius: 4, background: "rgba(255,255,255,0.03)" }} />
            <div style={{ position: "absolute", left: x, top: TAPE.y + 4, width: TAPE.w - 4, textAlign: "center", fontFamily: FONT_EN, fontSize: 36, color: "rgba(255,226,170,0.95)", opacity: on * (1 - gone) }}>{TAPE_BITS[i]}</div>
            {puffK > 0 && puffK < 1 && <div style={{ position: "absolute", left: x + TAPE.w / 2 - 40, top: TAPE.y - 30 - puffK * 160, width: 80, height: 80, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,110,50,0.55), rgba(255,110,50,0) 70%)", opacity: Math.sin(puffK * Math.PI), filter: "blur(6px)" }} />}
          </React.Fragment>
        );
      })}
      <Aside6 text="小妖精的记事本" x={TAPE.x} y={TAPE.y - 48} o={fade(t, T.remember + 0.2, T.delete, 0.4, 0.4) * 0.8} />
      <Aside6 text="（内存已满）" x={1270} y={TAPE.y - 48} o={fullFlash} />
      <Src text="Bennett, 1982" o={fade(t, T.bennett + 0.5, T.remember, 0.5, 0.3)} />
    </AbsoluteFill>
  );
};

// ───────── S11 小玻璃珠：真的量出这笔热量 ─────────
const WELL = { x0: 560, x1: 1360, y: 640, depth: 230 };
const U = (u: number, tilt: number) => (u * u - 1) ** 2 + 0.45 * tilt * (u + 1); // u ∈ [-1.5, 1.5]；tilt 把右坑（1）抬高
const wellY = (u: number, tilt: number) => WELL.y - WELL.depth * U(u, tilt) * 0.9;
const ux = (u: number) => (WELL.x0 + WELL.x1) / 2 + (u / 1.5) * ((WELL.x1 - WELL.x0) / 2);
export const S11: S = ({ t }) => {
  // 先在右边（1）的坑里抖，然后把右坑抬高，珠子滚到左边（0）——这就是“删掉一个比特”
  const tilt = easeInOut(between(t, T.bead + 0.9, T.bead + 1.9)) * (1 - easeInOut(between(t, T.bead + 3.0, T.bead + 4.0)));
  const roll = easeInOut(between(t, T.bead + 1.3, T.bead + 2.5));
  const jig = 0.06 * Math.sin(t * 23) + 0.04 * Math.sin(t * 37 + 1);
  const u = 1 + (-1 - 1) * roll + jig;
  const bx = ux(u), by = wellY(u, tilt) - 24;
  const pts = Array.from({ length: 121 }, (_, i) => { const v = -1.5 + (3.0 * i) / 120; return `${ux(v)},${wellY(v, tilt)}`; }).join(" ");
  const heat = fade(t, T.bead + 2.3, T.bead + 4.2, 0.2, 1.2);
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, #141c2e 0%, #04060c 80%)" }}>
      {/* 光镊：一束聚焦的激光拎着珠子 */}
      <div style={{ position: "absolute", left: bx - 70, top: 0, width: 140, height: by, background: "linear-gradient(180deg, rgba(120,255,170,0) 0%, rgba(120,255,170,0.12) 100%)", clipPath: "polygon(0 0, 100% 0, 58% 100%, 42% 100%)" }} />
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <polyline points={pts} fill="none" stroke="rgba(255,226,170,0.25)" strokeWidth={14} strokeLinecap="round" style={{ filter: "blur(6px)" }} />
        <polyline points={pts} fill="none" stroke="rgba(255,236,200,0.9)" strokeWidth={2.5} strokeLinecap="round" />
      </svg>
      <div style={{ position: "absolute", left: ux(-1) - 20, top: WELL.y + 30, fontFamily: FONT_EN, fontSize: 56, color: "rgba(255,236,200,0.8)" }}>0</div>
      <div style={{ position: "absolute", left: ux(1) - 14, top: WELL.y + 30, fontFamily: FONT_EN, fontSize: 56, color: "rgba(255,236,200,0.8)" }}>1</div>
      {heat > 0 && <div style={{ position: "absolute", left: ux(-1) - 110, top: WELL.y - 200 - 80 * between(t, T.bead + 2.3, T.bead + 4.2), width: 220, height: 220, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,110,50,0.5), rgba(255,110,50,0) 70%)", opacity: heat, filter: "blur(8px)" }} />}
      <div style={{ position: "absolute", left: bx - 24, top: by - 24, width: 48, height: 48, borderRadius: "50%", background: "radial-gradient(circle at 35% 30%, #ffffff 0%, rgba(210,235,255,0.75) 25%, rgba(120,160,200,0.35) 60%, rgba(60,90,130,0.6) 100%)", boxShadow: "0 0 24px rgba(180,220,255,0.5)" }} />
      <Say text="k T ln 2" y={130} size={64} font={FONT_EN} italic spacing={6} o={fade(t, T.little, T.chat, 0.5, 0.3)} />
      <Say text="≈ 3 × 10⁻²¹ 焦耳（室温）" y={220} size={34} spacing={4} color="rgba(255,236,200,0.8)" o={fade(t, T.little + 0.4, T.chat, 0.5, 0.3)} />
      <Src text="Bérut 等, Nature 483, 187（2012）· 示意" o={fade(t, T.y2012 + 0.5, T.little, 0.5, 0.3)} />
    </AbsoluteFill>
  );
};

// ───────── S12 宇宙收手续费 → 信息，是物理的 ─────────
export const S12: S = ({ t }) => {
  const dim = easeInOut(between(t, T.physical - 0.2, T.physical + 0.6));
  return (
    <AbsoluteFill style={{ background: "#7fb6d6" }}>
      <Plate6 src="plate_L198.jpg" t={t} t0={T.chat} t1={T.ok1} zoom={[1.0, 1.08]} ox={1200} oy={300} filter={`brightness(${1 - 0.55 * dim}) saturate(${1 - 0.4 * dim})`} />
      <PaperNote text={"宇宙 · 收款凭证\n删除聊天记录 × 1\n手续费：kT ln2"} x={1330} y={520} rot={3} size={28} o={fade(t, T.fee + 0.2, T.physical, 0.35, 0.3)} />
      <Aside6 text="（宇宙：已扣款）" x={1360} y={760} o={fade(t, T.fee + 1.1, T.physical, 0.3, 0.3)} />
      <Say text="信息，是物理的。" y={420} size={76} o={fade(t, T.physical + 0.6, T.ok1, 0.6, 0.3)} />
      <Say text="—— 兰道尔" y={540} size={32} color="rgba(255,236,200,0.8)" o={fade(t, T.physical + 1.0, T.ok1, 0.6, 0.3)} />
    </AbsoluteFill>
  );
};

// ───────── S13 验货单：第一条，对上了；第二条写上去 ─────────
export const S13 = ledgerShot(1.1, 440, 1.14, T.ok1, T.stone);

export { BOX, Stamp, FONT_KAI, FONT_SERIF };
