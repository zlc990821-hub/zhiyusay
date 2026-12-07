// 检查用：把正片冻结在若干时间点，一次渲染成一组静帧。
import React from "react";
import { useCurrentFrame } from "remotion";
import { EP05Body } from "./EP05";

export const STILL_TIMES: number[] = (typeof process !== "undefined" && process.env.REMOTION_STILLS ? process.env.REMOTION_STILLS : "261.5,262.5,264,290.5,291.6,292.8,293.3")
  .split(",").map(Number);

export const Stills: React.FC = () => {
  const f = useCurrentFrame();
  return <EP05Body frame={Math.round(STILL_TIMES[f] * 30)} audio={false} />;
};
