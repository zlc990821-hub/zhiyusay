import { Injectable } from '@nestjs/common';
import type { CardData } from './card-data.types';
import { QUIZ, RESULT } from '../waihai/waihai.content';

const CARD_DATA: CardData = {
  contractVersion: '1.0.0',
  displayMode: 'quiz',
  views: {
    quiz: QUIZ,
    result: RESULT,
  },
  meta: {
    source: 'waihai-static',
  },
};

@Injectable()
export class CardDataService {
  /**
   * 组装 CardData：8 个时刻（题目）、三种做法（选项）和结果文案，内容见 waihai.content.ts。
   * 内容固定，不读用户数据。
   */
  buildCardData(_openId?: string, _delegateToken?: string): CardData {
    return CARD_DATA;
  }

  buildDyCardResponse(openId?: string, delegateToken?: string): { success: boolean; data: string } {
    try {
      const payload = this.buildCardData(openId, delegateToken);
      return {
        success: true,
        data: JSON.stringify(payload),
      };
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : '获取卡片数据失败';
      console.error('[CardData] build failed:', error);
      return {
        success: false,
        data: JSON.stringify({ error: message }),
      };
    }
  }
}
