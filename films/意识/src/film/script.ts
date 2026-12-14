// 剧本：一个场景一段，字幕一句一行。文字以 Claude 文档「离心力｜意识 剧本」为准（rev 37）。
// 这期的字幕卡在霓虹兔的小节上（src/film/beats.ts）：每句写它从第几小节开始，帧数由 seq() 按相邻两句的起点算。
// 歌放两遍：第一遍从 0 秒，第二遍从 S2 秒（A(小节) 是第一遍，B(小节) 是第二遍）。
import {SceneSpec, Sfx} from '../engine/timeline';
import {at, fr} from './beats';

export const S2 = 159.37; // 第二遍歌的起点（第一遍最后一小节结束处）
export const A = (bar: number, beat = 1) => at(bar, beat);
export const B = (bar: number, beat = 1) => S2 + at(bar, beat);

// 开场每句的起点（秒）。第 9 小节第一个重拍落标题。
export const T = {
  h1: 0.3,
  h2: A(2, 3),
  h3: A(4),
  h4: A(5, 3),
  h5: A(6, 3),
  h6: A(8),
  title: A(9),
};
export const SRC_AT = B(55); // 出处页
export const OUTRO_AT = B(58); // 片尾
export const TOTAL = OUTRO_AT + 8;

type L = {at: number; t: string; en?: string; src?: string};
type Sc = Omit<SceneSpec, 'lines' | 'pre' | 'tail'> & {lines: L[]};

// 把「每句从哪一秒开始」换成引擎要的帧数：上一句到下一句的起点为止，场景之间叠化，下一场的第一句正好落在它的起点上
function seq(list: Sc[], total: number): SceneSpec[] {
  const xfOf = (s: Sc, i: number) => (i === 0 || s.enter === 'cut' ? 0 : s.enter === 'flash' ? 10 : (s.xf ?? 20));
  let prevEnd = 0;
  return list.map((s, i) => {
    const xf = xfOf(s, i);
    const from = prevEnd - xf;
    const base = from + (i === 0 ? 0 : Math.round(xf * 0.6));
    const pre = fr(s.lines[0].at) - base;
    if (pre < 0) throw new Error(`${s.id} 的第一句早于场景开始`);
    const next = list[i + 1];
    const nextFirst = next ? next.lines[0].at : total;
    const lines = s.lines.map((l, k) => ({
      t: l.t,
      en: l.en,
      src: l.src,
      dur: fr(k + 1 < s.lines.length ? s.lines[k + 1].at : nextFirst) - fr(l.at),
    }));
    const xn = next ? xfOf(next, i + 1) : 0;
    const end = fr(nextFirst) + (xn - Math.round(xn * 0.6));
    prevEnd = end;
    const {lines: _l, ...rest} = s;
    return {...rest, pre, lines, tail: end - fr(nextFirst)};
  });
}

const sfx = (...a: Sfx[]) => a;

export const SCRIPT: SceneSpec[] = seq(
  [
    // ---------------- 开场 ----------------
    {
      id: 'Hook',
      props: {drift: 0},
      lines: [
        {at: T.h1, t: '每天晚上，你都会【消失】一会儿', en: 'Every night, you disappear for a while.'},
        {at: T.h2, t: '没有梦的深睡里，没有「你」在经历任何事', en: 'In deep, dreamless sleep, there is no "you" experiencing anything.'},
        {at: T.h3, t: '早上醒来，它又回来了', en: 'In the morning, it comes back.'},
        {at: T.h4, t: '它去了哪里？', en: 'Where did it go?'},
        {at: T.h5, t: '或者说：它本来，在哪里？', en: 'Or rather: where was it in the first place?'},
        {at: T.h6, t: '它有个名字', en: 'It has a name.'},
      ],
      sfx: sfx(
        {at: 0, kind: 'shimmer', gain: 0.35},
        {at: 'L1+6', kind: 'hush', len: 88},
        {at: 'L2+4', kind: 'shimmer', gain: 0.6},
        {at: 'L3', kind: 'tick', gain: 0.5},
        {at: 'L3+16', kind: 'tick', gain: 0.4},
        {at: 'L4+6', kind: 'swell', len: 50, gain: 0.5},
        {at: 'L5+30', kind: 'riser', len: 32, gain: 0.5},
      ),
    },
    {
      id: 'Title',
      enter: 'flash',
      props: {drift: 0},
      lines: [{at: T.title, t: ''}],
      sfx: sfx({at: 6, kind: 'chime', gain: 0.45}),
    },

    // ---------------- 一 · 光 ----------------
    {
      id: 'Origin',
      chapter: '光',
      props: {drift: 0},
      lines: [
        {at: A(11), t: '在一切开始之前', en: 'Before anything began,'},
        {at: A(12), t: '更高的地方，有一颗球', en: 'somewhere higher, there was a sphere.'},
        {at: A(14), t: '被更高处拨动，它开始【高速激荡】', en: 'Plucked from somewhere higher still, it began to vibrate at great speed.'},
        {at: A(16), t: '激荡，就会【发光】', en: 'Vibration gives off light.'},
      ],
      sfx: sfx(
        {at: 'L0', kind: 'shimmer', gain: 0.3},
        {at: 'L1', kind: 'swell', len: 60, gain: 0.4},
        {at: 'L2', kind: 'whoosh', gain: 0.5},
        {at: 'L2+8', kind: 'pop', gain: 0.4},
        {at: 'L3', kind: 'chime', gain: 0.4},
      ),
    },
    {
      id: 'Screen',
      props: {drift: 0},
      lines: [
        {at: A(17), t: '光落到低一层的界面上', en: 'The light falls onto a lower layer.'},
        {at: A(18), t: '成了空间、物质，和往前走的时间', en: 'And becomes space, matter, and time moving forward.'},
        {at: A(20), t: '像一根光条，转得够快', en: 'Like a bar of light spun fast enough,'},
        {at: A(21), t: '看上去，就是【实心】的东西', en: 'it looks like something solid.'},
        {at: A(22), t: '你摸到的桌子、看见的山，底下都是光', en: 'The table you touch, the mountain you see: underneath, all light.'},
        {at: A(24), t: '那，看着这一切的，在哪里？', en: 'Then where is the one watching all this?'},
      ],
      sfx: sfx(
        {at: 'L0', kind: 'shimmer', gain: 0.35},
        {at: 'L2', kind: 'whoosh', gain: 0.35},
        {at: 'L3', kind: 'swell', len: 40, gain: 0.35},
        {at: 'L4', kind: 'pop', gain: 0.35},
        {at: 'L5', kind: 'tick', gain: 0.4},
      ),
    },

    // ---------------- 二 · 维度 ----------------
    {
      id: 'Steps',
      chapter: '维度',
      props: {drift: 0},
      lines: [
        {at: A(25), t: '维度，有几个站得稳的台阶', en: 'Dimensions have a few steps you can stand on.'},
        {at: A(26), t: '【0】：一个点，还没有边', en: '0: a point, with no edges yet.'},
        {at: A(27), t: '【3】：三条边，一个形状就立住了', en: '3: three edges, and a shape can stand.'},
        {at: A(28), t: '身体、山河、物质，都稳在这一层', en: 'Bodies, mountains, matter: all rest on this step.'},
        {at: A(29), t: '【6】：不只记「在哪」，还记「往哪去」', en: '6: not just where something is, but where it is going.'},
        {at: A(30), t: '记下的，是一个完整的「状态」', en: 'What it holds is a complete state.'},
        {at: A(31), t: '【9】：状态连成网，按规则自己演化', en: '9: states join into a web that evolves by its own rules.'},
      ],
      sfx: sfx(
        {at: 'L0', kind: 'thud', gain: 0.35},
        {at: 'L1', kind: 'pop', gain: 0.35},
        {at: 'L2', kind: 'tick', gain: 0.4},
        {at: 'L3', kind: 'paper', gain: 0.3},
        {at: 'L4', kind: 'chime', gain: 0.35},
        {at: 'L6', kind: 'shimmer', gain: 0.4},
      ),
    },
    {
      id: 'Search',
      props: {drift: 0},
      lines: [
        {at: A(32), t: '人们一直在第 3 层找意识', en: 'People have been searching the third step for consciousness.'},
        {at: A(33), t: '1998 年有人打赌：25 年内在大脑里找到它', en: 'In 1998, someone bet it would be found in the brain within 25 years.', src: 'Nature · 2023'},
        {at: A(35), t: '2023 年，赌【输】了', en: '2023: the bet was lost.', src: 'Nature · 2023'},
        {at: A(36), t: '一部古经里，有人一处一处找心', en: 'In an old sutra, someone searched for the mind, place by place.', src: '《楞严经》卷一'},
        {at: A(37), t: '身体里？身体外？中间？', en: 'Inside the body? Outside? In between?', src: '《楞严经》卷一'},
        {at: A(38), t: '七个地方，一个都不是', en: 'Seven places. Not one of them.', src: '《楞严经》卷一'},
        {at: A(40), t: '因为它根本不在【这一层】', en: "Because it isn't on this step at all."},
        {at: A(42), t: '那它在哪？', en: 'Then where is it?'},
      ],
      sfx: sfx(
        {at: 'L1', kind: 'count', len: 120, gain: 0.3},
        {at: 'L2', kind: 'thud', gain: 0.4},
        {at: 'L3', kind: 'paper', gain: 0.4},
        {at: 'L5', kind: 'click', gain: 0.4},
        {at: 'L6', kind: 'drop', gain: 0.35},
        {at: 'L7', kind: 'hush', len: 150, gain: 0.5},
        {at: 'L7+150', kind: 'riser', len: 40, gain: 0.5},
      ),
    },
    {
      id: 'Reveal',
      enter: 'flash',
      props: {drift: 0},
      lines: [
        {at: A(45), t: '意识，在第 【6】 层', en: 'Consciousness is on the sixth step.'},
        {at: A(47), t: '想象一张纸上的小人', en: 'Imagine little figures drawn on a sheet of paper.'},
        {at: A(48), t: '他们在纸上，找不到纸外那只眼睛', en: 'On the paper, they can never find the eye above it.'},
        {at: A(49), t: '那只眼睛，却把纸上的一切看得【清清楚楚】', en: 'Yet that eye sees everything on the paper clearly.'},
      ],
      sfx: sfx(
        {at: 'L0', kind: 'chime', gain: 0.6},
        {at: 'L0+2', kind: 'shimmer', gain: 0.5},
        {at: 'L1', kind: 'paper', gain: 0.4},
        {at: 'L3', kind: 'swell', len: 50, gain: 0.4},
      ),
    },

    // ---------------- 三 · 生命 ----------------
    {
      id: 'Descend',
      chapter: '生命',
      props: {drift: 0},
      lines: [
        {at: A(50), t: '那它和身体，怎么连在一起？', en: 'So how is it joined to a body?'},
        {at: A(51), t: '那颗球的光，分出细细的【一缕】', en: "From the sphere's light, one thin strand splits off."},
        {at: A(52), t: '落进一具身体', en: 'It falls into a body.'},
        {at: A(53), t: '有了一个往外看的地方：「这里」', en: 'Now there is a place to look out from: "here".'},
        {at: A(54), t: '光有了「这里」，就是【生命】', en: 'Light with a "here": that is life.'},
      ],
      sfx: sfx(
        {at: 'L1', kind: 'shimmer', gain: 0.4},
        {at: 'L2', kind: 'drop', gain: 0.35},
        {at: 'L3', kind: 'pop', gain: 0.35},
        {at: 'L4', kind: 'swell', len: 50, gain: 0.45},
      ),
    },
    {
      id: 'Interface',
      props: {drift: 0},
      lines: [
        {at: A(55), t: '大脑，是第 3 层和第 6 层之间的【接口】', en: 'The brain is the interface between the third and sixth steps.'},
        {at: A(56), t: '接口调暗，三维的画面就淡了', en: 'Dim the interface, and the 3-D picture fades.'},
        {at: A(57), t: '可第 6 层的那一缕，没有走', en: 'But the strand on the sixth step does not leave.'},
        {at: A(58), t: '每晚深睡，接口关上', en: 'Each night in deep sleep, the interface shuts.'},
        {at: A(59), t: '「你」不见了，它【还在】', en: '"You" are gone. It is still here.', src: '《楞严经》卷四：其形虽寐，闻性不昏'},
        {at: A(60), t: '早上接口打开，画面回来了', en: 'In the morning the interface opens, and the picture returns.'},
      ],
      sfx: sfx(
        {at: 'L0', kind: 'click', gain: 0.35},
        {at: 'L1', kind: 'hush', len: 50, gain: 0.35},
        {at: 'L3', kind: 'tick', gain: 0.45},
        {at: 'L4', kind: 'shimmer', gain: 0.4},
        {at: 'L5', kind: 'tick', gain: 0.45},
        {at: 'L5+8', kind: 'swell', len: 40, gain: 0.35},
      ),
    },
    {
      id: 'Renew',
      props: {drift: 0},
      lines: [
        {at: A(61), t: '身体也一直在换', en: 'The body, too, is always being replaced.'},
        {at: A(62), t: '每秒约 【380 万】个细胞，换成新的', en: 'About 3.8 million cells are replaced every second.', src: 'Sender & Milo · Nature Medicine 2021'},
        {at: A(64), t: '有个国王，三岁见过恒河，六十二岁再看', en: 'A king saw the Ganges at three, and again at sixty-two.', src: '《楞严经》卷二'},
        {at: A(65), t: '脸皱了。「看河」的那个，没有皱', en: 'His face had wrinkled. The seeing of the river had not.', src: '《楞严经》卷二'},
      ],
      sfx: sfx(
        {at: 'L1', kind: 'count', len: 110, gain: 0.3},
        {at: 'L2', kind: 'paper', gain: 0.4},
        {at: 'L3', kind: 'chime', gain: 0.45},
      ),
    },

    // ---------------- 四 · 自我 ----------------
    {
      id: 'Boundary',
      chapter: '自我',
      props: {drift: 0},
      lines: [
        {at: A(67), t: '光落进第 3 层，先划一条线', en: 'Landing on the third step, the light first draws a line.'},
        {at: A(68), t: '线这边是「我」，那边是「非我」', en: 'This side is "me". That side is "not me".'},
        {at: A(69), t: '这条线，就是【自我】', en: 'That line is the self.'},
        {at: A(70), t: '有了它，光才站得住，不会散掉', en: 'With it, the light can stand and not scatter.'},
        {at: A(71), t: '人一走神，大脑里讲「我」的那张网就亮', en: 'When the mind wanders, the brain\'s "me" network lights up.', src: 'Mason et al. · Science 2007'},
        {at: A(72), t: '随机问醒着的人：近一半在走神', en: 'Ask people at random: nearly half the time, their minds are elsewhere.', src: 'Killingsworth & Gilbert · Science 2010'},
        {at: A(73), t: '走神的时候，人更不快乐', en: 'And while the mind wanders, people are less happy.', src: 'Killingsworth & Gilbert · Science 2010'},
        {at: A(74), t: '故事讲久了，光【忘了】自己是光', en: 'After so many stories, the light forgot it was light.'},
      ],
      sfx: sfx(
        {at: 'L0', kind: 'whoosh', gain: 0.35},
        {at: 'L1', kind: 'tick', gain: 0.4},
        {at: 'L2', kind: 'chime', gain: 0.4},
        {at: 'L4', kind: 'pop', gain: 0.35},
        {at: 'L5', kind: 'count', len: 60, gain: 0.3},
        {at: 'L6', kind: 'drop', gain: 0.3},
        {at: 'L7', kind: 'hush', len: 110, gain: 0.4},
      ),
    },
    {
      id: 'Hijack',
      props: {drift: 0},
      lines: [
        {at: B(1), t: '它以为，自己就是线里面这一小块', en: 'It thinks it is only the small patch inside the line.'},
        {at: B(3), t: '于是会怕：怕老、怕输、怕被忘掉', en: 'So it is afraid: of aging, of losing, of being forgotten.'},
        {at: B(5), t: '也会有人来告诉它', en: 'And someone will come and tell it:'},
        {at: B(6), t: '「你是某某神转世」「你身负天命」', en: '"You are some god reborn." "You carry a mission from heaven."'},
        {at: B(8), t: '信了，「我」就交到了【别人手里】', en: 'Believe it, and "me" is handed to someone else.'},
      ],
      sfx: sfx(
        {at: 'L1', kind: 'thud', gain: 0.35},
        {at: 'L1+16', kind: 'thud', gain: 0.35},
        {at: 'L1+32', kind: 'thud', gain: 0.4},
        {at: 'L2', kind: 'whoosh', gain: 0.35},
        {at: 'L4', kind: 'riser', len: 64, gain: 0.55},
      ),
    },
    {
      id: 'Triangle',
      enter: 'flash',
      props: {drift: 0},
      lines: [
        {at: B(9), t: '「我」是谁，【不交给任何神】', en: 'Who "I" am is handed to no god.'},
        {at: B(11), t: '也不交给任何故事', en: 'And to no story.'},
        {at: B(12), t: '看的那一个、身体、自我', en: 'The one who sees. The body. The self.'},
        {at: B(13), t: '三个点，连成一个【三角】', en: 'Three points make a triangle.'},
        {at: B(14), t: '三角，是第 3 层站得稳的形状', en: 'A triangle is the shape that stands firm on the third step.'},
        {at: B(15), t: '人间不是牢房', en: 'This world is not a prison.'},
        {at: B(16), t: '是把这个三角，【练结实】的地方', en: 'It is where the triangle is made strong.'},
      ],
      sfx: sfx(
        {at: 'L0', kind: 'drop', gain: 0.5},
        {at: 'L0+2', kind: 'chime', gain: 0.5},
        {at: 'L2', kind: 'pop', gain: 0.35},
        {at: 'L2+16', kind: 'pop', gain: 0.35},
        {at: 'L2+32', kind: 'pop', gain: 0.35},
        {at: 'L3', kind: 'tick', gain: 0.4},
        {at: 'L4', kind: 'thud', gain: 0.4},
        {at: 'L5', kind: 'whoosh', gain: 0.35},
      ),
    },
    {
      id: 'Wuwo',
      props: {drift: 0},
      lines: [
        {at: B(18), t: '古人说「吾丧我」', en: 'An ancient said: "I lost my \'me\'."', src: '《庄子·齐物论》'},
        {at: B(19), t: '丢掉的，是被故事困住的那个「我」', en: 'What was lost was the "me" trapped in stories.', src: '《庄子·齐物论》'},
        {at: B(21), t: '不是这个三角', en: 'Not the triangle.'},
        {at: B(22), t: '三角的顶上，是那一缕光', en: 'At the top of the triangle is that strand of light.'},
        {at: B(23), t: '只是我们常常【忘了】它', en: 'We just often forget it.'},
      ],
      sfx: sfx(
        {at: 'L0', kind: 'paper', gain: 0.45},
        {at: 'L1', kind: 'hush', len: 40, gain: 0.35},
        {at: 'L3', kind: 'shimmer', gain: 0.4},
      ),
    },

    // ---------------- 五 · 修真 ----------------
    {
      id: 'Turn',
      chapter: '修真',
      props: {drift: 0},
      lines: [
        {at: B(25), t: '光，要想起自己是光', en: 'The light must remember it is light.'},
        {at: B(26), t: '古人管这个，叫「【修真】」', en: 'The ancients called this "cultivating the true".'},
        {at: B(27), t: '不是往外求，是【回过头】', en: 'Not seeking outward, but turning around.', src: '石头希迁《草庵歌》：回光返照便归来'},
        {at: B(28), t: '找那个一直在看的', en: 'To find the one who has been watching all along.', src: '石头希迁《草庵歌》：回光返照便归来'},
        {at: B(29), t: '念头来了，看着它来', en: 'A thought comes. Watch it come.'},
        {at: B(30), t: '念头走了，看着它走', en: 'It goes. Watch it go.', src: '《道德经》第十六章：万物并作，吾以观复'},
        {at: B(31), t: '来来去去的，都在第 3 层', en: 'Whatever comes and goes is on the third step.'},
        {at: B(32), t: '看着它们的，在第 6 层', en: 'What watches them is on the sixth.'},
        {at: B(33), t: '常这样练的人，讲「我」的那张网更【安静】', en: 'In long-time practitioners, the "me" network is quieter.', src: 'Brewer et al. · PNAS 2011'},
      ],
      sfx: sfx(
        {at: 'L0', kind: 'shimmer', gain: 0.35},
        {at: 'L1', kind: 'paper', gain: 0.4},
        {at: 'L2', kind: 'whoosh', gain: 0.4},
        {at: 'L3', kind: 'chime', gain: 0.35},
        {at: 'L4', kind: 'pop', gain: 0.35},
        {at: 'L5', kind: 'hush', len: 40, gain: 0.3},
        {at: 'L7', kind: 'shimmer', gain: 0.35},
      ),
    },
    {
      id: 'Path',
      props: {drift: 0},
      lines: [
        {at: B(34), t: '这条路很难', en: 'This path is hard.'},
        {at: B(35), t: '远古以后，走的人越来越少', en: 'Since ancient times, fewer and fewer have walked it.'},
      ],
      sfx: sfx({at: 'L0', kind: 'swell', len: 50, gain: 0.3}),
    },
    {
      id: 'Now',
      props: {drift: 0},
      lines: [
        {at: B(37), t: '此刻，你在看【这一行字】', en: 'Right now, you are reading this line.'},
        {at: B(38), t: '字，在第 3 层', en: 'The words are on the third step.'},
        {at: B(39), t: '看字的，在第 6 层', en: 'What reads them is on the sixth.'},
        {at: B(40), t: '再往上，是那颗还在激荡的球', en: 'Higher still is the sphere, still vibrating.'},
      ],
      sfx: sfx(
        {at: 'L0', kind: 'tick', gain: 0.4},
        {at: 'L1', kind: 'thud', gain: 0.35},
        {at: 'L2', kind: 'shimmer', gain: 0.4},
        {at: 'L3', kind: 'whoosh', gain: 0.4},
      ),
    },
    {
      id: 'Source',
      props: {drift: 0},
      lines: [
        {at: B(42), t: '那一缕光，从哪里来？', en: 'Where does that strand of light come from?'},
        {at: B(45), t: '意识，是宇宙分给你的【一缕光】', en: 'Consciousness is a strand of light the universe gave to you.'},
        {at: B(47), t: '它借你的眼睛', en: 'It borrows your eyes'},
        {at: B(48), t: '看它自己画出来的世界', en: 'to look at the world it painted.'},
        {at: B(49), t: '每天晚上，这只眼睛闭上', en: 'Every night, this eye closes.'},
        {at: B(50), t: '每天早上，它又睁开', en: 'Every morning, it opens again.'},
      ],
      sfx: sfx(
        {at: 'L0', kind: 'hush', len: 150, gain: 0.5},
        {at: 'L0+150', kind: 'riser', len: 42, gain: 0.55},
        {at: 'L1', kind: 'chime', gain: 0.6},
        {at: 'L1+2', kind: 'shimmer', gain: 0.55},
        {at: 'L3', kind: 'swell', len: 40, gain: 0.35},
        {at: 'L4', kind: 'tick', gain: 0.4},
        {at: 'L5', kind: 'tick', gain: 0.4},
      ),
    },
    {
      id: 'Wake',
      props: {drift: 0},
      lines: [
        {at: B(51), t: '明早醒来，睁眼的那一刻', en: 'Tomorrow, the moment you open your eyes,'},
        {at: B(52), t: '是它，又一次看见了这个世界', en: 'it is seeing the world once more.'},
        {at: B(54), t: ''},
      ],
      sfx: sfx({at: 'L1', kind: 'swell', len: 70, gain: 0.45}, {at: 'L1+4', kind: 'shimmer', gain: 0.4}),
    },
    {id: 'Credits', props: {drift: 0, hideOverlay: true}, lines: [{at: SRC_AT, t: ''}], sfx: sfx({at: 'L0', kind: 'paper', gain: 0.3})},
    {id: 'Outro', props: {drift: 0}, lines: [{at: OUTRO_AT, t: ''}], sfx: sfx({at: 'L0+10', kind: 'chime', gain: 0.4})},
  ],
  TOTAL,
);
