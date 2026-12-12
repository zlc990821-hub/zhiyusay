// EP07 cover: the old cinema (L208); on the curtain-screen, the sleeper on the cloud (L193); a light sits on one seat.
import React from "react";
import "lxgw-wenkai-webfont/lxgwwenkai-regular.css";
import { AbsoluteFill, Img, useVideoConfig } from "remotion";
import { CoverLayout, CoverText } from "../components/CoverLayout";
import { loadFonts } from "../components/theme";
import { Orb, P7, SCREEN, SEAT } from "./kit";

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
  // 银幕尺寸：占下半部分可用高度的一半左右，宽度不超过画面 0.8
  const sw = Math.min(W * 0.8, ((avail * 0.5) * SCREEN.w) / SCREEN.h);
  const f = Math.max(sw / SCREEN.w, (W / 1920) * 1.03); // 照片至少铺满画面宽度
  // 银幕顶在钩子句下面；横版里再往上提一点，保证那个亮着的座位留在画面里
  const py = Math.min(textBottom + avail * 0.06 - SCREEN.y0 * f, H - 90 - SEAT.y * f);
  const sTop = py + SCREEN.y0 * f;
  const px = W / 2 - SCREEN.cx * f;
  const sc = Math.max(SCREEN.w / 1920, SCREEN.h / 1080);
  return (
    <CoverLayout text={EP07_COVER}>
      <AbsoluteFill style={{ background: "#030305" }} />
      <div style={{ position: "absolute", left: px, top: py, width: 1920 * f, height: 1080 * f }}>
        <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, transform: `scale(${f})`, transformOrigin: "0 0" }}>
          <Img src={P7("plate_L208.jpg")} style={{ position: "absolute", width: 1920, height: 1080, filter: "brightness(0.8) saturate(0.85)" }} />
          <div style={{ position: "absolute", left: SCREEN.x0, top: SCREEN.y0, width: SCREEN.w, height: SCREEN.h, overflow: "hidden", boxShadow: "0 0 40px rgba(160,180,230,0.35)" }}>
            <Img src={P7("plate_L193.jpg")} style={{ position: "absolute", left: (SCREEN.w - 1920 * sc) / 2, top: (SCREEN.h - 1080 * sc) / 2, width: 1920, height: 1080, transform: `scale(${sc})`, transformOrigin: "0 0" }} />
          </div>
          <div style={{ position: "absolute", left: SEAT.x - 220, top: SEAT.y - 150, width: 440, height: 300, borderRadius: "50%", background: "radial-gradient(ellipse, rgba(255,210,140,0.5) 0%, rgba(255,180,90,0.12) 45%, rgba(0,0,0,0) 70%)", mixBlendMode: "screen" }} />
          <Orb x={SEAT.x} y={SEAT.y - 8} r={12} on={1} />
        </div>
      </div>
      {/* 上半部分压黑：字落在暗处；照片上沿柔和地融进黑里 */}
      <AbsoluteFill style={{ background: `linear-gradient(to bottom, #030305 0px, #030305 ${Math.max(0, py + 60 * f)}px, rgba(3,3,5,0.55) ${sTop - 20 * f}px, rgba(3,3,5,0) ${sTop + 40 * f}px)` }} />
    </CoverLayout>
  );
};
