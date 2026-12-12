// EP07 timeline: every shot is anchored to a subtitle line of the edited voice track (subtitles.json).
import subsJson from "../../../episodes/EP07_梦/subtitles.json";
import { Sub } from "../components/Subtitles";

export const SUBS = subsJson as Sub[];
export const FPS = 30;
export const EP07_DURATION = 265.9;

/** start (or end) of the subtitle line beginning with `prefix` */
export const at = (prefix: string, end = false) => {
  const s = SUBS.find((x) => x.text.startsWith(prefix));
  if (!s) throw new Error(`EP07: no subtitle starting with ${prefix}`);
  return end ? s.end : s.start;
};
export const atN = (prefix: string, n: number) => {
  const s = SUBS.filter((x) => x.text.startsWith(prefix))[n];
  if (!s) throw new Error(`EP07: no subtitle #${n} starting with ${prefix}`);
  return s.start;
};

export const T = {
  // cold open
  dream: at("你有没有做过"), exam: at("明天考试"), grad: at("可你明明"), weird: at("更离谱的是"), noOdd: at("一点不觉得"),
  ep: at("这一期，就讲清楚"), first: at("要回答它"), closed: at("你睡着了"), who: at("那这场梦"), whoEnd: at("那这场梦", true),
  // suspects
  one: at("我们一个一个"), s1: at("第一个嫌疑人"),
  y1951: at("1951年"), aser: at("研究生阿塞林斯基"), son: at("给八岁的儿子"), eyes: at("记录他睡觉"), jump: at("半夜，记录笔"), broken: at("他第一反应"),
  look: at("走过去一看"), rem: at("眼皮底下"), wake: at("这时候把人叫醒"), said: at("我刚才在做梦"),
  remName: at("这就是“快速"), active: at("这时的大脑"), body: at("可身体呢"), locked: at("被锁住了"), except: at("除了眼睛"), most: at("大部分肌肉"),
  cat: at("有科学家把猫"), stand: at("猫睡着以后"), pounce: at("扑向一只"), out1: at("所以，身体不在场"), door: at("它被锁在门外"),
  s2: at("第二个嫌疑人"), judge: at("那个会判断"), wait: at("会说“等一下"), scan: at("科学家给做梦"), emo: at("管情绪的"), pfc: at("负责“这不对吧"), dim: at("却暗了"),
  writer: at("编剧在加班"), zz: at("庄子两千多年前"), zzq: at("“方其梦也"), zzx: at("做梦的时候"), out2: at("所以，白天的你"), why: at("这就是为什么梦"),
  s3: at("第三个嫌疑人"), seen: at("梦里的人"), seen2: at("大多是白天"), riyou: at("可“日有所思"), half: at("只对了一半"), replay: at("原样重演"), pct: at("只有百分之一"),
  test: at("你明早就能"), count: at("数一数"), pieces: at("有几块是昨天"), material: at("记忆不是观众"), recut: at("大脑把它拆碎"),
  // why
  what: at("剪来干什么"), thisIs: at("这，就是人为什么"), three: at("目前证据比较多"),
  store: at("存：白天"), store2: at("存进长期"), practice: at("练：最常见"), list: at("被追、往下掉"), crisis: at("几乎全是危机"), sim: at("梦像一台安全"),
  digest: at("消：做梦时"), chem: at("管紧张的"), again: at("白天的难受"), sting: at("却少了那股"),
  far: at("还有一派科学家"), use: at("离谱本身"), road: at("醒着只走熟路"),
  loewi: at("1921年，药理学家"), wrote: at("在梦里想到"), morning: at("第二天早上"), night2: at("好在第二天夜里"), lab: at("这一次，他直接"), nobel: at("后来，他因此"),
  sum: at("所以，人为什么会做梦"), sleep: at("睡着以后"), offline: at("大脑在离线"), sum3: at("存起来，练一练"), farRoad: at("顺便试试远路"), scene: at("梦，就是加工现场"),
  alt: at("也有人认为"), leak: at("梦只是加工时"), washer: at("就像洗衣机"), debate: at("哪种对"),
  // who is watching
  back: at("可是，回到那个问题"), noBody: at("身体不在"), onlyMat: at("记忆只是素材"), movie: at("那这场电影"),
  y2017: at("2017年"), ask: at("时不时把人叫醒"), q: at("刚才，脑子里"), found: at("他们发现"), hot: at("大脑后部"), yes: at("人醒来就说"), no: at("它一暗"),
  sw: at("科学找到了"), watcher: at("还没找到"),
  zz2: at("庄子还说过"), zz2q: at("“其寐也魂交"), zz2a: at("睡着时"), zz2b: at("醒来，身体"),
  hun: at("古人把人分成"), guess: at("顺着这个思路"), po: at("七魄，是身体"), heart: at("心跳、呼吸"), noWatch: at("它一直在"),
  ren: at("人魂，是白天"), ren2: at("会判断，会怀疑"), editor: at("梦里下班的"), tian: at("剩下的那个"), notBody: at("不跟着身体"), notId: at("也不跟着白天"),
  maybe: at("也许，每天晚上"), seat: at("是它坐在台下"), cut: at("被剪成一部"), untestable: at("这个猜想"),
  next: at("但下一次"), jolt: at("惊醒的那一秒"), whoLast: at("刚才在看这场梦"), dunno: at("不知道，所以继续"),
};
export const T_END = EP07_DURATION;
