// EP05 第5期《量子力学里，“观察”到底改变了什么？》— 风格 D「真实之美」+ 超现实拼贴（素材库 library/）。
// 分镜：episodes/EP05_观察/SHOTLIST.md。每个镜头锚在字幕行上（timing.ts）。
// 转场一律由可见元素衔接：光圈（从一个亮点长出来）、撕纸边、暖光扫过、镜头连续横移、匹配剪辑。
import React, { useMemo } from "react";
import "lxgw-wenkai-webfont/lxgwwenkai-regular.css";
import "@fontsource/cormorant-garamond/400.css";
import { AbsoluteFill, Audio, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { clamp, easeInOut } from "../components/anim";
import { FONT_SANS, loadFonts } from "../components/theme";
import { LayerTags, Tag } from "../components/LayerTag";
import { Finish } from "./collage";
import { IrisRing, irisClip, RoughDefs, SweepBeam, sweepClip, TearEdge, tearClip } from "./fx";
import { S01, S04, S05, S06a, S06b, S06c, S07, S08, S09, S10, S10b, S11 } from "./scenesA";
import { S12, S13, S14, S15, S16a, S16b, S17a, S17b, S17c, S18, S19a, S19b, S20a, S20b, S20c, S20d, S20e, S20f, S21, S22 } from "./scenesB";
import { SUBS, T, T_END } from "./timing";

export { EP05_DURATION } from "./timing";
/** 片长 = 配音 + 3 秒片尾（下一期预告只出字） */
export const EP05_FULL = T_END + 3;

const loadExtraFonts = (text: string) => {
  if (typeof document === "undefined") return;
  const h = delayRender("ep05-fonts");
  Promise.all([document.fonts.load(`400 40px "LXGW WenKai"`, text), document.fonts.load(`400 40px "Cormorant Garamond"`, "Esse est percipi.")])
    .then(() => continueRender(h)).catch(() => continueRender(h));
};

type Kind = "iris" | "tear" | "tearL" | "sweep" | "cut" | "push";
type Shot = { a: number; C: React.FC<{ t: number }>; tin: Kind; dur?: number; x?: number; y?: number };

const Black: React.FC<{ t: number }> = () => <AbsoluteFill style={{ background: "#020308" }} />;

export const SHOTS: Shot[] = [
  { a: -10, C: Black, tin: "cut" },
  { a: 0, C: S01, tin: "sweep", dur: 1.1 },
  { a: T.ep, C: S04, tin: "iris", x: 960, y: 520 },
  { a: T.how, C: S05, tin: "iris", x: 1210, y: 640 },
  { a: T.wave, C: S06a, tin: "cut" },
  { a: T.both, C: S06b, tin: "tear" },
  { a: T.team, C: S06c, tin: "push" },
  { a: T.det, C: S07, tin: "tearL" },
  { a: T.tono, C: S08, tin: "sweep" },
  { a: T.why, C: S09, tin: "push" },
  { a: T.people, C: S10, tin: "tear" },
  { a: T.care, C: S10b, tin: "sweep" },
  { a: T.touch, C: S11, tin: "iris", x: 300, y: 556 },
  { a: T.y2003, C: S12, tin: "push" },
  { a: T.notLook, C: S13, tin: "iris", x: 960, y: 560 },
  { a: T.key, C: S14, tin: "sweep" },
  { a: T.insole, C: S15, tin: "tear" },
  { a: T.einstein, C: S16a, tin: "iris", x: 960, y: 440 },
  { a: T.today, C: S16b, tin: "iris", x: 960, y: 440 },
  { a: T.eastWest, C: S17a, tin: "iris", x: 960, y: 540 },
  { a: T.wang, C: S17b, tin: "push" },
  { a: T.wangSaid, C: S17c, tin: "push" },
  { a: T.berk, C: S18, tin: "iris", x: 960, y: 620 },
  { a: T.phys, C: S19a, tin: "sweep" },
  { a: T.same, C: S19b, tin: "tear" },
  { a: T.solved, C: S20a, tin: "iris", x: 960, y: 540 },
  { a: T.knew, C: S20b, tin: "tear" },
  { a: T.collapse, C: S20c, tin: "iris", x: 1430, y: 470 },
  { a: T.all, C: S20d, tin: "push" },
  { a: T.otherW, C: S20e, tin: "tearL" },
  { a: T.argue, C: S20f, tin: "sweep" },
  { a: T.back, C: S21, tin: "iris", x: 960, y: 540 },
  { a: T.whyThis, C: S22, tin: "iris", x: 1210, y: 640 },
];

const TAGS: Tag[] = [
  { layer: "S", in: T.how + 0.4, out: T.eastWest - 0.3 },
  { layer: "H", in: T.wang + 0.3, out: T.berk - 0.2 },
  { layer: "P", in: T.berk + 0.3, out: T.phys - 0.2 },
  { layer: "S", in: T.phys + 0.3, out: T.another },
  { layer: "H", in: T.another + 0.2, out: T.same - 0.2 },
  { layer: "S", in: T.knew + 0.3, out: T.thanks },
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

const FONT_TEXT = SUBS.map((s) => s.text).join("") +
  "量子力学证明了你一看现实就变了电子我什么都没干这一期观察到底改变了什么它确实结果者≠一颗、……波？跟自己卷乱跑站好被盯上外村彰·1989依据等年论文的实验用代码重现数字为数" +
  "左右都有份谁意识维格纳大佬也会改主意没人看记录一束光可以个探测器屋子空气维也纳2003Hornberger大学富勒烯C₇₀气体退相干示意观察者登记表眼睛脑子固定住址无在" +
  "不是碰撞留下夜晚地球NASABlackMarble不能你翻那空钥匙15世纪大都会艺术博物馆CC0确实很量子散步到一半开始拷问同事月亮只有时候才存吗爱因斯坦与派斯剪影用阳光天天照尘埃撞够LRO/SVSCGIMoonKit" +
  "这花自开落于我心亦何相关宋人雪中观梅13你未此汝同归寂来则颜色时明白起传习录阳明王冕香断桥14Esseestpercipi存在就是感知乔治贝克莱1710花不管美心学物理仿范宽山水12初界还" +
  "解开吗说法一塌缩二多世界感谢支？百年争对错下宇宙会台计算机继续探索科学古籍哲学";

export const EP05Body: React.FC<{ frame: number; audio?: boolean }> = ({ frame, audio = true }) => {
  const { fps } = useVideoConfig();
  const t = frame / fps;
  useMemo(() => { loadFonts(FONT_TEXT); loadExtraFonts("这花自开落于我心亦何相关你未看此时与汝同归寂来则颜色一明白起传习录阳塌缩多世界退相干隐变量？……"); }, []);
  return (
    <AbsoluteFill style={{ background: "#020308" }}>
      <RoughDefs />
      <ShotLayer t={t} />
      <Finish frame={frame} vignette={0.42} grain={0.1} warm={0.05} />
      <LayerTags tags={TAGS} />
      <SubLine t={t} />
      <AbsoluteFill style={{ background: "#020308", opacity: clamp((t - (EP05_FULL - 0.6)) / 0.6) }} />
      {audio && <Audio src={staticFile("EP05_观察/audio/mix.wav")} />}
    </AbsoluteFill>
  );
};

export const EP05: React.FC = () => <EP05Body frame={useCurrentFrame()} />;
