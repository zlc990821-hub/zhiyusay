// EP09 timeline: every shot is anchored to a subtitle line of the edited voice track (subtitles.json).
import subsJson from "../../../episodes/EP09_记忆/subtitles.json";
import { Sub } from "../components/Subtitles";

export const SUBS = subsJson as Sub[];
export const FPS = 30;
export const EP09_DURATION = 194.45;

/** start (or end) of the subtitle line beginning with `prefix` */
export const at = (prefix: string, end = false) => {
  const s = SUBS.find((x) => x.text.startsWith(prefix));
  if (!s) throw new Error(`EP09: no subtitle starting with ${prefix}`);
  return end ? s.end : s.start;
};

export const T = {
  // 开场：你以为的“我”
  you: at("你以为的"), name: at("名字，长相"), liked: at("喜欢过谁"), allMem: at("全是记忆"), gone: at("那要是记忆全没了"), left: at("这个“我”，还剩下"),
  ep: at("这一期，就讲清楚"), title: at("记忆没了，我还是我吗"),
  // 四层
  split: at("要回答它"), four: at("我们的看法是"),
  body: at("最底下一层"), beat: at("心跳，呼吸"), learned: at("学会了，就不用"), bodyMem: at("身体，有它自己"),
  trace: at("往上一层，是迹"), every: at("你经历的每一件事"), isMem: at("这就是记忆"), inTime: at("迹，是写在时间里"), frame: at("一格一格"),
  fade: at("会褪色"), rewrite: at("你每想起一次"),
  self: at("再往上，是我"), running: at("是此刻正在运行"), temper: at("你的脾气"), next: at("你下一句"),
  guan: at("最上面一层"), exp: at("是那个“正在经历”"), flower: at("你看见一朵花"), seer: at("看见它的，是观"), notTime: at("在我们的世界观里"), noForget: at("所以，它不会被忘"),
  // 小我
  problem: at("那问题出在哪"), habit: at("出在“我”有个习惯"), stare: at("它总盯着"), built: at("这个被往事拼出来"), small: at("我们叫它：小我"),
  says: at("小我会说"), betrayed: at("那个被辜负过"), notGood: at("那个不够好"), onlyTrace: at("其实，那只是迹"),
  // 记忆没了
  what: at("所以，记忆没了，会发生"), lost: at("没了的，是迹"), piano: at("身还在"), home: at("脚还认得"), selfStays: at("我还在"), guanStays: at("观，一直都在"),
  notAll: at("连迹，也没有全没"), others: at("你活过的痕迹"), nameCalled: at("只要还有人记得"), share: at("你就还留着一份"),
  scatter: at("真正会散的"), notYou: at("可它，本来就不是你"), notYouEnd: at("可它，本来就不是你", true),
  // 边界
  sci: at("这套看法"), brain: at("大脑里，没有"), patients: at("丢了往事的人"), love: at("对一个人的感情"),
  untest: at("还有一部分，今天"), higher: at("观在不在更高"), after: at("人走之后"), dontKnow: at("我们不假装知道"),
  // 收束
  change: at("可它至少能改变"), past: at("你怎么对待"), road: at("过去，是你走过的路"), walker: at("你，是那个在走路的"), rain: at("路可以被雨冲掉"),
  again: at("也可以重新走一遍"), stays: at("走路的人，一直都在"), someday: at("要是有一天"), hope: at("你希望那个还在的你"), dunno: at("不知道，所以继续"),
};
export const T_END = EP09_DURATION;
