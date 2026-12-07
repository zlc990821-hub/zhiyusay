// EP05 timeline: every shot is anchored to a subtitle line of the edited voice track (subtitles.json).
import subsJson from "../../../episodes/EP05_观察/subtitles.json";
import { Sub } from "../components/Subtitles";

export const SUBS = subsJson as Sub[];
export const FPS = 30;
export const EP05_DURATION = 321.94;

/** start (or end) of the subtitle line beginning with `prefix` */
export const at = (prefix: string, end = false) => {
  const s = SUBS.find((x) => x.text.startsWith(prefix));
  if (!s) throw new Error(`EP05: no subtitle starting with ${prefix}`);
  return end ? s.end : s.start;
};

export const T = {
  // cold open
  hot: at("网上有句话很火"), claim: at("量子力学证明了"), elec: at("说的是电子"), game: at("它好像在跟物理学家"),
  run: at("你不看它，它乱跑"), turn: at("你一回头"), real: at("这不是段子"), know: at("那电子，真的知道"),
  ep: at("这一期，就讲清楚"), title: at("量子力学里的“观察”，到底"), half: at("先给你答案的一半"), notYou: at("可那个“观察者”"),
  // double slit
  how: at("那个实验，到底"), wall: at("一面墙，开两条"), fire: at("往墙上一颗一颗"), hit: at("打中哪儿"), k: at("打上几千颗"), fr: at("这些点，排成了"),
  wave: at("这种条纹，只有波"), both: at("同时穿过两条缝"), one: at("可电子是一颗一颗来的"), who: at("它在跟谁叠"), self: at("跟它自己"),
  team: at("一颗电子，硬是"), run2: at("这，就是“乱跑”"),
  det: at("那就在缝边装个探测器"), gone: at("条纹立刻没了"), stone: at("电子像一颗颗"), onlyOne: at("一次只走一条缝"), stand: at("这，就是“站好”"),
  tono: at("1989 年"), shot: at("真的把电子"), grow: at("拍下了条纹"),
  why: at("为什么会这样"), before: at("在路被弄清楚之前"), lr: at("量子力学不说它走左边"), share: at("两条路，它都"), stack: at("叠在一起，就成了"),
  known: at("路一旦被弄清"), byWho: at("问题是：被谁弄清"),
  // consciousness
  people: at("很多人说：被人"), mind: at("是你的意识"), wigner: at("诺贝尔奖得主维格纳"), later: at("可到了晚年"), why3: at("为什么？"),
  care: at("因为条纹在不在"), touch: at("想知道电子走哪条缝"), rec: at("这一碰"), left: at("只要记录留下了"), noRead: at("哪怕没人去读"),
  light: at("一束光，可以"), detector: at("一个探测器，可以"), air: at("一屋子空气"),
  // Vienna
  y2003: at("2003 年"), gas: at("往仪器里一点点放气体"), fainter: at("气体越多"), noEye: at("这一次的观察者"), noAddr: at("连个固定住址"),
  tell: at("它们撞一下"), notLook: at("所以，量子力学里的“观察”，不是"), collide: at("是碰撞，是留下记录"),
  // keys
  key: at("那你的钥匙"), pockets: at("同时待在两个口袋里"), no: at("不能。"), other: at("它只会待在"), big: at("因为大东西"),
  every: at("每一秒，都有"), privacy: at("你的钥匙，毫无隐私"),
  insole: at("网上卖的“量子鞋垫”"), times: at("每秒被“观察”"), quantum: at("它确实很量子"), feet: at("只是这件事，对你的脚"),
  // moon
  einstein: at("“观察”这件事，当年"), walk: at("有一次散步"), pais: at("问身边的年轻"), believe: at("“你真的相信"), moonQ: at("月亮只有在你看它"),
  today: at("今天的物理学，可以替"), noNeed: at("不用你看。"), sun: at("阳光天天照我"), enough: at("我被看得够够的"),
  // Wang Yangming / Berkeley
  eastWest: at("其实这个问题，东西方"), wang: at("五百年前，王阳明"), flower: at("这花自开自落"), wangSaid: at("王阳明说："),
  q1: at("“你未看此花时"), q2: at("你来看此花时"), berk: at("两百年后，英国哲学家"), esse: at("存在，就是被感知"),
  phys: at("用物理学看，没人看的花"), lit: at("也一直被阳光照着"), notYours: at("花在不在"), another: at("可王阳明说的，是另一件事"),
  means: at("花对你意味着什么"), wait: at("要等你看见它"), beauty: at("花美不美"), heart: at("那是心学"), notProph: at("也不是古人预言"),
  same: at("只是隔着几百年"), world: at("没人看的时候，世界还在吗"),
  // open question
  solved: at("那么，观察的谜"), half2: at("只解开了一半"), knew: at("条纹为什么消失"), more: at("可还有一件事"), here: at("那颗电子，最后"),
  collapse: at("有人说，在那一刻"), all: at("有人说，每一种可能"), branch: at("只是世界分成了"), otherW: at("照这个说法"), swipe: at("你已经把这个视频"),
  thanks: at("感谢这一支的你"), argue: at("一百年了"),
  // ending
  back: at("回到那块屏幕"), each: at("每一个亮点"), record: at("都是一颗电子"), so: at("所以，“你一看"), right: at("对的一半是"),
  wrong: at("错的一半是"), dust: at("一束光，一粒灰尘"), whyThis: at("至于为什么是这个结果"), dunno: at("不知道，"), explore: at("所以，继续探索"),
};
export const T_END = EP05_DURATION;
