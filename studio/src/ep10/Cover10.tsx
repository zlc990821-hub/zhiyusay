// EP10 cover: 一扇关着的门，门缝漏光，门底下塞出一封信（情绪是来送信的）。全部代码画。
import React from "react";
import "lxgw-wenkai-webfont/lxgwwenkai-regular.css";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { CoverLayout, CoverText } from "../components/CoverLayout";
import { loadFonts } from "../components/theme";
import { RoughDefs } from "../ep05/fx";
import { Defs10, Door, Envelope, Svg } from "./kit";

export const EP10_COVER: CoverText = {
  badge: "天元纪元 · 第10期",
  titleWide: ["情绪：是谁在替你做决定？"],
  titleTall: ["情绪：", "是谁在替你做决定？"],
  sub: "话说出口的那一秒，做决定的是谁？",
};
loadFonts(EP10_COVER.badge + EP10_COVER.titleTall.join("") + EP10_COVER.sub);

export const Cover10: React.FC = () => {
  const { width: W, height: H } = useVideoConfig();
  const tall = W / H < 1;
  const textBottom = H * (W / H < 0.6 ? 0.5 : tall ? 0.5 : 0.47);
  const avail = H - textBottom;
  const s = (avail * 0.9) / 700;
  const cx = W / 2, top = textBottom + avail * 0.04;
  return (
    <CoverLayout text={EP10_COVER}>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 70% 60% at 50% 74%, #2a1f14 0%, #0b0a08 60%, #050404 100%)" }} />
      <RoughDefs />
      <Defs10 />
      <div style={{ position: "absolute", left: cx - 960 * s, top: top - 250 * s, width: 1920, height: 1080, transform: `scale(${s})`, transformOrigin: "0 0" }}>
        <Door x={960} y={500} w={320} h={560} open={0} crack={0.95} />
        <Svg><Envelope x={960} y={840} w={300} glow={1} /></Svg>
      </div>
    </CoverLayout>
  );
};
