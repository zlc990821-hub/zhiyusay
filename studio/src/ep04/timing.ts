// EP04 timeline: every shot is anchored to a subtitle line of the edited voice track (subtitles.json).
import subsJson from "../../../episodes/EP04_时间/subtitles.json";
import { Sub } from "../components/Subtitles";

export const SUBS = subsJson as Sub[];
export const FPS = 30;
export const EP04_DURATION = 328.75;

/** start (or end) of the subtitle line beginning with `prefix` */
export const at = (prefix: string, end = false) => {
  const s = SUBS.find((x) => x.text.startsWith(prefix));
  if (!s) throw new Error(`EP04: no subtitle starting with ${prefix}`);
  return end ? s.end : s.start;
};

export const T = {
  // cold open
  drop: at("往一杯清水里"), mush: at("它会卷成"), rev: at("现在，把这段画面"), fake: at("你一眼就知道"),
  say: at("可要你说出"), which: at("违反了哪一条"), cant: at("你会发现，说不出来"), phys: at("物理学家也说不出来"),
  book: at("翻遍物理课本"), noLaw: at("没有一条定律"), why: at("那它为什么从来不"), bigger: at("这件事，比看上去"),
  yday: at("你为什么回不到昨天"), mem: at("为什么记得过去"), same: at("都是同一个问题"), title: at("时间，为什么只能向前"),
  // billiards + laws
  balls: at("先看两颗台球"), hit: at("它们迎面撞上"), back: at("倒过来放，还是"), cantTell: at("你分不出"),
  laws: at("物理学最基本"), move: at("只管东西怎么动"), dir: at("不管时间往哪边走"), notIn: at("时间的方向，不在定律里"), where: at("那它藏在哪儿"),
  // cards
  deck: at("藏在一副扑克牌里"), fresh: at("刚拆封的新牌"), order: at("按花色"), one: at("这种顺序"), shuf: at("洗一次"),
  howMany: at("乱的排法有多少"), num: at("8 后面"), earth: at("比地球上的原子"), life: at("所以你洗一辈子牌"), never: at("也洗不回"),
  noBan: at("没有谁禁止"), onePath: at("只是整齐的路"), many: at("乱的路多到"),
  ink: at("墨也一样"), few: at("聚成一滴的方式"), lots: at("散开的方式"), name: at("物理学家给"), shang: at("叫熵"),
  // Boltzmann
  boltz: at("一百五十年前"), prove: at("想用数学证明"), losch: at("他的朋友洛施密特"), step: at("你算的每一步"), how: at("凭什么结果"),
  hitk: at("这一问"), ans: at("玻尔兹曼的回答"), notCant: at("熵不是不能减少"), howSmall: at("小到什么程度"), self: at("那滴墨自己聚回去"),
  sun: at("你等到太阳熄灭"), tail: at("不过，这个回答"), shuffle: at("牌要越洗越乱"), first: at("一开始，得先是"),
  // universe
  uni: at("宇宙的那副新牌"), even: at("那时，物质铺得"), ripple: at("起伏只有十万分之一"), ep1: at("第1期"), grav: at("对引力来说"),
  low: at("熵就越低"), since: at("从那以后"), gal: at("星系聚拢"), light: at("光和热撒向太空"), who: at("可是，谁排好了"), noAns: at("科学到今天"),
  // Confucius
  conf: at("两千五百年前"), quote: at("“逝者如斯夫"), river: at("时间像河水"), why2: at("可河水为什么"), drop2: at("因为有落差"),
  tdrop: at("时间的落差"), today: at("就是那副排好的新牌"),
  // footprints
  more: at("还有一件事"), yest: at("你记得昨天"), whyM: at("为什么？"), beach: at("看看沙滩上的脚印"), someone: at("它告诉你"),
  tomorrow: at("可沙滩上"), stepIn: at("踩出一个脚印"), up: at("熵增加了"), record: at("记录，只能"), memory: at("记忆，就是"),
  many2: at("所以很多物理学家"), feel: at("你感觉时间在流"), body: at("也许就是熵"), flow: at("可时间，真的在流吗"),
  // Einstein
  y1955: at("1955 年 3 月"), besso: at("爱因斯坦的老朋友"), letter: at("爱因斯坦给他的家人"), l1: at("“他比我早一步"), l2: at("这没什么"),
  l3: at("对我们这些"), l4: at("过去、现在和未来的分别"), l5: at("只是一种顽固的幻觉"), month: at("一个月后"),
  rel: at("他这么说"), simul: at("远处两件事"), obs: at("运动状态不同"), noNow: at("宇宙里，没有"), some: at("于是有人认为"),
  all: at("过去、现在、未来，一直都在"), bookP: at("就像一本书"), page: at("你只是正读到"),
  // Sengzhao
  seng: at("一千六百年前"), opp: at("却说了一句"), jh: at("“江河竞注而不流"), rush: at("江河奔腾"), noDrop: at("可没有一滴水"),
  notPred: at("这不是古人"), apart: at("只是隔着"), two: at("一位僧人"), doubt: at("都怀疑过"), argue: at("这个问题，物理学家"),
  // ending
  backInk: at("回到那一滴墨"), spread: at("它散开了"), notCan: at("不是不能，只是"), because: at("可正因为"), past: at("你才有了过去"),
  late: at("也有了“来不及”"), aug0: at("差不多和僧肇"), aug: at("奥古斯丁写道"), q1: at("“时间是什么"), q2: at("有人问我"),
  today2: at("今天的物理学"), noA: at("可这个问题，还是"), dunno: at("不知道，"), explore: at("所以，继续探索"),
};
export const T_END = EP04_DURATION;
export const T_NEXT = T.explore + 3.0;

// cold-open ink timing
export const T_IMPACT = T.drop + 1.45;            // the drop meets the water on "滴一滴墨"
export const T_FWD1 = T.rev + 2.35;                // forward playback until "倒过来放" is said
export const T_REV0 = T_FWD1 + 0.15, T_REV1 = T.fake - 0.35; // reversed back into a drop
export const T_LEAP = T_REV1 + 0.05;               // the drop leaps back out of the water
