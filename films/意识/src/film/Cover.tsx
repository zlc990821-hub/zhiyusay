// 封面：顶上那颗光球，千万缕光垂向一片人，其中一缕穿过「意识」两个字，连到最前面这个人的眼睛。
// 三个尺寸共用一份：画面按 1920×1080 设计，居中放进 w×h；主体和大字都在中间 1080 宽里，裁成竖版也不丢。
import React, {useLayoutEffect, useRef} from 'react';
import {AbsoluteFill} from 'remotion';
import {FontGate} from '../engine/Fonts';
import {LookCtx, LOOKS} from '../engine/look';
import {hash} from '../engine/motion';
import {FILM} from './film';
import {figurePaths} from './light';
import {MOONC, Plane, dot, drawEmit, drawFigureLite, drawPlane, drawSphere, drawStrand, eyeOf, figure, pp, standing} from './world';

const T = 300; // 画面里「时间」取一个固定值，光尘和光纹停在好看的位置
const PS: Plane = {cx: 960, yn: 1080, yf: 780, wn: 1500, wf: 640};
const SB = {x: 960, y: 170, r: 92};
const FRONT = standing(960, 1075, 330);
const [FX, FY] = eyeOf(FRONT);
const CROWD = (() => {
  const out: {fig: ReturnType<typeof figurePaths>; ex: number; ey: number}[] = [];
  for (let i = 0; i < 60; i++) {
    const u = hash(i * 2.3) * 1.9 - 0.95;
    const v = 0.12 + hash(i * 5.7) * 0.85;
    if (Math.abs(u) < 0.2 && v < 0.5) continue;
    const [x, y, s] = pp(PS, u, v);
    const h = 110 * s;
    const fig = figurePaths(Math.round(x), Math.round(y - h), Math.round((h / 962) * 1000) / 1000);
    const [ex, ey] = eyeOf(fig);
    out.push({fig, ex, ey});
  }
  return out.sort((a, b) => a.fig.feetY - b.fig.feetY);
})();

function art(g: CanvasRenderingContext2D, w: number, h: number) {
  g.setTransform(1, 0, 0, 1, 0, 0);
  const bg = g.createRadialGradient(w / 2, h * 0.3, 0, w / 2, h * 0.3, Math.max(w, h) * 0.8);
  bg.addColorStop(0, '#1B1812');
  bg.addColorStop(1, '#0B0A08');
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  g.setTransform(1, 0, 0, 1, (w - 1920) / 2, (h - 1080) / 2);
  dot(g, 960, 160, 760, MOONC, 0.16);
  // 地面往近处多铺一截：竖版封面下面多出来的部分也有地面（两条边和 PS 在同一直线上）
  drawPlane(g, {cx: 960, yn: 1480, yf: 780, wn: 2647, wf: 640}, 0.7, T, 18);
  g.save();
  g.globalCompositeOperation = 'lighter';
  CROWD.forEach(({ex, ey}) => {
    g.strokeStyle = `rgba(${MOONC},0.2)`;
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(SB.x + (ex - 960) * 0.08, SB.y + SB.r * 0.8);
    g.lineTo(ex, ey);
    g.stroke();
  });
  g.restore();
  CROWD.forEach(({fig, ex, ey}) => {
    drawFigureLite(g, fig, 0.9, undefined, 0.3);
    dot(g, ex, ey, 10 + 80 * fig.s, '235,245,255', 0.9);
  });
  // 光尘
  for (let i = 0; i < 50; i++) {
    dot(g, 960 + (hash(i * 7.7) - 0.5) * 1900, hash(i * 3.1) * 1080, 3 + hash(i) * 5, MOONC, 0.25 + 0.3 * hash(i * 1.9));
  }
  figure(g, FRONT, 1, T, 1, 0.25);
  drawStrand(g, SB.x, SB.y + SB.r, FX, FY, 1, T, 1, 3);
  dot(g, FX, FY, 70, '235,245,255', 0.8);
  drawEmit(g, SB.x, SB.y, SB.r, T, 0, 0.7, 0.53, 420);
  drawSphere(g, SB.x, SB.y, SB.r, T, 1, 0.4, 0.6);
  // 「意识」两个字压在光上：给字后面垫一层暗，让字清楚
  const sh = g.createRadialGradient(960, 470, 0, 960, 470, 420);
  sh.addColorStop(0, 'rgba(11,10,8,0.7)');
  sh.addColorStop(1, 'rgba(11,10,8,0)');
  g.fillStyle = sh;
  g.fillRect(0, 0, 1920, 1080);
}

const Art: React.FC<{w: number; h: number}> = ({w, h}) => {
  const L = LOOKS[FILM.look];
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const g = ref.current?.getContext('2d');
    if (g) art(g, w, h);
  }, [w, h]);
  const oy = (h - 1080) / 2;
  return (
    <AbsoluteFill style={{background: '#0B0A08', overflow: 'hidden'}}>
      <canvas ref={ref} width={w} height={h} style={{position: 'absolute', left: 0, top: 0, width: w, height: h}} />
      <div style={{position: 'absolute', left: 0, right: 0, top: oy + 330, textAlign: 'center'}}>
        <div style={{fontFamily: L.font.title, fontWeight: 900, fontSize: 210, lineHeight: '230px', color: L.ink, letterSpacing: '0.12em', paddingLeft: '0.12em', textShadow: '0 0 40px rgba(232,190,114,0.55), 0 6px 40px rgba(11,10,8,0.95)'}}>意识</div>
        <div style={{marginTop: 26, fontFamily: L.font.title, fontWeight: 700, fontSize: 64, color: '#BFD9FF', letterSpacing: '0.06em', textShadow: '0 2px 24px rgba(11,10,8,1), 0 0 30px rgba(11,10,8,1)'}}>
          你睡着的时候，它去了哪里？
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const Cover: React.FC<{w: number; h: number}> = ({w, h}) => (
  <LookCtx.Provider value={LOOKS[FILM.look]}>
    <FontGate>
      <Art w={w} h={h} />
    </FontGate>
  </LookCtx.Provider>
);
