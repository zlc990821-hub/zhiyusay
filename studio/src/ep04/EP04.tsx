// EP04 第4期《时间，为什么只能向前？》— style C+. Shot list: episodes/EP04_时间/SHOTLIST.md
// 3D layer (Scene): simulated ink, particles, bloom, gold ↔ xuan-paper grade. Screen layer (Overlay): diagrams and type.
// All times are anchored to subtitle lines (timing.ts), so re-timing the voice only needs align_subs.py.
import React, { useMemo } from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { fade } from "../components/anim";
import { FONT_SANS, loadFonts } from "../components/theme";
import { LayerTags, Tag } from "../components/LayerTag";
import { Scene, paperCover } from "./Scene";
import { HIDE_SUBS, Overlay, palette } from "./Overlay";
import { SUBS, T } from "./timing";

export { EP04_DURATION } from "./timing";

const TAGS: Tag[] = [
  { layer: "S", in: T.balls + 0.3, out: T.conf - 0.4 },
  { layer: "H", in: T.conf + 0.3, out: T.why2 },
  { layer: "S", in: T.why2, out: T.some },
  { layer: "P", in: T.some, out: T.seng - 0.3 },
  { layer: "H", in: T.seng + 0.3, out: T.notPred },
  { layer: "P", in: T.notPred, out: T.argue + 2.2 },
  { layer: "P", in: T.aug, out: T.today2 },
];

const SubLine: React.FC<{ t: number; paper: number }> = ({ t, paper }) => {
  const s = SUBS.find((x) => t >= x.start && t < x.end && !HIDE_SUBS.includes(x.text));
  if (!s) return null;
  const o = Math.min(1, (t - s.start) / 0.15, (s.end - t) / 0.15);
  const pal = palette(paper);
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 92 }}>
      <div style={{ fontFamily: FONT_SANS, fontWeight: 500, fontSize: 46, letterSpacing: 2, color: pal.text, opacity: o, textShadow: pal.halo, maxWidth: 1500, textAlign: "center", lineHeight: 1.4 }}>{s.text}</div>
    </AbsoluteFill>
  );
};

const FONT_TEXT = SUBS.map((s) => s.text).join("") +
  "天元纪元·第4期时间为什么只能向前？正放倒放慢放牛顿运动定律能量守恒动量守恒流体力学方程倒过来照样成立第二定律把时间倒过来方程一模一样" +
  "整整齐齐的顺序只有1种52张牌乱的排法一副牌68位数地球上的原子约51位数已洗次洗回新牌0整齐条路乱数不清的路熵=乱的方式有多少" +
  "玻尔兹曼1902公有领域1844–1906洛施密特1821–1895维也纳可逆性佯谬1876每一步正着倒着都成立熵↑?W刻在墓碑上太阳约50亿年后熄灭" +
  "138亿年前起伏约十万分之一↩第1期讲过的数字对引力来说均匀低熵《孔子生平》图册（局部）大都会艺术博物馆CC0逝者如斯夫不舍昼夜论语子罕高处低处新牌今天高熵" +
  "←刚才有人走过明天的脚印熵增加的方向=留下记录的方向1955年3月米凯莱贝索1873–1955爱因斯坦的老朋友15日去世O.J.Turner摄" +
  "——致贝索家人的信21日中译4月18日空间→A处闪光B处静止的人的现在同时运动的人先于未来过去←过去的页你正读到的这一页" +
  "僧肇384–414肇论物不迁论江河竞注而不流约400年相隔1500年时间在流还是一切都在至今仍在争论J.内夫斯圣奥古斯丁在海边1640–60奥古斯丁354–430忏悔录卷十一" +
  "不知道所以继续探索下一期量子力学里观察到底改变了什么科学古籍哲学";

export const EP04: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  useMemo(() => loadFonts(FONT_TEXT), []);
  const paper = paperCover(t);
  return (
    <AbsoluteFill style={{ background: "#05070c" }}>
      <ThreeCanvas flat width={1920} height={1080} camera={{ fov: 34, position: [0, 0, 6] }} gl={{ antialias: false, powerPreference: "high-performance" }}>
        <Scene t={t} frame={frame} />
      </ThreeCanvas>
      <Overlay t={t} paper={paper} />
      <div style={{ opacity: 1 - fade(t, 0, 0.01) * 0 }}><LayerTags tags={TAGS} /></div>
      <SubLine t={t} paper={paper} />
      <Audio src={staticFile("EP04_时间/audio/mix.wav")} />
    </AbsoluteFill>
  );
};
