// 标题：开场那一圈光环接过来，那一点升到环顶，「意识」在环里亮起来。落在第 9 小节的重拍上。
import React, {useCallback} from 'react';
import {AbsoluteFill} from 'remotion';
import {useScene} from '../../engine/Film';
import {useLook} from '../../engine/look';
import {ease, keyed, ramp} from '../../engine/motion';
import {BEAT, FPS} from '../beats';
import {Paint} from '../Paint';
import {G, drawObserver, drawRing} from '../light';
import {RING_R, RING_Y} from './Hook';
import {T} from '../script';

const B = Math.round(BEAT * FPS); // 一拍多少帧

function draw(g: G, t: number) {
  const s = t - T.title; // 重拍之后多少秒
  // 那一点从环心升到环顶
  const up = keyed(s, [[0, 0], [0.55, 1]], ease.out3);
  const y = RING_Y - RING_R * up;
  drawRing(g, 960, RING_Y, RING_R, 1, -Math.PI / 2 + t * 1.1 - 0.4, '200,222,255', 4);
  // 环上淡淡的金色刻度：一圈 60 个
  g.save();
  const tk = ramp(s, 0.2, 1.0);
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2 + t * 0.05;
    const r0 = RING_R + 14;
    const r1 = RING_R + (i % 5 === 0 ? 30 : 22);
    g.strokeStyle = `rgba(232,190,114,${(i % 5 === 0 ? 0.5 : 0.22) * tk})`;
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(960 + Math.cos(a) * r0, RING_Y + Math.sin(a) * r0);
    g.lineTo(960 + Math.cos(a) * r1, RING_Y + Math.sin(a) * r1);
    g.stroke();
  }
  g.restore();
  drawObserver(g, 960, y, keyed(s, [[0, 1.6], [0.5, 0.85]]));
}

export const Title: React.FC = () => {
  const L = useLook();
  const {f, from} = useScene();
  const d = useCallback(draw, []);
  const t0 = 6; // flash 进场后第 6 帧 = 重拍
  const a = ramp(f, t0, t0 + 14, ease.out3);
  const sub1 = ramp(f, t0 + B, t0 + B + 14);
  const sub2 = ramp(f, t0 + 2 * B, t0 + 2 * B + 14);
  return (
    <AbsoluteFill>
      <Paint draw={d} from={from} />
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: RING_Y - 150,
          textAlign: 'center',
          fontFamily: L.font.title,
          fontWeight: 900,
          fontSize: 230,
          lineHeight: '300px',
          letterSpacing: '0.04em',
          opacity: a,
          transform: `scale(${1.08 - 0.08 * a})`,
          filter: `blur(${(1 - a) * 12}px) drop-shadow(0 0 26px rgba(232,180,96,0.55))`,
        }}
      >
        <span
          style={{
            background: 'linear-gradient(180deg, #FFF6E4 0%, #F2D39A 55%, #C9944E 100%)',
            WebkitBackgroundClip: 'text',
            backgroundClip: 'text',
            color: 'transparent',
          }}
        >
          意识
        </span>
      </div>
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: RING_Y - 205,
          textAlign: 'center',
          fontFamily: L.font.title,
          fontWeight: 700,
          fontSize: 32,
          letterSpacing: '0.5em',
          color: L.accent,
          opacity: a * 0.95,
        }}
      >
        概念 · 02
      </div>
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: RING_Y + 330,
          textAlign: 'center',
          fontFamily: L.font.title,
          fontWeight: 700,
          fontSize: 52,
          color: L.ink,
          opacity: sub1,
          transform: `translateY(${(1 - sub1) * 12}px)`,
        }}
      >
        它到底在哪里？
      </div>
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: RING_Y + 404,
          textAlign: 'center',
          fontFamily: L.font.latin,
          fontStyle: 'italic',
          fontWeight: 500,
          fontSize: 38,
          color: L.dim,
          opacity: sub2,
        }}
      >
        Consciousness — where is it, really?
      </div>
    </AbsoluteFill>
  );
};
