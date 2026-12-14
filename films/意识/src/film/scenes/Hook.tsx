// 开场：一个光做的人。睡着时「看」的那一点熄灭，醒来时重新亮起；
// 再问它去了哪里、本来在哪里：那一点离开头顶升上去，比身体大得多的一圈光环在它周围展开。
import React, {useCallback} from 'react';
import {keyed, ramp, ease, clamp, noise} from '../../engine/motion';
import {useScene} from '../../engine/Film';
import {Paint} from '../Paint';
import {T} from '../script';
import {BEAT} from '../beats';
import {G, figurePaths, drawFigure, drawObserver, drawRing} from '../light';

const S = 0.69; // 人的缩放：全身约 664 像素高
const FIG = figurePaths(960, 142, S);
const P0 = FIG.headY - 4; // 「看」的那一点在头里的位置
const RISE = -420; // 升起的高度（世界坐标）
const Z_END = 0.72;
export const RING_R = 300; // 屏幕上光环的半径，和标题页一致
export const RING_Y = 400; // 屏幕上光环圆心的高度，和标题页一致

// 时钟
const CLOCK: [number, string, string][] = [
  [0, '23:40', '睡前'],
  [T.h2, '03:12', '深睡 · 无梦'],
  [T.h3, '06:58', '醒来'],
];

function draw(g: G, t: number) {
  // ---- 镜头 ----
  const pY = P0 + keyed(t, [[T.h4, 0], [T.h4 + 0.8, -34], [T.h5 + 0.2, -34], [T.h5 + 2.6, RISE]]);
  const pEnd = P0 + RISE;
  const z = keyed(t, [[0, 1], [T.h5 + 0.2, 1.04], [T.h5 + 2.6, 0.62], [T.h6, 0.62], [T.h6 + 1.5, Z_END]]);
  const cyEnd = pEnd + (540 - RING_Y) / Z_END;
  const cy = keyed(t, [[0, 540], [T.h5 + 0.2, 530], [T.h5 + 2.6, 278], [T.h6, 278], [T.h6 + 1.5, cyEnd]]);
  g.setTransform(z, 0, 0, z, 960 - 960 * z, 540 - cy * z);

  // ---- 亮度：睡着暗下去（只剩呼吸），醒来亮回来，最后让位给那一点 ----
  const b0 = keyed(t, [[T.h2 + 0.1, 1], [T.h2 + 1.6, 0.14], [T.h3 + 0.08, 0.14], [T.h3 + 0.9, 1], [T.h6, 1], [T.h6 + 1.2, 0.18]]);
  const sleep = clamp((1 - b0) / 0.86);
  const breath = 0.07 * sleep * (0.5 + 0.5 * Math.sin(((t - T.h2) * Math.PI * 2) / 3.4));
  const b = b0 + breath;
  // 第一秒：人被光一笔画出来，身体随之亮起
  const drawOn = ramp(t, 0, 1.3, ease.inOut2);
  drawFigure(g, FIG, b * (0.25 + 0.75 * ramp(t, 0.2, 1.4)), t, (1 - sleep) * ramp(t, 0.6, 1.6), drawOn);

  // ---- 醒来那一下：从头顶扩出去的一圈光 ----
  const wk = ramp(t, T.h3 + 0.08, T.h3 + 1.5, ease.out3);
  if (wk > 0 && wk < 1) {
    g.save();
    g.strokeStyle = `rgba(255,236,200,${0.65 * (1 - wk)})`;
    g.lineWidth = 3;
    g.shadowColor = '#FFE2A8';
    g.shadowBlur = 20;
    g.beginPath();
    g.arc(960, P0, 30 + 760 * wk, 0, Math.PI * 2);
    g.stroke();
    g.restore();
  }

  // ---- 「看」的那一点 ----
  let k = Math.min(keyed(t, [[0.25, 0], [0.55, 1.5], [1.1, 1]]), keyed(t, [[T.h2 + 0.3, 1], [T.h2 + 1.4, 0]], ease.in2));
  if (t < T.h2) k = keyed(t, [[0.25, 0], [0.55, 1.5], [1.1, 1]]);
  if (t > T.h2 + 0.3 && t < T.h2 + 1.4) k *= 0.75 + 0.25 * noise(t * 14, 3); // 熄灭前闪两下
  if (t >= T.h3 + 0.08) k = keyed(t, [[T.h3 + 0.08, 0], [T.h3 + 0.32, 1.5], [T.h3 + 0.9, 1], [T.h6, 1], [T.h6 + 1.2, 1.25]]);

  // 它去了哪里：两圈虚线在节拍上往外找
  for (let i = 0; i < 2; i++) {
    const s0 = T.h4 + 0.05 + i * 2 * BEAT;
    const p = ramp(t, s0, s0 + 1.1, ease.out2);
    if (p <= 0 || p >= 1) continue;
    g.save();
    g.setLineDash([10, 14]);
    g.strokeStyle = `rgba(191,217,255,${0.7 * (1 - p)})`;
    g.lineWidth = 2;
    g.beginPath();
    g.arc(960, pY, 40 + 260 * p, 0, Math.PI * 2);
    g.stroke();
    g.restore();
  }

  // 本来在哪里：一根细光把它和头连着；周围展开一圈比身体大得多的光环
  const th = ramp(t, T.h5 + 0.3, T.h5 + 1.2);
  if (th > 0 && pY < P0 - 2) {
    const lg = g.createLinearGradient(0, pY, 0, P0);
    lg.addColorStop(0, `rgba(205,225,255,${0.75 * th})`);
    lg.addColorStop(1, `rgba(232,190,114,${0.25 * th})`);
    g.save();
    g.strokeStyle = lg;
    g.lineWidth = 1.6;
    g.shadowColor = 'rgba(191,217,255,0.8)';
    g.shadowBlur = 10;
    g.beginPath();
    g.moveTo(960, pY);
    g.lineTo(960, P0);
    g.stroke();
    g.restore();
  }
  const rr = keyed(t, [[T.h5 + 1.6, 0], [T.h6 + 1.5, RING_R / Z_END]], ease.out3);
  const ra = ramp(t, T.h5 + 1.6, T.h5 + 2.4);
  drawRing(g, 960, pY, rr, ra, -Math.PI / 2 + t * 1.1, '200,222,255', 4 / z);
  drawObserver(g, 960, pY, k / Math.max(0.75, z));

  // ---- 时钟（屏幕坐标）----
  g.setTransform(1, 0, 0, 1, 0, 0);
  const ca = 1 - ramp(t, T.h4, T.h4 + 0.6);
  if (ca > 0) {
    CLOCK.forEach(([s, time, label], i) => {
      const next = CLOCK[i + 1]?.[0] ?? 1e9;
      const a = Math.min(ramp(t, s - (i ? 0.05 : 0), s + 0.35), 1 - ramp(t, next - 0.05, next + 0.25)) * ca;
      if (a <= 0.01) return;
      const dy = (1 - ramp(t, s - 0.05, s + 0.35)) * 16;
      // 放在人的右边，和头一样高；一条细线指回头部
      g.textAlign = 'left';
      g.textBaseline = 'middle';
      g.strokeStyle = `rgba(244,234,214,${0.25 * a})`;
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(1012, 212);
      g.lineTo(1232, 212);
      g.stroke();
      g.fillStyle = `rgba(244,234,214,${0.92 * a})`;
      g.font = '500 58px "Noto Serif SC"';
      g.fillText(time, 1250, 196 + dy);
      g.fillStyle = `rgba(169,159,140,${0.95 * a})`;
      g.font = '500 34px "Noto Serif SC"';
      g.fillText(label, 1252, 254 + dy);
    });
  }
}

export const Hook: React.FC = () => {
  const {from} = useScene();
  const d = useCallback(draw, []);
  return <Paint draw={d} from={from} />;
};
