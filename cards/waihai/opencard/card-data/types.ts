/**
 * CardData 类型定义（SSOT）。「你的外海在哪里？」
 * 同步：server/src/card-data/card-data.types.ts；内容来源：server/src/waihai/waihai.content.ts。
 * `@/services/card-data` 会 re-export 本文件全部类型。
 */

/** 三种做法：L 照常（内湖）/ M 心里默念 / R 做点什么才安心 */
export type ChoiceId = 'L' | 'M' | 'R';

export interface ChoiceOption {
  id: ChoiceId;
  label: string;
}

export interface Moment {
  id: string;
  /** 题目里的完整场景 */
  scene: string;
  /** 结果里用的短名（2–3 字） */
  short: string;
}

/** 答题视图：8 个时刻，一题一屏 */
export interface QuizViewPayload {
  /** 每题题干下的小字提问 */
  prompt: string;
  moments: Moment[];
  options: ChoiceOption[];
}

/** 结果视图：卡面在作答完成后展示的固定文案 */
export interface ResultViewPayload {
  seaTitle: string;
  lakeTitle: string;
  /** 一处外海都没有时 */
  seaEmpty: string;
  /** 一处内湖都没有时 */
  lakeEmpty: string;
  summary: string;
  retryText: string;
  cluesText: string;
  /** 卡内「看三条线索」跳转的落地页路径（不含 query） */
  landingPath: string;
  /** 跳转时携带答案的 query 参数名 */
  answerParam: string;
}

export interface CardDataViews {
  quiz: QuizViewPayload;
  result: ResultViewPayload;
}

export interface CardData {
  contractVersion: string;
  displayMode: 'quiz';
  views: CardDataViews;
  meta?: {
    source?: string;
  };
}

/** 平台 dy_card/data 外层响应壳（固定） */
export interface DyCardApiResponse {
  success: boolean;
  data: string;
  message?: string;
}
