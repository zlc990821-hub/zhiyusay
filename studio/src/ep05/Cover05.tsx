// EP05 cover: the interference fringes (dot by dot, the episode's key image) with the collage boy watching from below.
import React from "react";
import { AbsoluteFill, Img, useVideoConfig } from "remotion";
import { CoverLayout, CoverText } from "../components/CoverLayout";
import { loadFonts } from "../components/theme";
import { PACK } from "./collage";
import { Dots } from "./fx";

export const EP05_COVER: CoverText = {
  badge: "天元纪元 · 第5期",
  titleWide: ["“观察”到底改变了什么？"],
  titleTall: ["“观察”", "到底改变了什么？"],
  sub: "你一看，电子就变了？",
};
loadFonts(EP05_COVER.badge + EP05_COVER.titleTall.join("") + EP05_COVER.sub);

const BOY_AR = 1625 / 2068;

export const Cover05: React.FC = () => {
  const { width, height } = useVideoConfig();
  const tall = width / height < 1;
  // fringes fill the lower part, centred
  const dw = Math.round(Math.min(width * 1.05, height * 1.5));
  const dh = Math.round(height * (tall ? 0.5 : 0.56));
  const dTop = height - dh - height * 0.02;
  // the boy: head-and-shoulders cut off by the bottom edge, looking down into the fringes
  const bh = height * (tall ? 0.3 : 0.38);
  const bw = bh * BOY_AR;
  return (
    <CoverLayout text={EP05_COVER}>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 78%, #17233d 0%, #0a1020 45%, #03050b 100%)" }} />
      <div style={{ position: "absolute", left: (width - dw) / 2, top: dTop, width: dw, height: dh, WebkitMaskImage: "radial-gradient(ellipse 50% 50% at 50% 50%, #000 55%, transparent 100%)" }}>
        <Dots w={dw} h={dh} n={tall ? 7000 : 6000} V={1} seed={5} size={tall ? 0.7 : 0.42} />
      </div>
      <div style={{ position: "absolute", left: (width - bw) / 2, top: height - bh * 0.62, width: bw, height: bh }}>
        <Img src={PACK("cut_L045.png")} style={{ width: "100%", height: "100%", filter: "brightness(0.78) contrast(1.05) saturate(0.8) drop-shadow(0 -6px 26px rgba(255,200,120,0.45))" }} />
      </div>
    </CoverLayout>
  );
};
