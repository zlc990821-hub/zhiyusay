// EP08 第8期《四维空间，到底是什么样？》（第一季终章）— 风格 D「真实之美」+ 铅笔纸面；无配乐（只有配音和动作音效）。
// 分镜：episodes/EP08_高维/SHOTLIST.md。每个镜头锚在字幕行上（timing.ts）。
// 转场一律由可见元素衔接：光圈（从一个亮点长出来）、撕纸边、暖光扫过、镜头跟着钥匙上移。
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
import { S01, S02, S03, S04, S06 } from "./scenesA";
import { BALL_US, S07, S08, S09 } from "./scenesB";
import { AX0, S10, S10b, S11, S12, S13, S14, S15, S16 } from "./scenesC";
import { LAMP, S17, S18, S19, S20, S20b, S21, S21b } from "./scenesD";
import { SUBS, T, T_END } from "./timing";

export { EP08_DURATION } from "./timing";
/** 片长 = 剪好的配音（已含 6 秒尾巴）+ 1 秒 */
export const EP08_FULL = T_END + 1;

const loadExtraFonts = (text: string) => {
  if (typeof document === "undefined") return;
  const h = delayRender("ep08-fonts");
  Promise.all([
    document.fonts.load(`400 40px "LXGW WenKai"`, text),
    document.fonts.load(`400 40px "Cormorant Garamond"`, "FLATLAND Ludwig Schläfli 1884 ?"),
    document.fonts.load(`italic 400 40px "Cormorant Garamond"`, "A Romance of Many Dimensions"),
  ]).then(() => continueRender(h)).catch(() => continueRender(h));
};

type Kind = "iris" | "tear" | "tearL" | "sweep" | "cut" | "rise";
type Shot = { a: number; C: React.FC<{ t: number }>; tin: Kind; dur?: number; x?: number; y?: number };

const Black: React.FC<{ t: number }> = () => <AbsoluteFill style={{ background: "#020308" }} />;

export const SHOTS: Shot[] = [
  { a: -10, C: Black, tin: "cut" },
  { a: 0, C: S01, tin: "iris", x: 960, y: 235, dur: 1.4 },
  { a: T.paperLike, C: S02, tin: "sweep" },
  { a: T.door, C: S03, tin: "iris", x: 960, y: 300 },
  { a: T.ep, C: S04, tin: "rise", dur: 1.6 },
  { a: T.y1884, C: S06, tin: "tear" },
  { a: T.hero, C: S07, tin: "iris", x: 960, y: 540 },
  { a: T.ask, C: S08, tin: "sweep" },
  { a: T.us, C: S09, tin: "iris", x: BALL_US.x, y: BALL_US.y },
  { a: T.zz, C: S10, tin: "tear" },
  { a: T.three, C: S10b, tin: "tearL" },
  { a: T.room, C: S11, tin: "iris", x: AX0.x, y: AX0.y },
  { a: T.trick, C: S12, tin: "sweep" },
  { a: T.you, C: S13, tin: "tear" },
  { a: T.worse, C: S14, tin: "iris", x: 917, y: 425 },
  { a: T.santi, C: S15, tin: "tearL" },
  { a: T.painting, C: S16, tin: "iris", x: 960, y: 520 },
  { a: T.exist, C: S17, tin: "sweep" },
  { a: T.special, C: S18, tin: "tear" },
  { a: T.small, C: S19, tin: "iris", x: 960, y: 540 },
  { a: T.never, C: S20, tin: "sweep" },
  { a: T.pen, C: S20b, tin: "iris", x: LAMP.x, y: LAMP.y },
  { a: T.next, C: S21, tin: "tearL" },
  { a: T.lookDown - 0.4, C: S21b, tin: "iris", x: 960, y: 540, dur: 2.0 },
];

const TAGS: Tag[] = [
  { layer: "E", in: T.noRush + 0.3, out: T.sameEnd - 0.2 },
  { layer: "H", in: T.zz + 0.3, out: T.three - 0.2 },
  { layer: "E", in: T.room + 0.3, out: T.worse - 0.2 },
  { layer: "S", in: T.worse + 0.3, out: T.santi - 0.2 },
  { layer: "T", in: T.bold + 0.1, out: T.exist - 0.2 },
  { layer: "S", in: T.exist + 0.3, out: T.next - 0.2 },
];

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

export const EP08Body: React.FC<{ frame: number; audio?: boolean }> = ({ frame, audio = true }) => {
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
      <AbsoluteFill style={{ background: "#020308", opacity: clamp((t - (EP08_FULL - 0.8)) / 0.8) }} />
      {audio && <Audio src={staticFile("EP08_高维/audio/mix.wav")} />}
    </AbsoluteFill>
  );
};

export const EP08: React.FC = () => <EP08Body frame={useCurrentFrame()} />;
