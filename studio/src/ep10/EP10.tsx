// EP10 第10期《情绪：是谁在替你做决定？》— 全部代码画（黑金细线）；无配乐（只有配音和动作音效）。
// 世界观：docs/天元世界观_心性体系.md（一个人四层：身 · 迹 · 我 · 观 + 小我）。分镜：episodes/EP10_情绪/SHOTLIST.md。
// 转场一律由可见元素衔接：光圈（从一个亮点长出来）、撕纸边、暖光扫过、镜头往上走一层（rise）、匹配剪辑回到那扇门（cut）。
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
import { Defs10, LayerMeter } from "./kit";
import { BODY_PT, S01, S02, S03, S04, S05 } from "./scenesA";
import { S06, S07, S08, S09, S10 } from "./scenesB";
import { HALO_PT, S11, S12, S13, S14, S15 } from "./scenesC";
import { SUBS, T, T_END } from "./timing";

export { EP10_DURATION } from "./timing";
/** 片长 = 剪好的配音（已含 6 秒尾巴）+ 1 秒 */
export const EP10_FULL = T_END + 1;

const loadExtraFonts = (text: string) => {
  if (typeof document === "undefined") return;
  const h = delayRender("ep10-fonts");
  Promise.all([
    document.fonts.load(`400 40px "LXGW WenKai"`, text),
  ]).then(() => continueRender(h)).catch(() => continueRender(h));
};

type Kind = "iris" | "tear" | "tearL" | "sweep" | "cut" | "rise";
type Shot = { a: number; C: React.FC<{ t: number }>; tin: Kind; dur?: number; x?: number; y?: number };

export const SHOTS: Shot[] = [
  { a: 0, C: S01, tin: "cut" },
  { a: T.think, C: S02, tin: "sweep" },
  { a: T.four, C: S03, tin: "iris", x: 960, y: 400 },
  { a: T.body + 0.2, C: S04, tin: "iris", x: BODY_PT.x, y: BODY_PT.y, dur: 1.2 },
  { a: T.same, C: S05, tin: "sweep" },
  { a: T.which, C: S06, tin: "rise" },
  { a: T.some, C: S07, tin: "iris", x: 960, y: 830 },
  { a: T.last2, C: S08, tin: "rise" },
  { a: T.words, C: S09, tin: "cut" },
  { a: T.whoDec, C: S10, tin: "sweep" },
  { a: T.better, C: S11, tin: "tear" },
  { a: T.how, C: S12, tin: "rise" },
  { a: T.tryIt, C: S13, tin: "iris", x: HALO_PT.x, y: HALO_PT.y },
  { a: T.sci, C: S14, tin: "sweep" },
  { a: T.next, C: S15, tin: "iris", x: 960, y: 340 },
];

const TAGS: Tag[] = [
  { layer: "T", in: T.four + 0.3, out: T.body - 0.2 },
  { layer: "S", in: T.cant + 0.2, out: T.which - 0.2 },
  { layer: "S", in: T.some + 0.2, out: T.last2 - 0.2 },
  { layer: "T", in: T.last2 + 0.2, out: T.better - 0.2 },
  { layer: "S", in: T.patient, out: T.how - 0.2 },
  { layer: "T", in: T.how + 0.2, out: T.sci - 0.2 },
  { layer: "S", in: T.sci + 0.3, out: T.what - 0.2 },
  { layer: "T", in: T.what + 0.2, out: T.next - 0.2 },
];

/** 左侧“讲到哪一层”（LayerMeter 收 身,迹,我,观 的顺序） */
const Meter: React.FC<{ t: number }> = ({ t }) => {
  const seg = (a: number, b: number) => clamp((t - a) / 0.5) * (1 - clamp((t - b + 0.3) / 0.5));
  const on = [0, 0, seg(T.last2 + 0.4, T.words), seg(T.how + 0.4, T.tryIt)];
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

export const EP10Body: React.FC<{ frame: number; audio?: boolean }> = ({ frame, audio = true }) => {
  const { fps } = useVideoConfig();
  const t = frame / fps;
  useMemo(() => { loadFonts(FONT_TEXT); loadExtraFonts(SCREEN_TEXT); }, []);
  return (
    <AbsoluteFill style={{ background: "#020308", fontVariantNumeric: "lining-nums" }}>
      <RoughDefs />
      <Defs10 />
      <ShotLayer t={t} />
      <Finish frame={frame} vignette={0.42} grain={0.1} warm={0.04} />
      <Meter t={t} />
      <LayerTags tags={TAGS} />
      <SubLine t={t} />
      <AbsoluteFill style={{ background: "#020308", opacity: Math.max(1 - clamp(t / 0.4), clamp((t - (EP10_FULL - 0.8)) / 0.8)) }} />
      {audio && <Audio src={staticFile("EP10_情绪/audio/mix.wav")} />}
    </AbsoluteFill>
  );
};

export const EP10: React.FC = () => <EP10Body frame={useCurrentFrame()} />;
