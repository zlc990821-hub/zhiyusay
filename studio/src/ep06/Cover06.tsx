// EP06 cover: the old computer floating among the stars, the universe glowing on its screen (S03 key image).
import React from "react";
import "lxgw-wenkai-webfont/lxgwwenkai-regular.css";
import { AbsoluteFill, Img, useVideoConfig } from "remotion";
import { rng } from "../components/anim";
import { CoverLayout, CoverText } from "../components/CoverLayout";
import { loadFonts } from "../components/theme";
import { Bit, P6 } from "./kit";

export const EP06_COVER: CoverText = {
  badge: "天元纪元 · 第6期",
  titleWide: ["宇宙，会不会是一台计算机？"],
  titleTall: ["宇宙，会不会是", "一台计算机？"],
  sub: "你现在，就活在一台电脑里？",
};
loadFonts(EP06_COVER.badge + EP06_COVER.titleTall.join("") + EP06_COVER.sub);

const Stars: React.FC<{ w: number; h: number; n: number; seed: number }> = ({ w, h, n, seed }) => {
  const r = rng(seed);
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const x = r() * w, y = r() * h, s = 0.6 + r() * 1.8, a = r();
        return <div key={i} style={{ position: "absolute", left: x, top: y, width: s, height: s, borderRadius: "50%", background: a > 0.85 ? "#ffe6b8" : "#fff", opacity: 0.25 + 0.6 * a }} />;
      })}
    </>
  );
};

export const Cover06: React.FC = () => {
  const { width, height } = useVideoConfig();
  const tall = width / height < 1;
  const ph = height * (tall ? 0.42 : 0.5); // computer height
  const k = ph / 634, pw = 664 * k;
  const left = (width - pw) / 2, top = height - ph - height * (tall ? 0.06 : 0.03);
  const scr = { x: left + 145 * k, y: top + 32 * k, w: 258 * k, h: 224 * k };
  return (
    <CoverLayout text={EP06_COVER}>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 75%, #13204a 0%, #070b1c 50%, #020308 100%)" }}>
        <Stars w={width} h={height} n={Math.round((width * height) / 5000)} seed={6} />
      </AbsoluteFill>
      <div style={{ position: "absolute", left: width / 2 - pw, top: top - ph * 0.1, width: pw * 2, height: ph * 1.3, background: "radial-gradient(ellipse, rgba(120,160,255,0.22), rgba(0,0,0,0) 62%)" }} />
      <Img src={P6("cut_L047.png")} style={{ position: "absolute", left, top, height: ph, filter: "brightness(0.85) saturate(0.85)" }} />
      <div style={{ position: "absolute", left: scr.x, top: scr.y, width: scr.w, height: scr.h, overflow: "hidden", borderRadius: 18 * k * 1.6, background: "radial-gradient(ellipse at 50% 45%, #1d3170 0%, #050a1c 100%)" }}>
        <Stars w={scr.w} h={scr.h} n={70} seed={11} />
        <Bit x={scr.w * 0.6} y={scr.h * 0.4} r={Math.max(4, scr.w * 0.025)} on={1} />
        <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse, rgba(0,0,0,0) 55%, rgba(0,0,0,0.55) 100%)", boxShadow: "inset 0 0 30px rgba(140,180,255,0.35)" }} />
      </div>
    </CoverLayout>
  );
};
