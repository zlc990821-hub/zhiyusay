// 《生命》 timing grid + on-screen text.  Everything is locked to the BGM grid:
// 112.91 BPM, first beat 0.44 s, bar k starts at beat 3+4k (bar 7 = drop @16.91 s).
export const BPM = 112.91;
export const PER = 60 / BPM;            // 0.53140 s
export const B0 = 0.44;
export const beat = (n) => B0 + n * PER;
export const bar = (k, b = 0) => B0 + (3 + 4 * k + b) * PER;
export const DUR = 159.7;

// strong hits: drops + 4-beat fills (bars 14, 28, 50, 64, 72)
export const DROPS = [bar(7), bar(43)];
export const FILLS = [];
for (const k of [14, 28, 50, 64, 72]) for (let j = 0; j < 4; j++) FILLS.push(bar(k, j));

// rough musical energy per section (for beat-punch strength)
export function energy(t) {
  if (t < bar(4)) return 0.55;           // intro
  if (t < bar(7)) return 0.2;            // filtered build
  if (t < bar(23)) return 1.0;           // main A
  if (t < bar(35)) return 0.8;           // B
  if (t < bar(40)) return 0.55;          // soft bridge
  if (t < bar(43)) return 0.2;           // filtered build 2
  if (t < bar(73)) return 0.9;           // main
  return 0.3;
}

// ---------- text ----------
// big:   {s,e, top, main, at(main reveal time), y(% from top), size}
// sub:   {s,e, text}
// title, count, chap, label, tag, stack, final
const T = [];
const big = (s, e, top, main, at, o = {}) => T.push({ type: 'big', s, e, top, main, at: at ?? s, ...o });
const sub = (s, e, text) => T.push({ type: 'sub', s, e, text });
const lab = (s, e, text, anchor, o = {}) => T.push({ type: 'label', s, e, text, anchor, ...o });

// ---- 0 hook ----
big(0.18, bar(0) - 0.06, '组成你的每一个原子', '都没有生命', beat(1));
big(bar(0) + 0.02, bar(1) - 0.06, '可是', '你活着。', beat(4));
big(bar(1) + 0.08, bar(3) - 0.12, '那么', '生命，到底是什么？', beat(9));
T.push({ type: 'title', s: bar(3), e: bar(4) - 0.12 });

// ---- 1 light / oscillating ball (filtered build) ----
sub(bar(4) + 0.15, bar(5) - 0.1, '设想：世界的最底层，只有一颗小球');
sub(bar(5) + 0.1, bar(6) - 0.1, '它在更高的维度里，一刻不停地激荡');
sub(bar(6) + 0.1, bar(7) - 0.12, '快到极致，光影就“画”出了一个世界');

// ---- 2 everything is light (DROP 1) ----
big(bar(7), bar(9) - 0.1, '', '万物皆光', bar(7), { size: 190, noback: true });
sub(bar(7) + 0.5, bar(9) - 0.1, '我们摸到的“坚硬”，底层都是光的激荡');
sub(bar(9) + 0.1, bar(10) - 0.1, '光冷下来，凝成原子');
sub(bar(10) + 0.1, bar(11) - 0.1, '原子再堆成星辰、海洋，和你');

// ---- 3 boundary: 0 -> 3 -> membrane ----
T.push({ type: 'chap', s: bar(11), e: bar(12) - 0.06, num: '0', text: '没有边界' });
T.push({ type: 'chap', s: bar(12), e: bar(14) - 0.06, num: '3', text: '最稳的形状' });
sub(bar(11) + 0.1, bar(12) - 0.1, '一个点：没有边界，分不出里外');
sub(bar(12) + 0.1, bar(13) - 0.1, '三个点，围出最稳的形状——有了“里”，也有了“外”');
sub(bar(13) + 0.1, bar(14) - 0.1, '细胞膜做的就是这件事：把“我”和“世界”分开');
lab(bar(13) + 0.3, bar(14) + 1.6, '里', 'cellIn', { size: 40 });
lab(bar(13) + 0.6, bar(14) + 1.6, '外', 'cellOut', { size: 40, dim: true });
big(bar(14), bar(15) - 0.1, '生命的第一步', '画一条边界', bar(14, 1));

// ---- 4 flow ----
big(bar(15), bar(17) - 0.1, '生命不是一种东西', '而是一种形状', bar(15, 2));
sub(bar(17) + 0.1, bar(18) - 0.1, '物质一直在流过你：吃进来，又离开');
T.push({ type: 'count', s: bar(18), e: bar(20) - 0.1, from: 0, to: 3800000, dur: PER * 6, top: '每一秒' });
sub(bar(18) + 0.1, bar(20) - 0.1, '你的身体，每秒约有 380 万个细胞被替换');
sub(bar(20) + 0.1, bar(21) - 0.1, '零件一直在换，可“你”一直都在');
sub(bar(21) + 0.1, bar(22) - 0.1, '就像那颗激荡的小球：每一点都在动，画面却留了下来');
big(bar(22), bar(23) - 0.1, '活着', '就是守住一个形状', bar(22, 1));

// ---- 5 information ----
big(bar(23), bar(25) - 0.1, '这个形状', '被写成了信息', bar(23, 1));
T.push({ type: 'count', s: bar(25), e: bar(26) - 0.1, from: 0, to: 30, dur: PER * 2, top: '人类基因组', unit: '亿', after: '个碱基对' });
sub(bar(25) + 0.1, bar(26) - 0.1, '只用 A、T、C、G 四个字母写成');
sub(bar(26) + 0.1, bar(27) - 0.1, '一个细胞里的 DNA 拉直，约有 2 米长');
sub(bar(27) + 0.1, bar(28) - 0.1, '然后，信息照着自己，复制出自己');
big(bar(28), bar(29) - 0.1, '生命会', '复制自己', bar(28, 1));

// ---- 6 feedback loop ----
lab(bar(29, 0) + 0.2, bar(33) - 0.1, '感知', 'ring0');
lab(bar(29, 1) + 0.2, bar(33) - 0.1, '调整', 'ring1');
lab(bar(29, 2) + 0.2, bar(33) - 0.1, '维持', 'ring2');
sub(bar(29) + 0.1, bar(31) - 0.1, '感知、调整、维持——咬合成一个自己转下去的环');
sub(bar(31) + 0.1, bar(32) - 0.1, '1944 年，薛定谔说：生命以“负熵”为食');
sub(bar(32) + 0.1, bar(33) - 0.1, '活着，就是不停把自己从混乱里捞回来');

// ---- 7 eye ----
big(bar(33), bar(34) - 0.1, '然后有一天', '信息睁开了眼睛', bar(33, 1));
sub(bar(34) + 0.1, bar(35) - 0.15, '它开始看——看世界，也看自己');

// ---- 8 three hun, seven po ----
big(bar(35), bar(36) - 0.1, '古人说', '人有三魂七魄', bar(35, 1));
sub(bar(36) + 0.1, bar(37) - 0.1, '七魄：心跳、呼吸、代谢——不用你想，它自己在跑');
sub(bar(37) + 0.1, bar(38) - 0.1, '地魂：这一世的记忆，和留下的痕迹');
sub(bar(38) + 0.1, bar(39) - 0.1, '人魂：此刻，正在做选择的你');
sub(bar(39) + 0.1, bar(40) - 0.1, '天魂：连着更高处的那个源头');
lab(bar(36) + 0.3, bar(40) + 0.6, '七魄', 'po', { side: 'r' });
lab(bar(37) + 0.3, bar(43) - 0.3, '地魂', 'earth', { side: 'r' });
lab(bar(38) + 0.3, bar(40) + 1.4, '人魂', 'core', { side: 'l' });
lab(bar(39) + 0.4, bar(40) + 1.9, '天魂', 'sky', { side: 'r' });

// ---- 9 dissolve / memory ----
sub(bar(40) + 0.1, bar(41) - 0.1, '肉身停下，七魄随之散去');
sub(bar(41) + 0.1, bar(42) - 0.1, '地魂还会留一阵子——只要还有人记得你');
sub(bar(42) + 0.1, bar(43) - 0.15, '当世上再没人叫出你的名字，它才真正散去');

// ---- 10 training ground / self triangle (DROP 2) ----
big(bar(43), bar(45) - 0.1, '也许，人间不是牢笼', '而是训练场', bar(43, 2));
sub(bar(45) + 0.1, bar(46) - 0.1, '没有边界的信息洪流里，“我”很容易被冲散');
sub(bar(46) + 0.1, bar(47) - 0.1, '肉身的重量、疼痛和阻力，给了“我”一个形状');
lab(bar(47, 0), bar(51) - 0.1, '观察者', 'triA', { side: 'u' });
lab(bar(47, 1), bar(51) - 0.1, '身体', 'triB', { side: 'l' });
lab(bar(47, 2), bar(51) - 0.1, '自我', 'triC', { side: 'r' });
sub(bar(47) + 0.1, bar(48) - 0.1, '观察者、身体、自我——三点立住');
sub(bar(48) + 0.1, bar(49) - 0.1, '洪流再大，也冲不走你');
sub(bar(49) + 0.1, bar(50) + 2.1, '所以，别把“我是谁”交给任何人');
const TAGS = ['你注定……', '你是某某转世', '你生来就该……', '你必须相信……'];
const FROM = [[-0.05, 0.22], [1.05, 0.30], [-0.05, 0.72], [1.05, 0.66]];
TAGS.forEach((text, j) => T.push({ type: 'tag', s: bar(50, j) - 0.62, hit: bar(50, j), e: bar(50, j) + 0.5, text, from: FROM[j] }));

// ---- 11 sovereignty / wisdom ----
big(bar(51), bar(53) - 0.1, '你的“我”', '只由你来定义', bar(51, 1));
big(bar(53), bar(54) - 0.08, '生命最原生的超能力', '智慧', bar(53, 1), { size: 210 });
['感知', '抽取', '建模', '预测', '决断'].forEach((w, k) => lab(bar(54, k) + 0.05, bar(56) + 0.4, w, 'chain' + k, { side: 'd' }));
sub(bar(54) + 0.1, bar(56) - 0.1, '从信息里找出规律，再替未来做出决定');
sub(bar(56) + 0.1, bar(57) - 0.1, '从一个细胞，到一颗会提问的大脑');

// ---- 12 civilization / silicon ----
sub(bar(57) + 0.1, bar(59) - 0.1, '再到亿万颗大脑，连成一个文明');
sub(bar(59) + 0.1, bar(61) - 0.1, '如今，生命又在硅里，造出新的“观察者”');
sub(bar(61) + 0.1, bar(62) - 0.1, '它算不算一种生命？还没有人知道');
sub(bar(62) + 0.1, bar(63) - 0.1, '但生命，一直在做同一件事');
big(bar(63), bar(65) - 0.1, '让信息', '学会看见自己', bar(63, 1));

// ---- 13 finale ----
big(bar(65), bar(67) - 0.1, '原子不会活，可它们排在一起', '问出了“我是谁”', bar(65, 2));
big(bar(67), bar(68) - 0.08, '', '生命是什么？', bar(67), { size: 150 });
T.push({ type: 'stack', s: bar(68), e: bar(71) - 0.1, lines: [
  { at: bar(68), text: '是光，冷却成了形状' },
  { at: bar(69), text: '是形状，守住了自己' },
  { at: bar(70), text: '是宇宙，借一双眼睛，看见了自己' },
] });
big(bar(71), bar(72) + 0.9, '也是此刻', '正在看着这一切的你', bar(71, 1));
T.push({ type: 'final', s: bar(73) - 0.05, e: DUR, text: '不知道，所以继续探索。' });

export const TEXT = T;
