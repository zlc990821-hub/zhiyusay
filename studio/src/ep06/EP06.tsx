// EP06 第6期《宇宙，会不会是一台计算机？》— 风格 D「真实之美」+ 超现实拼贴；无配乐（只有配音和动作音效）。
// 分镜：episodes/EP06_计算/SHOTLIST.md。每个镜头锚在字幕行上（timing.ts）。
// 转场一律由可见元素衔接：光圈（从一个亮点长出来）、撕纸边、暖光扫过、镜头连续横移。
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
import { S01, S02, S03, S04, S05, S06, S07, S08, S09, S10, S11, S12, S13 } from "./scenesA";
import { S14, S15, S16, S17, S18, S19, S20, S21, S22, S23, S24, S25, S25b, S26, S27, S28, S29, S30, S31, S32, S33, S33b, S34 } from "./scenesB";
import { SUBS, T, T_END } from "./timing";

export { EP06_DURATION } from "./timing";
/** 片长 = 剪好的配音（已含 6 秒尾巴）+ 1 秒 */
export const EP06_FULL = T_END + 1;

const loadExtraFonts = (text: string) => {
  if (typeof document === "undefined") return;
  const h = delayRender("ep06-fonts");
  Promise.all([
    document.fonts.load(`400 40px "LXGW WenKai"`, text),
    document.fonts.load(`400 40px "Cormorant Garamond"`, "It from bit. 0123456789 kTln"),
    document.fonts.load(`italic 400 40px "Cormorant Garamond"`, "Nature isn't classical, dammit. It from bit. kTln2"),
  ]).then(() => continueRender(h)).catch(() => continueRender(h));
};

type Kind = "iris" | "tear" | "tearL" | "sweep" | "cut" | "push";
type Shot = { a: number; C: React.FC<{ t: number }>; tin: Kind; dur?: number; x?: number; y?: number };

const Black: React.FC<{ t: number }> = () => <AbsoluteFill style={{ background: "#020308" }} />;

export const SHOTS: Shot[] = [
  { a: -10, C: Black, tin: "cut" },
  { a: 0, C: S01, tin: "iris", x: 980, y: 650, dur: 1.3 },
  { a: T.gpu, C: S02, tin: "iris", x: 985, y: 700 },
  { a: T.ep, C: S03, tin: "sweep" },
  { a: T.q1, C: S04, tin: "tear" },
  { a: T.game, C: S05, tin: "tearL" },
  { a: T.bit, C: S06, tin: "iris", x: 960, y: 540 },
  { a: T.shannon, C: S07, tin: "sweep" },
  { a: T.maxwell, C: S08, tin: "tear" },
  { a: T.landauer, C: S09, tin: "sweep" },
  { a: T.bennett, C: S10, tin: "tearL" },
  { a: T.y2012, C: S11, tin: "iris", x: 1227, y: 616 },
  { a: T.chat, C: S12, tin: "tear" },
  { a: T.ok1, C: S13, tin: "tearL" },
  { a: T.stone, C: S14, tin: "tear" },
  { a: T.lloyd, C: S15, tin: "sweep" },
  { a: T.wheeler, C: S16, tin: "iris", x: 1180, y: 600 },
  { a: T.ok2, C: S17, tin: "tearL" },
  { a: T.lastEp, C: S18, tin: "tear" },
  { a: T.feynman, C: S19, tin: "iris", x: 960, y: 500 },
  { a: T.burn, C: S20, tin: "iris", x: 960, y: 470 },
  { a: T.bad3, C: S21, tin: "tear" },
  { a: T.fsaid, C: S22, tin: "tearL" },
  { a: T.toss, C: S23, tin: "iris", x: 800, y: 275 },
  { a: T.more, C: S24, tin: "sweep" },
  { a: T.three, C: S25, tin: "tear" },
  { a: T.q4, C: S25b, tin: "tearL" },
  { a: T.y2012b, C: S26, tin: "tear" },
  { a: T.inside, C: S27, tin: "iris", x: 960, y: 540 },
  { a: T.woke, C: S28, tin: "push" },
  { a: T.descartes, C: S29, tin: "sweep" },
  { a: T.ruler, C: S30, tin: "tearL" },
  { a: T.back, C: S31, tin: "iris", x: 960, y: 560 },
  { a: T.four, C: S32, tin: "tear" },
  { a: T.whose, C: S33, tin: "tearL" },
  { a: T.untold, C: S33b, tin: "sweep" },
  { a: T.dunno, C: S34, tin: "push" },
];

const TAGS: Tag[] = [
  { layer: "E", in: 0.6, out: T.q1 - 0.3 },
  { layer: "S", in: T.q1 + 0.3, out: T.maxwell - 0.2 },
  { layer: "E", in: T.maxwell + 0.3, out: T.landauer - 0.2 },
  { layer: "S", in: T.landauer + 0.3, out: T.wheeler - 0.2 },
  { layer: "P", in: T.wheeler + 0.3, out: T.ok2 - 0.2 },
  { layer: "S", in: T.q3 + 0.3, out: T.toss - 0.2 },
  { layer: "P", in: T.toss + 0.3, out: T.q4 - 0.2 },
  { layer: "S", in: T.q4 + 0.3, out: T.inside - 0.2 },
  { layer: "H", in: T.inside + 0.3, out: T.descartes - 0.2 },
  { layer: "P", in: T.descartes + 0.3, out: T.back - 0.2 },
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

const ShotLayer: React.FC<{ t: number }> = ({ t }) => {
  let i = SHOTS.length - 1;
  while (i > 0 && t < SHOTS[i].a) i--;
  const cur = SHOTS[i], prev = SHOTS[i - 1];
  const dur = cur.dur ?? (cur.tin === "push" ? 0.9 : cur.tin === "cut" ? 0 : 1.0);
  const p = dur > 0 ? clamp((t - cur.a) / dur) : 1;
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

export const EP06Body: React.FC<{ frame: number; audio?: boolean }> = ({ frame, audio = true }) => {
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
      <AbsoluteFill style={{ background: "#020308", opacity: clamp((t - (EP06_FULL - 0.8)) / 0.8) }} />
      {audio && <Audio src={staticFile("EP06_计算/audio/mix.wav")} />}
    </AbsoluteFill>
  );
};

export const EP06: React.FC = () => <EP06Body frame={useCurrentFrame()} />;
