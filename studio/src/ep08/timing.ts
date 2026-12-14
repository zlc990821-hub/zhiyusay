// EP08 timeline: every shot is anchored to a subtitle line of the edited voice track (subtitles.json).
import subsJson from "../../../episodes/EP08_高维/subtitles.json";
import { Sub } from "../components/Subtitles";

export const SUBS = subsJson as Sub[];
export const FPS = 30;
export const EP08_DURATION = 264.3;

/** start (or end) of the subtitle line beginning with `prefix` */
export const at = (prefix: string, end = false) => {
  const s = SUBS.find((x) => x.text.startsWith(prefix));
  if (!s) throw new Error(`EP08: no subtitle starting with ${prefix}`);
  return end ? s.end : s.start;
};

export const T = {
  // 冷开场：四维生物在看你
  watch: at("假设此刻"), now: at("正在看你"), paperLike: at("它看你，就像"), door: at("你关着门"), heart: at("你的心在跳"),
  key: at("你锁在抽屉"), take: at("它不用开锁"), geo: at("这不是科幻"),
  ep: at("这一期，就讲清楚"), title: at("四维空间，到底是什么样"), why: at("我们为什么看不见"),
  // 你当一次四维生物
  noRush: at("先别急着想"), draw: at("拿一张纸"), wall: at("再给它画一圈墙"), shut: at("门，关上"), sealed: at("对纸上的小人"),
  above: at("可你从上面看下去"), clear: at("屋里有什么"), lift: at("你甚至能把屋里"), intact: at("墙，一点没破"), ghost: at("纸上的小人只会觉得"),
  same: at("你对这张纸做的事"), same2: at("就是四维生物"), sameEnd: at("就是四维生物", true),
  // 平面国
  y1884: at("1884年"), wrote: at("把这件事写成"), flat: at("叫《平面国》"), hero: at("主角是一个正方形"), dirs: at("住在一个只有"),
  ball: at("有一天，一个球"), saw: at("正方形看见了什么"), dot: at("一个点，凭空"), grow: at("长成一个圆"), shrink: at("又慢慢缩小"),
  fromAbove: at("球说：我是从你"), up: at("正方形说：上面"), whichUp: at("哪个方向是上面"), explain: at("球解释了半天"),
  poke: at("只好伸手"), inside: at("从里面"), scream: at("正方形一声惨叫"),
  lifted: at("后来，球把正方形"), look: at("看了一眼平面国"), houses: at("家家户户"), bare: at("全都一览无余"),
  ask: at("正方形开窍了"), askB: at("那你也让我看看"), stomach: at("球说：你要我"), cant: at("它做不到"), trapped: at("因为它，也被困在"),
  laugh: at("我们看这段"), us: at("可那个球，就是我们"),
  // 庄子 + 我们被困在三个方向里
  zz: at("庄子说"), zz1: at("因为它被困在一块"), zz2: at("夏天的虫子"), zz3: at("因为它被困在一段"), three: at("我们，被困在三个"),
  // 四维球穿过房间
  room: at("所以，要是一个四维的球"), slice: at("你看到的，也只是"), pop: at("空气里凭空"), swell: at("越胀越大"), untouched: at("房间里的东西"),
  // 镜像
  trick: at("四维生物还有一招"), left: at("纸上的小人，脸朝左"), spin: at("它在纸上怎么转"), flip: at("可你把它拿起来"), right: at("它就朝右了"),
  you: at("四维生物对你"), yank: at("把你拎出去"), wake: at("你醒来，心脏"), worse: at("更麻烦的是"), chiral: at("吃的东西里"), food: at("翻过来的你"),
  // 三体 + 猜想
  santi: at("《三体》"), foil: at("二向箔"), worst: at("我们都觉得"), bold: at("可有一个更大胆"), reverse: at("把这件事倒过来"),
  painting: at("万一，我们本来"), like: at("就像那个四维的球"), shadow: at("只留下一个"), all: at("我们看到的一切"), time: at("还有一秒一秒"),
  higher: at("会不会也只是"), layer: at("穿过我们这一层"), untestable: at("这个猜想，今天"),
  // 科学的边界
  exist: at("那四维空间，到底有没有"), notYet: at("物理学的回答"), special: at("三维，确实"), knot: at("只有在三维里"), undo: at("到了四维，什么结"),
  lace: at("四维生物，没法系鞋带"), small: at("就算真有多出来"), hair: at("引力在一根头发丝"), still3: at("还是老老实实"),
  // 施莱夫利
  never: at("我们被困在三维里，一辈子"), y1850: at("可一百七十多年前"), name: at("叫施莱夫利"), pen: at("用一支笔"), six: at("一共六种"),
  unseen: at("他一个都没亲眼"), drew: at("看不见第四维，人却"), squareUp: at("就像纸上的正方形"),
  // 结尾
  next: at("下次你低头"), cantSee: at("纸上的小人，看不见你"), someone: at("那此刻，有没有谁"), lookDown: at("也正这样低头"), dunno: at("不知道，所以继续"),
};
export const T_END = EP08_DURATION;
