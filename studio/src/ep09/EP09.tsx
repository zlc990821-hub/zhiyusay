// EP09 第9期《记忆没了，我还是我吗？》（第二季开篇）— 风格 D「真实之美」；无配乐（只有配音和动作音效）。
// 世界观：docs/天元世界观_心性体系.md（一个人四层：身 · 迹 · 我 · 观）。分镜：episodes/EP09_记忆/SHOTLIST.md。
// 转场一律由可见元素衔接：光圈（从一个亮点长出来）、撕纸边、暖光扫过、镜头往上走一层（rise）。
import React, { useMemo } from "react";
import "lxgw-wenkai-webfont/lxgwwenkai-regular.css";
import "@fontsource/cormorant-garamond/400.css";
import "@fontsource/cormorant-garamond/400-italic.css";
import { AbsoluteFill, Audio, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { clamp, easeInOut } from "../components/anim";
import { FONT_SANS, loadFonts } from "../components/theme";
import { LayerTags, Tag } from "../components/LayerTag";
import { Finish } from "../ep05/collage";
import { IrisRing, irisClip, RoughDefs, SweepBeam, sweepClip, TearEdge, tearClip } from "../ep05/fx";
import { SCREEN_TEXT } from "./fonttext";
import { LayerMeter } from "./kit";
import { BODY_PT, S01, S02, S03, S04, S05, S06, S07, S08, SKY } from "./scenesA";
import { HALO_PT, MIRROR, S09, S10, S11, S12, S13, S14, S15, S16 } from "./scenesB";
import { S17, S18, S19, S20, S21, S22 } from "./scenesC";
import { layerY } from "./person";
import { SUBS, T, T_END } from "./timing";

export { EP09_DURATION } from "./timing";
/** 片长 = 剪好的配音（已含 6 秒尾巴）+ 1 秒 */
export const EP09_FULL = T_END + 1;

const loadExtraFonts = (text: string) => {
  if (typeof document === "undefined") return;
  const h = delayRender("ep09-fonts");
  Promise.all([
    document.fonts.load(`400 40px "LXGW WenKai"`, text),
      ]).then(() => continueRender(h)).catch(() => continueRender(h));
};

type Kind = "iris" | "tear" | "tearL" | "sweep" | "cut" | "rise";
type Shot = { a: number; C: React.FC<{ t: number }>; tin: Kind; dur?: number; x?: number; y?: number };

const Black: React.FC<{ t: number }> = () => <AbsoluteFill style={{ background: "#020308" }} />;

export const SHOTS: Shot[] = [
  { a: -10, C: Black, tin: "cut" },
  { a: 0, C: S01, tin: "iris", x: SKY.x, y: SKY.y, dur: 1.6 },
  { a: T.split, C: S02, tin: "sweep" },
  { a: T.four, C: S03, tin: "iris", x: 960, y: 560 },
  { a: T.body + 1.5, C: S04, tin: "iris", x: BODY_PT.x, y: BODY_PT.y, dur: 1.2 },
  { a: T.beat + 1.3, C: S05, tin: "sweep" },
  { a: T.trace, C: S06, tin: "rise" },
  { a: T.inTime, C: S07, tin: "tear" },
  { a: T.self, C: S08, tin: "rise" },
  { a: T.guan, C: S09, tin: "rise" },
  { a: T.flower, C: S10, tin: "sweep" },
  { a: T.notTime, C: S11, tin: "iris", x: HALO_PT.x, y: HALO_PT.y },
  { a: T.problem, C: S12, tin: "tear" },
  { a: T.built, C: S13, tin: "iris", x: MIRROR.x, y: MIRROR.y },
  { a: T.what, C: S14, tin: "sweep" },
  { a: T.piano, C: S15, tin: "iris", x: 960, y: layerY(3) },
  { a: T.selfStays, C: S14, tin: "tearL" },
  { a: T.scatter, C: S16, tin: "iris", x: 960, y: layerY(1) },
  { a: T.sci, C: S17, tin: "sweep" },
  { a: T.patients, C: S18, tin: "tear" },
  { a: T.untest, C: S19, tin: "sweep" },
  { a: T.change, C: S20, tin: "iris", x: 960, y: 520 },
  { a: T.someday, C: S21, tin: "tear" },
  { a: T.dunno - 0.3, C: S22, tin: "rise", dur: 1.6 },
];

const TAGS: Tag[] = [
  { layer: "T", in: T.four + 0.3, out: T.sci - 0.2 },
  { layer: "S", in: T.sci + 0.3, out: T.untest - 0.2 },
  { layer: "T", in: T.untest + 0.2, out: T.change - 0.2 },
];

/** 左侧“讲到哪一层”（观,我,迹,身 的亮度；LayerMeter 收 身,迹,我,观 的顺序） */
const Meter: React.FC<{ t: number }> = ({ t }) => {
  const seg = (a: number, b: number) => clamp((t - a) / 0.5) * (1 - clamp((t - b + 0.3) / 0.5));
  const on = [Math.max(seg(T.body + 2.2, T.trace), seg(T.piano + 0.6, T.selfStays)), seg(T.trace, T.inTime), seg(T.self, T.guan), seg(T.guan, T.notTime)];
  const o = Math.max(...on);
  if (o <= 0) return null;
  return <LayerMeter on={on} o={o} />;
};

const SubLine: React.FC<{ t: number }> = ({ t }) => {
  const s = SUBS.find((x) => t >= x.start && t < x.end);
  if (!s) return null;
  const o = Math.min(1, (t - s.start) / 0.15, (s.end - t) / 0.15);
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 70 }}>
      <div style={{ fontFamily: FONT_SANS, fontWeight: 500, fontSize: 46, letterSpacing: 2, color: "#fbf8f1", opacity: o, textShadow: "0 0 14px rgba(0,0,0,0.65), 0 2px 4px rgba(0,0,0,0.6)", maxWidth: 1600, textAlign: "center", lineHeight: 1.4,
        padding: "4px 26px", borderRadius: 10, background: "rgba(10,10,12,0.42)", boxShadow: "0 0 30px 10px rgba(10,10,12,0.22)" }}>{s.text}</div>
    </AbsoluteFill>
  );
};

/** 画面比这句话早 LEAD 秒开始换（先看到，再听到） */
export const LEAD = 0.3;
const DUR: Record<Kind, number> = { iris: 1.4, tear: 1.3, tearL: 1.3, sweep: 1.5, rise: 1.4, cut: 0 };
export const shotStart = (s: Shot) => (s.a > 1 && s.dur === undefined ? s.a - LEAD : s.a);
const ShotLayer: React.FC<{ t: number }> = ({ t }) => {
  let i = SHOTS.length - 1;
  while (i > 0 && t < shotStart(SHOTS[i])) i--;
  const cur = SHOTS[i], prev = SHOTS[i - 1];
  const dur = cur.dur ?? DUR[cur.tin];
  const p = dur > 0 ? clamp((t - shotStart(cur)) / dur) : 1;
  const C = cur.C;
  if (p >= 1 || !prev) return <C t={t} />;
  const P = prev.C;
  if (cur.tin === "rise") {
    // 镜头跟着飞走的钥匙往上走：旧画面往下滑出，新画面从上方落下
    const k = easeInOut(p);
    return (
      <>
        <AbsoluteFill style={{ transform: `translateY(${1080 * k}px)` }}><P t={t} /></AbsoluteFill>
        <AbsoluteFill style={{ transform: `translateY(${-1080 * (1 - k)}px)` }}><C t={t} /></AbsoluteFill>
      </>
    );
  }
  let clip = "", overlay: React.ReactNode = null;
  if (cur.tin === "iris") {
    const r = irisClip(p, cur.x ?? 960, cur.y ?? 540);
    clip = r.clipPath;
    overlay = <IrisRing R={r.ring} x={cur.x ?? 960} y={cur.y ?? 540} o={1 - p} />;
  } else if (cur.tin === "tear" || cur.tin === "tearL") {
    const r = tearClip(p, cur.tin === "tear" ? 1 : -1);
    clip = r.clipPath;
    overlay = <TearEdge X={r.X} o={1} />;
  } else if (cur.tin === "sweep") {
    const r = sweepClip(p);
    clip = r.clipPath;
    overlay = <SweepBeam X={r.X} o={Math.min(1, 4 * p, 4 * (1 - p))} />;
  }
  return (
    <>
      <P t={t} />
      <AbsoluteFill style={{ clipPath: clip }}><C t={t} /></AbsoluteFill>
      {overlay}
    </>
  );
};

const FONT_TEXT = SUBS.map((s) => s.text).join("") + SCREEN_TEXT;

export const EP09Body: React.FC<{ frame: number; audio?: boolean }> = ({ frame, audio = true }) => {
  const { fps } = useVideoConfig();
  const t = frame / fps;
  useMemo(() => { loadFonts(FONT_TEXT); loadExtraFonts(SCREEN_TEXT); }, []);
  return (
    <AbsoluteFill style={{ background: "#020308", fontVariantNumeric: "lining-nums" }}>
      <RoughDefs />
      <ShotLayer t={t} />
      <Finish frame={frame} vignette={0.42} grain={0.1} warm={0.04} />
      <Meter t={t} />
      <LayerTags tags={TAGS} />
      <SubLine t={t} />
      <AbsoluteFill style={{ background: "#020308", opacity: clamp((t - (EP09_FULL - 0.8)) / 0.8) }} />
      {audio && <Audio src={staticFile("EP09_记忆/audio/mix.wav")} />}
    </AbsoluteFill>
  );
};

export const EP09: React.FC = () => <EP09Body frame={useCurrentFrame()} />;
