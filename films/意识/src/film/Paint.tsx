// 一整屏的画布：每帧用 draw(g, t) 重画。t 是全片时间（秒），和音乐的节拍表同一把尺子。
import React, {useLayoutEffect, useRef} from 'react';
import {useCurrentFrame} from 'remotion';

export const Paint: React.FC<{draw: (g: CanvasRenderingContext2D, t: number, f: number) => void; from: number}> = ({draw, from}) => {
  const f = useCurrentFrame();
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = ref.current;
    if (!c) return;
    const g = c.getContext('2d')!;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, 1920, 1080);
    // 软件渲染下全透明的画布有时不刷新：画一个看不见的像素
    g.fillStyle = 'rgba(0,0,0,0.004)';
    g.fillRect(0, 0, 1, 1);
    draw(g, (from + f) / 30, f);
  }, [f, draw, from]);
  return <canvas ref={ref} width={1920} height={1080} style={{position: 'absolute', left: 0, top: 0, width: 1920, height: 1080}} />;
};
