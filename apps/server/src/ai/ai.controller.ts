import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import {
  consultRequestSchema,
  planRequestSchema,
  type ConsultReply,
  type ConsultRequest,
  type PlanRequest,
} from '@rungji/shared';
import { parseDateParam } from '../common/date-query.js';
import { UserId } from '../common/user.js';
import { ZodPipe } from '../common/zod.pipe.js';
import { AiService } from './ai.service.js';

@Controller('ai')
export class AiController {
  constructor(private readonly ai: AiService) {}

  /** 화면에서 AI 기능을 켤지 정하는 용도 */
  @Get('status')
  status() {
    return { enabled: this.ai.enabled };
  }

  /** 일정 상담 — 대화 한 턴 */
  @Post('consult')
  async consult(
    @UserId() userId: string,
    @Body(new ZodPipe(consultRequestSchema)) body: ConsultRequest,
  ): Promise<ConsultReply> {
    return { message: await this.ai.consult(userId, body.messages) };
  }

  /** 상담 내용으로 계획 초안 만들기 (저장은 /tasks/apply-plan) */
  @Post('plan')
  plan(@UserId() userId: string, @Body(new ZodPipe(planRequestSchema)) body: PlanRequest) {
    return this.ai.plan(userId, body);
  }

  @Post('reflection-draft')
  reflectionDraft(@UserId() userId: string, @Query('date') date: string) {
    return this.ai.reflectionDraft(userId, parseDateParam(date));
  }
}
