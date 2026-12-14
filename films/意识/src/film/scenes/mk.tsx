// 把一个 draw(g, t) 做成场景组件：t 是全片时间（秒），和 script.ts 里的 A()/B() 同一把尺子
import React from 'react';
import {useScene} from '../../engine/Film';
import {Paint} from '../Paint';
import {G} from '../light';

export const mk = (draw: (g: G, t: number) => void): React.FC => {
  const C: React.FC = () => {
    const {from} = useScene();
    return <Paint draw={draw} from={from} />;
  };
  return C;
};
