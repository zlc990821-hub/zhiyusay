// 剧本：一个场景一段，字幕一句一行。
// 这期的字幕卡在霓虹兔的小节上（src/film/beats.ts），所以每句都用 dur 写死帧数，而不是按字数算。
import {SceneSpec} from '../engine/timeline';
import {at, fr} from './beats';

// 每句字幕的起点（秒）。开场在曲子前奏里，第 9 小节第一个重拍落标题。
export const T = {
  h1: 0.3,
  h2: at(2, 3),
  h3: at(4),
  h4: at(5, 3),
  h5: at(6, 3),
  h6: at(8),
  title: at(9),
};

// 把一串起点换成每句的帧数（相邻起点之差），最后一句到 end 为止
const durs = (starts: number[], end: number) => {
  const c = [...starts.map(fr), fr(end)];
  return starts.map((_, i) => c[i + 1] - c[i]);
};

const hookEnd = T.title - 0.2;
const [d1, d2, d3, d4, d5, d6] = durs([T.h1, T.h2, T.h3, T.h4, T.h5, T.h6], hookEnd);

export const SCRIPT: SceneSpec[] = [
  {
    id: 'Hook',
    pre: fr(T.h1),
    props: {drift: 0},
    lines: [
      {t: '每天晚上，你都会【消失】一会儿', en: 'Every night, you disappear for a while.', dur: d1},
      {t: '没有梦的深睡里，没有「你」在经历任何事', en: 'In deep, dreamless sleep, there is no "you" experiencing anything.', dur: d2},
      {t: '早上醒来，它又回来了', en: 'In the morning, it comes back.', dur: d3},
      {t: '它去了哪里？', en: 'Where did it go?', dur: d4},
      {t: '或者说：它本来，在哪里？', en: 'Or rather: where was it in the first place?', dur: d5},
      {t: '它有个名字', en: 'It has a name.', dur: d6},
    ],
    // 让标题正好落在第 9 小节的重拍上：Title 用 flash 进场（叠 10 帧，第 6 帧出字）
    tail: fr(T.title) - 6 + 10 - fr(hookEnd),
    sfx: [
      {at: 0, kind: 'shimmer', gain: 0.35},
      {at: 'L1+6', kind: 'hush', len: 88},
      {at: 'L2+4', kind: 'shimmer', gain: 0.6},
      {at: 'L3', kind: 'tick', gain: 0.5},
      {at: 'L3+16', kind: 'tick', gain: 0.4},
      {at: 'L4+6', kind: 'swell', len: 50, gain: 0.5},
      {at: 'L5+62', kind: 'riser', len: 60, gain: 0.5},
    ],
  },
  {
    id: 'Title',
    enter: 'flash',
    props: {drift: 0},
    lines: [{t: '', dur: fr(19.6) - fr(T.title)}],
    sfx: [{at: 6, kind: 'chime', gain: 0.45}],
  },
];
