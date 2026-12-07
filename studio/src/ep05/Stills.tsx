// 检查用：把正片冻结在若干时间点，一次渲染成一组静帧。
import React from "react";
import { useCurrentFrame } from "remotion";
import { EP05Body } from "./EP05";

export const STILL_TIMES: number[] = (typeof process !== "undefined" && process.env.REMOTION_STILLS ? process.env.REMOTION_STILLS : "48,64,78.5,87,92,97,167,195,216,220,224,229,233.5,259,262.5,291.5,303,306,308.5,313,316,320.5,61.5,199")
  .split(",").map(Number);

export const Stills: React.FC = () => {
  const f = useCurrentFrame();
  return <EP05Body frame={Math.round(STILL_TIMES[f] * 30)} audio={false} />;
};
