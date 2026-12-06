// EP04 cover: the simulated ink drop (a real fluid-simulation frame, gold on deep water) under CoverLayout typography.
import React from "react";
import { AbsoluteFill, Img, staticFile, useVideoConfig } from "remotion";
import { CoverLayout, CoverText } from "../components/CoverLayout";
import { loadFonts } from "../components/theme";

export const EP04_COVER: CoverText = {
  badge: "天元纪元 · 第4期",
  titleWide: ["时间，为什么只能向前？"],
  titleTall: ["时间，", "为什么只能向前？"],
  sub: "倒放的墨，你一眼就知道是假的",
};
loadFonts(EP04_COVER.badge + EP04_COVER.titleTall.join("") + EP04_COVER.sub);

const KEY_AR = 748 / 857; // key visual height / width

export const Cover04: React.FC = () => {
  const { width, height } = useVideoConfig();
  const ar = width / height;
  // the ink fills key-image rows 0.41–0.84 and columns 0.25–0.75: size it to fill the lower half of the frame
  const h = Math.min(1.23 * height, 1.7 * width * KEY_AR);
  const w = h / KEY_AR;
  const top = height * (ar < 1 ? 0.93 : 0.95) - 0.84 * h;
  return (
    <CoverLayout text={EP04_COVER}>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, #0d1a2e 0%, #061021 45%, #02050b 100%)" }} />
      <AbsoluteFill style={{ background: "conic-gradient(from 160deg at 50% -30%, rgba(0,0,0,0) 0deg, rgba(120,170,230,0.07) 8deg, rgba(0,0,0,0) 14deg, rgba(120,170,230,0.05) 22deg, rgba(0,0,0,0) 30deg, rgba(120,170,230,0.06) 38deg, rgba(0,0,0,0) 46deg)" }} />
      <Img src={staticFile("EP04_时间/cover/key_ink.png")} style={{ position: "absolute", left: (width - w) / 2, top, width: w, height: h, mixBlendMode: "screen", filter: "brightness(1.25)" }} />
    </CoverLayout>
  );
};
