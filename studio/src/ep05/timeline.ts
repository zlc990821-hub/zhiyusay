import { BARS } from "./bars";
import VO from "./vo.json";

// 第 05 期「死亡」：无配音，字幕当解说，画面按 BGM 的小节走。
// 片头先放 PRE 秒心电图（无音乐），线拉平后钢琴进来。
export const PRE = 6.0;

// 第 bar 小节（从 1 数）再过 beat 拍，对应的成片时间（秒）
export const tb = (bar: number, beat = 0) => {
  const total = bar - 1 + beat / 3;
  const i = Math.max(0, Math.floor(total));
  const f = total - i;
  const last = BARS.length - 1;
  const s = i <= last ? BARS[i] : BARS[last] + (i - last) * 2.334;
  const e = i + 1 <= last ? BARS[i + 1] : s + 2.334;
  return PRE + s + f * (e - s);
};

export type Sub = { s: number; e: number; text: string; hl?: string };

const L = (b0: number, b1: number, text: string, hl?: string, d0 = 0, d1 = 0): Sub => ({ s: tb(b0, d0), e: tb(b1, d1), text, hl });

export const SUBS: Sub[] = [
  { s: 0.6, e: 5.6, text: "医院里，这条线拉平的时候——" },
  L(1, 3, "我们会说：人走了。", undefined, 0.6),
  L(3, 5, "可是，死真的只是一瞬间吗？"),
  // 第 5 小节旋律进来：标题
  L(9, 11, "把一个人，想成一栋亮着灯的楼。"),
  L(11, 13, "约三十万亿个细胞，就是三十万亿盏灯。", "三十万亿"),
  L(13, 15, "过去，心跳一停，就算死了。"),
  L(15, 17, "后来有了呼吸机：心还在跳，脑却醒不过来了。", "呼吸机"),
  L(17, 19, "1968年，哈佛的一个委员会，把这条线挪了：", "1968年"),
  L(19, 20, "从心，挪到了脑。"),
  L(20, 22, "死的那条线，是人画的。"),
  L(22, 24, "可是心跳停下以后，脑并没有马上熄灭。"),
  L(24, 26, "2013年，科学家记录了老鼠临死时的大脑：", "2013年"),
  L(26, 28, "心跳停止后 30 秒内——", "30 秒"),
  L(28, 30, "它突然亮了一下，比醒着的时候还要同步。"),
  L(30, 32, "2023年，四位临终病人里，有两位也这样亮了。", "2023年"),
  L(32, 34, "他们那一刻看见了什么？没人知道。"),
  L(34, 36, "藏地有一部经，是在临终的人耳边念的："),
  // 36–39 引文卡
  L(39, 41, "这两件事有没有关系？我不知道。"),
  L(41, 43, "小鼠和斑马鱼死后，一千多个基因反而更活跃，", "一千多个"),
  L(43, 44, "最久的，到第 4 天才停。", "第 4 天"),
  // 第 44 小节：后半段旋律重新进来，全片最大的揭晓
  L(44, 46, "死，不是有人拉下了总闸。"),
  L(46, 48, "是一栋楼，灯一层一层地灭。"),
  L(48, 50, "灯灭了，光去了哪里？"),
  L(50, 52, "孔子说：未知生，焉知死。"),
  L(52, 54, "庄子却在妻子死后，敲着盆唱歌。"),
  // 54–56 引文卡
  L(56, 58, "物理告诉我们：你身上的碳和铁，是恒星造的。", "恒星"),
  L(58, 60, "人死了，它们不会消失，只是散开。"),
  L(60, 62, "小说《平面国》里，有一个只有长和宽的世界。", "长和宽"),
  L(62, 63, "一个球，穿过了它——"),
  L(63, 65, "平面上的人看见：一个圆出生、长大、死去。"),
  L(65, 66, "可在球看来，它只是路过。"),
  L(66, 68, "刘丰说：在更高的维度里，生和死已被超越。", "更高的维度"),
  L(68, 69, "我愿意这样看："),
  L(69, 71, "这栋楼是地魂，最后亮的那一下是人魂，", "地魂"),
  L(71, 72, "看灯的那个，是天魂。", "天魂"),
  L(72, 74, "灯灭了，它是跟着灭了，还是只是路过？"),
  L(74, 76, "托利说：死，是把不是你的东西，全部剥掉。", "全部剥掉"),
  L(76, 78, "剥到最后，还亮着的那一盏，是什么？"),
];

export const QUOTES = [
  { s: tb(36), e: tb(39), lines: ["你的呼吸就要停了。", "你将见到那明光。"], src: "《中阴闻教得度》 · 伊文思-温慈英译，1927" },
  { s: tb(54), e: tb(56), lines: ["人之生，气之聚也；", "聚则为生，散则为死。"], src: "《庄子·知北游》" },
];

// 画面上的事实标注（年份、人名、出处上屏）
export const NOTES = [
  { s: tb(11, 1), e: tb(13), x: 1300, y: 670, lines: ["约 30 万亿个人体细胞"], src: "Sender 等 · PLoS Biology · 2016" },
  { s: tb(17, 1), e: tb(21, 2), x: 80, y: 90, lines: ["1968 · 哈佛医学院特设委员会", "提出以「不可逆昏迷」作为死亡的新标准"], src: "JAMA 205(6):337" },
  { s: tb(24, 1), e: tb(29, 2), x: 80, y: 90, lines: ["大鼠 · 心脏骤停后 30 秒内", "出现一阵高度同步的 γ 波"], src: "Borjigin 等 · PNAS · 2013" },
  { s: tb(30, 0.5), e: tb(33), x: 80, y: 90, lines: ["4 位临终病人撤除呼吸机后", "2 位出现 γ 波激增，集中在大脑后部"], src: "Xu 等 · PNAS · 2023" },
  { s: tb(41, 0.5), e: tb(45), x: 80, y: 90, lines: ["小鼠与斑马鱼死后", "共 1063 个基因的转录本变多"], src: "Pozhitkov 等 · Open Biology · 2017" },
  { s: tb(56, 1), e: tb(59), x: 80, y: 90, lines: ["碳、氧在恒星内部聚变生成", "铁来自恒星核心与超新星"], src: "恒星核合成" },
  { s: tb(60, 1), e: tb(63), x: 80, y: 90, lines: ["《平面国》Flatland"], src: "Edwin A. Abbott · 1884" },
  { s: tb(66, 0.5), e: tb(68), x: 80, y: 90, lines: ["「在第四维的状态下……", "生和死的概念已经完全被超越了」"], src: "刘丰讲座 · 良师雅集整理 · 2019" },
  { s: tb(74, 0.5), e: tb(76), x: 80, y: 90, lines: ["Death is a stripping away", "of all that is not you."], src: "托利《当下的力量》第 2 章 · 1997" },
];

// 以上时间都是「旧画面时间」（无配音版，按小节排）。REF_S/REF_E 也是旧画面时间。
export const REF_S = tb(78);
export const REF_E = REF_S + 6.5;

// ---------- 配音版（2026-12-11）：成片时间跟着用户的录音走 ----------
// vo.json 由 tools/ep05_vo.py 生成：新字幕 + 成片时间 ↔ 旧画面时间的分段线性映射（WARP）。
// 画面照旧按 tb() 写，Death.tsx 每一帧先把成片时间换成旧画面时间再画；字幕、引文卡、出处卡的淡入淡出按成片时间算。
export type VoSub = { s: number; e: number; text: string; hl?: string; hidden?: boolean };
export const VO_SUBS: VoSub[] = VO.subs as VoSub[];
const WARP: [number, number][] = VO.warp as [number, number][];
const interp = (x: number, xs: number[], ys: number[]) => {
  if (x <= xs[0]) return ys[0] + (x - xs[0]);
  const n = xs.length - 1;
  if (x >= xs[n]) return ys[n] + (x - xs[n]);
  let i = 0;
  while (xs[i + 1] < x) i++;
  return ys[i] + ((x - xs[i]) / (xs[i + 1] - xs[i])) * (ys[i + 1] - ys[i]);
};
const W_OLD = WARP.map((w) => w[0]);
const W_NEW = WARP.map((w) => w[1]);
export const toOld = (tNew: number) => interp(tNew, W_NEW, W_OLD);
export const toNew = (tOld: number) => interp(tOld, W_OLD, W_NEW);
export const OUTRO_S: number = VO.outroS;
export const OUTRO_DUR = 8.0;
export const TOTAL: number = VO.total;

export const REFS = [
  "Harvard Ad Hoc Committee · JAMA · 1968",
  "Borjigin 等 · PNAS · 2013　　Xu 等 · PNAS · 2023",
  "Pozhitkov 等 · Open Biology · 2017　　Sender 等 · PLoS Biology · 2016",
  "《中阴闻教得度》伊文思-温慈英译 1927　　《论语·先进》　　《庄子·至乐》《知北游》",
  "E. A. Abbott《平面国》1884　　刘丰讲座（良师雅集整理，2019）　　托利《当下的力量》1997",
  "音乐：\"Gymnopedie No 1\" Kevin MacLeod (incompetech.com) · CC BY 4.0",
  "画面为示意",
];
