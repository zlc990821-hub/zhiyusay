// EP06 timeline: every shot is anchored to a subtitle line of the edited voice track (subtitles.json).
import subsJson from "../../../episodes/EP06_计算/subtitles.json";
import { Sub } from "../components/Subtitles";

export const SUBS = subsJson as Sub[];
export const FPS = 30;
export const EP06_DURATION = 312.3;

/** start (or end) of the subtitle line beginning with `prefix` */
export const at = (prefix: string, end = false) => {
  const s = SUBS.find((x) => x.text.startsWith(prefix));
  if (!s) throw new Error(`EP06: no subtitle starting with ${prefix}`);
  return end ? s.end : s.start;
};
/** start of the n-th (0-based) subtitle line beginning with `prefix` */
export const atN = (prefix: string, n: number) => {
  const s = SUBS.filter((x) => x.text.startsWith(prefix))[n];
  if (!s) throw new Error(`EP06: no subtitle #${n} starting with ${prefix}`);
  return s.start;
};

export const T = {
  // cold open
  you: at("你现在，就活在"), moon: at("窗外的月亮"), code: at("都是代码跑出来"), stingy: at("这台电脑还挺抠门"), render: at("你没在看的地方"),
  gpu: at("量子力学那些怪事"), ep: at("这一期，我们先当"), check: at("一条一条去查"), title: at("宇宙，会不会是一台计算机"),
  // 1: information
  q1: at("第一条：电脑算的"), info: at("信息。"), infoQ: at("信息又是什么"), game: at("我们来玩个游戏"), think: at("你心里想好"),
  ask: at("我只问是非题"), alive: at("还在世吗"), good: at("只要问得好"), million: at("就能从一百万"), half: at("每问一次"),
  cut20: at("砍二十刀"), bit: at("这一刀，就叫"), shannon: at("1948 年"), selfie: at("文字、声音"), yesno: at("都能拆成一串"),
  but: at("可“是”和“否”"), brain: at("听起来只是脑子里"), real: at("它跟真实的世界"),
  // Maxwell's demon
  maxwell: at("1867 年"), demon: at("想出一个小妖精"), door: at("它守在盒子中间"), fast: at("快的分子来了"), slow: at("慢的来了"),
  free: at("不费一点力气"), ep4: at("还记得第4期吗"), entropy: at("熵，只能增加"), reverse: at("这个小妖精，把它倒"),
  argue: at("物理学家为它吵了"), cheat: at("它到底哪里作弊"),
  landauer: at("1961 年"), erase: at("删除信息，是要交"), bennett: at("二十年后"), caught: at("用这条规矩抓住"),
  remember: at("它得记住每个分子"), full: at("记性再好"), delete: at("想接着干活"), heat: at("一删，热量"), noLess: at("熵，一点没少"),
  y2012: at("2012 年，法国"), bead: at("用一颗小玻璃珠"), little: at("很少，但一分"), chat: at("你每删一条"), fee: at("宇宙都要收一笔"),
  physical: at("兰道尔有句名言"), ok1: at("第一条，对上了"),
  // 2: computing
  q2: at("第二条：宇宙真的"), stone: at("一颗石头落地"), rule: at("都是按规则"), compute: at("在一些物理学家眼里"),
  lloyd: at("2002 年"), account: at("给宇宙算了笔账"), bang: at("从大爆炸到现在"), ops: at("它最多做了"),
  wheeler: at("惠勒走得更远"), every: at("每一个粒子"), yesno2: at("都来自一个个"), guess: at("这是猜想"), ok2: at("第二条，也说得通"),
  // 3: saving GPU
  q3: at("第三条：它真的在省"), lastEp: at("上一期说过"), noSave: at("一秒也没省下"), crazier: at("更离谱的在后面"),
  feynman: at("1981 年"), sim: at("模拟量子世界"), double: at("每多一个小粒子"), three00: at("三百个"), atoms: at("就比宇宙里的原子"),
  notSave: at("所以，量子力学不是"), burn: at("它是全宇宙最烧"), bad3: at("第三条，正好反了"),
  fsaid: at("费曼说"), qsim: at("想模拟它"), qc: at("这，也是量子计算机"),
  // Bostrom
  toss: at("那这个假设能扔"), notYet: at("还不行"), bostrom: at("2003 年"), future: at("假如将来的文明"), conscious: at("能在电脑里模拟"),
  again: at("还一遍一遍"), more: at("那被模拟出来的人"), you2: at("你随便是谁"), many: at("很多人到这儿"), proved: at("科学证明了"),
  didnt: at("可博斯特罗姆没"), three: at("他说的是"), least: at("至少有一件"), c1: at("文明，几乎都"), c2: at("走到了，也没"), c3: at("或者，我们几乎"),
  uneasy: at("三个选项"),
  // 4: pixels
  q4: at("最后一条"), y2012b: at("2012 年，几位"), pixel: at("真去找过"), lattice: at("如果世界是在格子"), ray: at("最高能的宇宙射线"),
  notSeen: at("目前，没看到"), proveNot: at("可就算看不到"), noLeak: at("好的模拟"),
  // Zhuangzi / Descartes
  inside: at("从里面分不出"), zhuang: at("两千多年前"), dream: at("庄子梦见"), woke: at("醒来"), zq1: at("是庄周梦见"), zq2: at("还是蝴蝶"),
  descartes: at("近两千年后"), devil: at("要是有个魔鬼"), found: at("他找到一样"), doubt: at("我在怀疑"),
  ruler: at("用物理学看，梦里"), ruler2: at("用的是梦里的尺子"), good2: at("只要那台电脑够好"), outside: at("你在里面"),
  even: at("可就算这是一场"), curious: at("你此刻的好奇"), philo: at("这是哲学"),
  // ending
  back: at("回到开头那句"), you3: atN("你现在，就活在", 1), four: at("四条查完"), r2: at("宇宙在算，说得通"), r3: at("省显卡，反了"), r4: at("像素，没找到"),
  whose: at("那它到底是不是"), oneBit: at("这个问题，本身"), yesNo: at("是，或者否"), untold: at("这个比特，宇宙还没"), dunno: at("不知道，"), explore: at("所以，继续探索"),
};
export const T_END = EP06_DURATION;
