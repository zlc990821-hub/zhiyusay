// EP10 timeline: every shot is anchored to a subtitle line of the edited voice track (subtitles.json).
import subsJson from "../../../episodes/EP10_情绪/subtitles.json";
import { Sub } from "../components/Subtitles";

export const SUBS = subsJson as Sub[];
export const FPS = 30;
export const EP10_DURATION = 188.26;

/** start (or end) of the subtitle line beginning with `prefix` */
export const at = (prefix: string, end = false) => {
  const s = SUBS.find((x) => x.text.startsWith(prefix));
  if (!s) throw new Error(`EP10: no subtitle starting with ${prefix}`);
  return end ? s.end : s.start;
};

export const T = {
  // 开场：话刚出口 / 门刚摔上
  ever: at("有没有过"), said: at("话刚说出口"), door: at("门刚摔上"), who1: at("可那句话"), who2: at("那扇门"), notYou: at("那一秒，做决定"),
  ep: at("这一期，就讲清楚"), title: at("情绪，是谁在替你"),
  // 误解：锅
  think: at("很多人以为"), pot: at("像一锅水"), guess: at("其实，它更像"),
  // 四层
  four: at("我们把一个人看成"), names: at("身、迹、我、观"), lower: at("情绪，是从最底下"),
  // 身
  body: at("先动的，是身"), beat: at("心跳加快"), notYet: at("你还没想明白"), alarm: at("身体已经拉响"), cant: at("可光看心跳"),
  same: at("同样一阵心跳"), fear: at("可以是害怕"), love: at("可以是心动"), coffee: at("也可以，只是咖啡"),
  // 迹
  which: at("那它到底是哪一种"), trace: at("这就轮到迹"), rewind: at("大脑会去翻旧账"), last: at("上一次心跳这么快"), tone: at("上一次有人用"), despise: at("是看不起你"),
  so: at("于是，它给"), caption: at("配上一行字幕"), sameCap: at("同一阵心跳，配什么"), past: at("看你的过去"),
  // 饿
  some: at("还有一些时候"), angryAt: at("你以为你在生"), hungry: at("其实，是你饿了"),
  // 小我
  last2: at("最后一步"), grab: at("小我一把抢过"), iam: at("“我很生气"), notA: at("不是“有一阵"), isMe: at("是“我，就是"),
  words: at("话，就是在这一秒"), slam: at("门，就是在这一秒"),
  // 委员会
  whoDec: at("所以，是谁在替你"), bodyA: at("身拉了警报"), traceC: at("迹写了字幕"), smallS: at("小我盖了章"), real: at("从头到尾"), never: at("一句都没被问过"),
  // 反转
  better: at("那情绪，是不是"), opp: at("恰恰相反"), patient: at("有一位病人"), vmpfc: at("大脑前额叶"), flat: at("情绪变得很淡"), iq: at("他智力测试"),
  tueWed: at("可约下次见面"), halfHr: at("他来回比较了"), noEmo: at("没有情绪，"), cant2: at("人连一件小事"), notTrouble: at("情绪不是来捣乱"), letter: at("它是来送信的"),
  // 观
  how: at("那这封信"), up: at("往上走一层"), guan: at("观不跟着"), sees: at("它只是看见"), oh: at("哦，来了一阵"),
  // 试一下
  tryIt: at("你现在就可以"), think2: at("想一件让你烦"), dont: at("别说“我很烦"), instead: at("换一句"), notice: at("“我注意到"), feel: at("感觉到了吗"), step: at("你从情绪里面"), stand: at("站到了看它"),
  // 科学
  sci: at("这件事，科学"), school: at("有一派很有影响"), brainSig: at("情绪是大脑拿"), pastExp: at("和过去的经验"), exp: at("还有实验发现"), name: at("给情绪说出"), amy: at("大脑里拉警报"), quiet: at("会安静一些"),
  what: at("可那个“看见”"), noOne: at("今天，还没人"),
  // 结尾
  next: at("下次，话到嘴边"), deliver: at("让情绪把信送到"), reply: at("回不回信"), dunno: at("不知道，所以继续"),
};
export const T_END = EP10_DURATION;
