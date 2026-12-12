// EP07 cover: a dark cinema with one empty seat; on the screen, the sleeper on the cloud (S03 / S34 key image).
import React from "react";
import "lxgw-wenkai-webfont/lxgwwenkai-regular.css";
import { AbsoluteFill, Img, useVideoConfig } from "remotion";
import { CoverLayout, CoverText } from "../components/CoverLayout";
import { loadFonts } from "../components/theme";
import { Orb, P7 } from "./kit";

export const EP07_COVER: CoverText = {
  badge: "天元纪元 · 第7期",
  titleWide: ["人为什么会做梦？"],
  titleTall: ["人为什么", "会做梦？"],
  sub: "你睡着了，那这场梦是谁在看？",
};
loadFonts(EP07_COVER.badge + EP07_COVER.titleTall.join("") + EP07_COVER.sub);

export const Cover07: React.FC = () => {
  const { width: W, height: H } = useVideoConfig();
  const tall = W / H < 1;
  const textBottom = H * (W / H < 0.6 ? 0.6 : tall ? 0.56 : 0.46);
  const avail = H - textBottom;
  let sh = avail * 0.62, sw = (sh * 16) / 9;
  if (sw > W * 0.86) { sw = W * 0.86; sh = (sw * 9) / 16; }
  const seatH = sh * 0.6, seatW = sh * 0.5;
  const top = textBottom + (avail - sh - seatH * 0.85) / 2;
  const L = (W - sw) / 2;
  const seatTop = top + sh * 0.86;
  return (
    <CoverLayout text={EP07_COVER}>
      <AbsoluteFill style={{ background: "repeating-linear-gradient(90deg, #0b0a10 0px, #120f17 34px, #08070c 68px)" }} />
      <div style={{ position: "absolute", left: W / 2 - sw, top: top - sh * 0.3, width: sw * 2, height: sh * 1.8, background: "radial-gradient(ellipse, rgba(140,160,215,0.2), rgba(0,0,0,0) 62%)" }} />
      <div style={{ position: "absolute", left: L, top, width: sw, height: sh, overflow: "hidden", boxShadow: "0 0 80px rgba(160,180,230,0.3)" }}>
        <Img src={P7("plate_L193.jpg")} style={{ width: sw, height: sh, objectFit: "cover", filter: "brightness(1.05)" }} />
      </div>
      <div style={{ position: "absolute", left: 0, top: top + sh, width: W, height: H - top - sh, background: "linear-gradient(to bottom, rgba(120,140,190,0.12), rgba(0,0,0,0))" }} />
      <div style={{ position: "absolute", left: W / 2 - seatW * 1.2, top: seatTop - seatH * 0.2, width: seatW * 2.4, height: seatH * 1.6, borderRadius: "50%", background: "radial-gradient(ellipse, rgba(255,210,140,0.35) 0%, rgba(255,180,90,0.08) 45%, rgba(0,0,0,0) 70%)" }} />
      <div style={{ position: "absolute", left: W / 2 - seatW / 2, top: seatTop, width: seatW, height: seatH, borderRadius: `${seatW * 0.23}px ${seatW * 0.23}px ${seatW * 0.09}px ${seatW * 0.09}px`, background: "linear-gradient(to bottom, #1c1418, #0b080b)", boxShadow: "inset 0 3px 0 rgba(190,205,245,0.6)" }} />
      <div style={{ position: "absolute", left: W / 2 - seatW * 0.39, top: seatTop + seatH * 0.1, width: seatW * 0.78, height: seatH * 0.88, borderRadius: `${seatW * 0.19}px ${seatW * 0.19}px ${seatW * 0.07}px ${seatW * 0.07}px`, background: "linear-gradient(to bottom, #3a1f26, #160c10)" }} />
      <Orb x={W / 2} y={seatTop - sh * 0.05} r={Math.max(8, sh * 0.025)} on={1} />
    </CoverLayout>
  );
};
