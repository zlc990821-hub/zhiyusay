// 检查用：把正片冻结在若干时间点，一次渲染成一组静帧（REMOTION_STILLS="1.5,9,..."）。
import React from "react";
import { useCurrentFrame } from "remotion";
import { EP07Body } from "./EP07";

export const STILL_TIMES_07: number[] = (typeof process !== "undefined" && process.env.REMOTION_STILLS ? process.env.REMOTION_STILLS : "3,10,20,24")
  .split(",").map(Number);

export const Stills07: React.FC = () => {
  const f = useCurrentFrame();
  return <EP07Body frame={Math.round(STILL_TIMES_07[f] * 30)} audio={false} />;
};
