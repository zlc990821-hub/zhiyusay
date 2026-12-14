// EP08 cover: 暗处一个发光的超立方体影子（四维的东西投下的三维影子），下方一个铅笔画的小人抬头看着它。
import React from "react";
import "lxgw-wenkai-webfont/lxgwwenkai-regular.css";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { CoverLayout, CoverText } from "../components/CoverLayout";
import { loadFonts } from "../components/theme";
import { RoughDefs } from "../ep05/fx";
import { PolyShadow, Stick } from "./kit";

export const EP08_COVER: CoverText = {
  badge: "天元纪元 · 第8期",
  titleWide: ["四维空间，到底是什么样？"],
  titleTall: ["四维空间，", "到底是什么样？"],
  sub: "如果有四维生物，它看你是什么样？",
};
loadFonts(EP08_COVER.badge + EP08_COVER.titleTall.join("") + EP08_COVER.sub);

export const Cover08: React.FC = () => {
  const { width: W, height: H } = useVideoConfig();
  const tall = W / H < 1;
  const textBottom = H * (W / H < 0.6 ? 0.5 : tall ? 0.5 : 0.47);
  const avail = H - textBottom;
  const R = Math.min(W * 0.3, avail * 0.36);
  const cx = W / 2, cy = textBottom + avail * 0.42;
  const fh = R * 0.42;
  return (
    <CoverLayout text={EP08_COVER}>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 70% 60% at 50% 70%, #141a26 0%, #07090f 60%, #030407 100%)" }} />
      <RoughDefs />
      <AbsoluteFill style={{ background: `radial-gradient(circle at ${cx}px ${cy}px, rgba(255,210,140,0.22) 0%, rgba(255,180,90,0.05) ${R * 1.6}px, rgba(0,0,0,0) ${R * 2.4}px)` }} />
      <div style={{ position: "absolute", left: cx - 960, top: cy - 540, width: 1920, height: 1080 }}>
        <PolyShadow x={960} y={540} R={R} a={0.62} b={0.38} c={0.2} w={Math.max(2.4, R / 90)} glow={1.4} />
      </div>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <Stick cx={cx + R * 1.25} cy={H - avail * 0.06} h={fh} face={-1} color="rgba(250,246,236,0.9)" w={Math.max(3, fh / 40)} armUp={0.15} />
      </svg>
    </CoverLayout>
  );
};
