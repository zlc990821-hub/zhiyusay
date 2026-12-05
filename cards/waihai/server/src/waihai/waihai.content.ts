/**
 * 「你的外海在哪里？」的全部内容（兴趣卡与落地页共用）。
 * 研究出处：
 * - Malinowski, B. (1925/1948). Magic, Science and Religion. 特罗布里恩群岛：内湖捕鱼不做法，外海捕鱼有大量仪式。
 * - Gmelch, G. (1971). Baseball Magic. Trans-action 8(8). 击球、投球前仪式多，接球几乎没有。
 * - Brooks, A. W. et al. (2016). Don't stop believing: Rituals improve performance by decreasing anxiety.
 *   Organizational Behavior and Human Decision Processes 137, 71–85. 唱歌前做「仪式」的一组心率更低、唱得更准。
 */
import type { ChoiceOption, Moment, QuizViewPayload, ResultViewPayload } from '../card-data/card-data.types';

export const MOMENTS: Moment[] = [
  { id: 'exam', scene: '考试或面试的前一天', short: '考前' },
  { id: 'flight', scene: '飞机起飞的那一刻', short: '起飞' },
  { id: 'waiting', scene: '等成绩或录用通知的那几天', short: '等结果' },
  { id: 'gacha', scene: '抽卡，或者拆盲盒', short: '抽卡' },
  { id: 'match', scene: '看一场重要的比赛，或者自己上场', short: '比赛' },
  { id: 'confess', scene: '表白之后，等对方回消息', short: '等回复' },
  { id: 'commute', scene: '每天早上出门上班', short: '出门' },
  { id: 'cooking', scene: '做一道你很拿手的菜', short: '做菜' },
];

export const OPTIONS: ChoiceOption[] = [
  { id: 'L', label: '照常过，什么都不做' },
  { id: 'M', label: '心里默念一句' },
  { id: 'R', label: '做点什么才安心' },
];

export const QUIZ: QuizViewPayload = {
  prompt: '这时候，你会……',
  moments: MOMENTS,
  options: OPTIONS,
};

export const LANDING_PATH = 'pages/index/index';
export const ANSWER_PARAM = 'a';

export const RESULT: ResultViewPayload = {
  seaTitle: '你的外海',
  lakeTitle: '你的内湖',
  seaEmpty: '这 8 个时刻，都还在你的内湖里。',
  lakeEmpty: '一处也没有',
  summary: '你想做点什么的地方，多半是结果不在你手里的地方。',
  retryText: '再测一次',
  cluesText: '看三条线索',
  landingPath: LANDING_PATH,
  answerParam: ANSWER_PARAM,
};

export interface Clue {
  no: string;
  when: string;
  title: string;
  text: string;
}

export interface LandingContent {
  /** 落地页首屏背景：与兴趣卡同一张夜海图（平台返回地址，9:16，下部延展为主色 #021934） */
  heroImage: string;
  intro: string;
  momentsTitle: string;
  choiceShort: Record<'L' | 'M' | 'R', string>;
  pendingHint: string;
  clues: Clue[];
  conclusion: string;
  question: string;
  signature: string;
}

export const LANDING: LandingContent = {
  heroImage: 'https://lf-aihub.douyinpic.com/obj/developer/card_7715652900906699555_ext/9fe4dc79d26c.png',
  intro: '一百年前，人类学家在太平洋的岛上看到：渔民在平静的内湖打鱼，从不做法；一出外海，就是一整套仪式。',
  momentsTitle: '你的 8 个时刻',
  choiceShort: { L: '照常', M: '默念', R: '做点什么' },
  pendingHint: '把 8 个时刻都选完，就能看到你的外海。',
  clues: [
    {
      no: '线索 1',
      when: '1915–1918 · 特罗布里恩群岛',
      title: '内湖不做法，外海一整套',
      text: '人类学家马林诺夫斯基在岛上住了几年。他发现，渔民在内湖打鱼又稳又安全，从不念咒；可一到风浪难测的外海，出海前后都有一整套仪式。',
    },
    {
      no: '线索 2',
      when: '1971 · 美国职业棒球',
      title: '击球前最多，接球时几乎没有',
      text: '人类学家格梅尔奇调查职业棒球手：同一批球员，在成功率只有三成左右的击球、投球前，各种小仪式最多；在成功率九成以上的接球时，几乎没人做仪式。',
    },
    {
      no: '线索 3',
      when: '2016 · 哈佛商学院',
      title: '相信是仪式，心跳就降了下来',
      text: '布鲁克斯等人请人上台唱歌，唱之前先做一套怪动作：画下心情、撒点盐、数到五、把纸揉掉。被告知「这是仪式」的那组，比「随便做做」的那组心跳更低，唱得也更准。',
    },
  ],
  conclusion: '所以：越是结果不在你手里的地方，人越想做点什么。那一点仪式，是给自己的定心丸。',
  question: '你最离不开的那个小仪式，是什么？',
  signature: '离心力 · 不知道，所以继续探索',
};
