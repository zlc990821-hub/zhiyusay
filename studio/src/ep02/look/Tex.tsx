// 预渲染贴图：第 0~6 帧是 7 种胶片颗粒（透明底），第 7 帧是宣纸。
// 用法（在 studio/ 下）：node tools/ep02_tex.mjs —— 输出到 public/ep02/tex/
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { GrainRaw, PaperRaw } from "./kit";

export const Ep02Tex: React.FC = () => {
  const f = useCurrentFrame();
  return f < 7 ? <AbsoluteFill><GrainRaw seed={f} /></AbsoluteFill> : <PaperRaw />;
};
