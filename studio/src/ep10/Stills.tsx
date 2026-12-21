// 检查用：把正片冻结在若干时间点，一次渲染成一组静帧（REMOTION_STILLS="1.5,9,..."）。
import React from "react";
import { useCurrentFrame } from "remotion";
import { EP10Body } from "./EP10";

export const STILL_TIMES_10: number[] = (typeof process !== "undefined" && process.env.REMOTION_STILLS ? process.env.REMOTION_STILLS : "3,10,20,24")
  .split(",").map(Number);

export const Stills10: React.FC = () => {
  const f = useCurrentFrame();
  return <EP10Body frame={Math.round(STILL_TIMES_10[f] * 30)} audio={false} />;
};
