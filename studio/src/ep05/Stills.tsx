// 检查用：把正片冻结在若干时间点，一次渲染成一组静帧。
import React from "react";
import { useCurrentFrame } from "remotion";
import { EP05Body } from "./EP05";

export const STILL_TIMES: number[] = (typeof process !== "undefined" && process.env.REMOTION_STILLS ? process.env.REMOTION_STILLS : "4.5,9,12.5,40,44,63.5,67,93,97,101.5,106,127,128.5,176,179,186,287,289")
  .split(",").map(Number);

export const Stills: React.FC = () => {
  const f = useCurrentFrame();
  return <EP05Body frame={Math.round(STILL_TIMES[f] * 30)} audio={false} />;
};
