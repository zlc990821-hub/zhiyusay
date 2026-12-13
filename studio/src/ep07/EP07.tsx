// EP07 第7期《人为什么会做梦？》— 风格 D「真实之美」+ 超现实拼贴；无配乐（只有配音和动作音效）。
// 分镜：episodes/EP07_梦/SHOTLIST.md。每个镜头锚在字幕行上（timing.ts）。
// 转场一律由可见元素衔接：光圈（从一个亮点长出来）、撕纸边、暖光扫过、镜头连续横移。
import React, { useMemo } from "react";
import "lxgw-wenkai-webfont/lxgwwenkai-regular.css";
import "@fontsource/cormorant-garamond/400.css";
import { AbsoluteFill, Audio, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { clamp, easeInOut } from "../components/anim";
import { FONT_SANS, loadFonts } from "../components/theme";
import { LayerTags, Tag } from "../components/LayerTag";
import { Finish } from "../ep05/collage";
import { IrisRing, irisClip, RoughDefs, SweepBeam, sweepClip, TearEdge, tearClip } from "../ep05/fx";
import { SCREEN_TEXT } from "./fonttext";
import { S01, S02, S03, S05, S06, S07, S08, S10, S11, S12, S13, S14, S16, S17, S18, S19, S20, EYES, examPos } from "./scenesA";
import { S22, S23, S24, S25, S26, S27, S28, S29, S29b, S30, S31, S32, S33, S34, S36, END_IRIS, HOT_XY, MOON } from "./scenesB";
import { SUBS, T, T_END } from "./timing";

export { EP07_DURATION } from "./timing";
/** 片长 = 剪好的配音（已含 6 秒尾巴）+ 1 秒 */
export const EP07_FULL = T_END + 1;

const loadExtraFonts = (text: string) => {
  if (typeof document === "undefined") return;
  const h = delayRender("ep07-fonts");
  Promise.all([
    document.fonts.load(`400 40px "LXGW WenKai"`, text),
    document.fonts.load(`400 40px "Cormorant Garamond"`, "1921 1–2% ≈ 0123456789"),
  ]).then(() => continueRender(h)).catch(() => continueRender(h));
};

type Kind = "iris" | "tear" | "tearL" | "sweep" | "cut" | "push";
type Shot = { a: number; C: React.FC<{ t: number }>; tin: Kind; dur?: number; x?: number; y?: number };

const Black: React.FC<{ t: number }> = () => <AbsoluteFill style={{ background: "#020308" }} />;
const e0 = examPos(T.weird);

export const SHOTS: Shot[] = [
  { a: -10, C: Black, tin: "cut" },
  { a: 0, C: S01, tin: "iris", x: 900, y: 500, dur: 1.4 },
  { a: T.weird, C: S02, tin: "iris", x: e0.x, y: e0.y },
  { a: T.ep, C: S03, tin: "sweep" },
  { a: T.one, C: S05, tin: "tear" },
  { a: T.y1951, C: S06, tin: "iris", x: 960, y: 540 },
  { a: T.look, C: S07, tin: "sweep" },
  { a: T.remName, C: S08, tin: "iris", x: EYES[1][0], y: EYES[1][1] - 40 },
  { a: T.body, C: S10, tin: "tear" },
  { a: T.cat, C: S11, tin: "tearL" },
  { a: T.out1 + 0.5, C: S12, tin: "tear" },
  { a: T.s2, C: S13, tin: "iris", x: 960, y: 540 },
  { a: T.scan, C: S14, tin: "sweep" },
  { a: T.zz, C: S16, tin: "tearL" },
  { a: T.out2, C: S17, tin: "tear" },
  { a: T.s3, C: S18, tin: "iris", x: 960, y: 540 },
  { a: T.riyou, C: S19, tin: "push" },
  { a: T.test, C: S20, tin: "tear" },
  { a: T.what, C: S22, tin: "sweep" },
  { a: T.store, C: S23, tin: "iris", x: 490, y: 375 },
  { a: T.practice, C: S24, tin: "tearL" },
  { a: T.digest, C: S25, tin: "sweep" },
  { a: T.far, C: S26, tin: "iris", x: 960, y: 540 },
  { a: T.loewi, C: S27, tin: "tear" },
  { a: T.sum, C: S28, tin: "tearL" },
  { a: T.back, C: S29, tin: "tear" },
  { a: T.movie, C: S29b, tin: "iris", x: 960, y: 540 },
  { a: T.y2017, C: S30, tin: "sweep" },
  { a: T.watcher, C: S31, tin: "iris", x: HOT_XY.x, y: HOT_XY.y },
  { a: T.zz2q - 0.8, C: S32, tin: "sweep" },
  { a: T.hun, C: S33, tin: "tear" },
  { a: T.maybe, C: S34, tin: "iris", x: 956, y: 270 },
  { a: END_IRIS, C: S36, tin: "iris", x: MOON.x, y: MOON.y, dur: 2.0 },
];

const TAGS: Tag[] = [
  { layer: "S", in: T.s1 + 0.3, out: T.zz - 0.2 },
  { layer: "H", in: T.zz + 0.3, out: T.out2 - 0.2 },
  { layer: "S", in: T.out2 + 0.3, out: T.zz2 - 0.2 },
  { layer: "H", in: T.zz2q - 0.4, out: T.guess - 0.2 },
  { layer: "T", in: T.guess + 0.1, out: T.next - 0.2 },
];

const SubLine: React.FC<{ t: number }> = ({ t }) => {
  const s = SUBS.find((x) => t >= x.start && t < x.end);
  if (!s) return null;
  const o = Math.min(1, (t - s.start) / 0.15, (s.end - t) / 0.15);
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 70 }}>
      <div style={{ fontFamily: FONT_SANS, fontWeight: 500, fontSize: 46, letterSpacing: 2, color: "#fbf8f1", opacity: o, textShadow: "0 0 14px rgba(0,0,0,0.65), 0 2px 4px rgba(0,0,0,0.6)", maxWidth: 1600, textAlign: "center", lineHeight: 1.4 }}>{s.text}</div>
    </AbsoluteFill>
  );
};

/** 画面比这句话早 LEAD 秒开始换（先看到，再听到），转场也放慢，不让画面赶着字跑 */
export const LEAD = 0.3;
const DUR: Record<Kind, number> = { iris: 1.4, tear: 1.3, tearL: 1.3, sweep: 1.5, push: 1.2, cut: 0 };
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
  if (cur.tin === "push") {
    const k = easeInOut(p);
    return (
      <>
        <AbsoluteFill style={{ transform: `translateX(${-1920 * k}px)` }}><P t={t} /></AbsoluteFill>
        <AbsoluteFill style={{ transform: `translateX(${1920 * (1 - k)}px)` }}><C t={t} /></AbsoluteFill>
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

export const EP07Body: React.FC<{ frame: number; audio?: boolean }> = ({ frame, audio = true }) => {
  const { fps } = useVideoConfig();
  const t = frame / fps;
  useMemo(() => { loadFonts(FONT_TEXT); loadExtraFonts(SCREEN_TEXT); }, []);
  return (
    <AbsoluteFill style={{ background: "#020308", fontVariantNumeric: "lining-nums" }}>
      <RoughDefs />
      <ShotLayer t={t} />
      <Finish frame={frame} vignette={0.42} grain={0.1} warm={0.04} />
      <LayerTags tags={TAGS} />
      <SubLine t={t} />
      <AbsoluteFill style={{ background: "#020308", opacity: clamp((t - (EP07_FULL - 0.8)) / 0.8) }} />
      {audio && <Audio src={staticFile("EP07_梦/audio/mix.wav")} />}
    </AbsoluteFill>
  );
};

export const EP07: React.FC = () => <EP07Body frame={useCurrentFrame()} />;
