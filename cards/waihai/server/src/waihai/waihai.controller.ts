import { Controller, Get, HttpCode } from '@nestjs/common';
import { MOMENTS, OPTIONS, RESULT, LANDING, ANSWER_PARAM } from './waihai.content';
import type { LandingContent } from './waihai.content';
import type { ChoiceOption, Moment, ResultViewPayload } from '../card-data/card-data.types';

export interface WaihaiLandingResponse {
  success: boolean;
  data?: {
    moments: Moment[];
    options: ChoiceOption[];
    result: ResultViewPayload;
    landing: LandingContent;
    answerParam: string;
  };
  message?: string;
}

/** 兴趣卡落地页内容：8 个时刻、结果文案、三条线索。 */
@Controller('api')
export class WaihaiController {
  @Get('waihai/landing')
  @HttpCode(200)
  getLanding(): WaihaiLandingResponse {
    return {
      success: true,
      data: { moments: MOMENTS, options: OPTIONS, result: RESULT, landing: LANDING, answerParam: ANSWER_PARAM },
    };
  }
}
