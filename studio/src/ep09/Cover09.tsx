// EP09 cover: 一个用往事小照片拼成的人，胸口里一团小火还亮着（小我是往事拼的；火 = 我，一直都在）。
import React from "react";
import "lxgw-wenkai-webfont/lxgwwenkai-regular.css";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { CoverLayout, CoverText } from "../components/CoverLayout";
import { loadFonts } from "../components/theme";
import { RoughDefs } from "../ep05/fx";
import { Cocoon } from "./scenesB";

export const EP09_COVER: CoverText = {
  badge: "天元纪元 · 第9期",
  titleWide: ["记忆没了，我还是我吗？"],
  titleTall: ["记忆没了，", "我还是我吗？"],
  sub: "记忆全没了，你还剩下什么？",
};
loadFonts(EP09_COVER.badge + EP09_COVER.titleTall.join("") + EP09_COVER.sub);

export const Cover09: React.FC = () => {
  const { width: W, height: H } = useVideoConfig();
  const tall = W / H < 1;
  const textBottom = H * (W / H < 0.6 ? 0.5 : tall ? 0.5 : 0.47);
  const avail = H - textBottom;
  const s = (avail * 0.94) / 720;
  const cx = W / 2, top = textBottom + avail * 0.02;
  return (
    <CoverLayout text={EP09_COVER}>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 70% 60% at 50% 72%, #2a1d12 0%, #0d0907 60%, #040303 100%)" }} />
      <RoughDefs />
      <div style={{ position: "absolute", left: cx - 960 * s, top: top - 190 * s, width: 1920, height: 1080, transform: `scale(${s})`, transformOrigin: "0 0" }}>
        <Cocoon t={0.3} build={1} scatter={0} fade={0.15} glow={0.5} />
      </div>
    </CoverLayout>
  );
};
