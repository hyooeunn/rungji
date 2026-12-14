import { Body, Controller, Get, Param, Put } from '@nestjs/common';
import { upsertReflectionSchema, type UpsertReflectionInput } from '@rungji/shared';
import { parseDateParam } from '../common/date-query.js';
import { UserId } from '../common/user.js';
import { ZodPipe } from '../common/zod.pipe.js';
import { ReflectionsService } from './reflections.service.js';

@Controller('reflections')
export class ReflectionsController {
  constructor(private readonly reflections: ReflectionsService) {}

  /** 쓴 적 없는 날도 빈 회고와 그날 인증 사진을 돌려준다 */
  @Get(':date')
  get(@UserId() userId: string, @Param('date') date: string) {
    return this.reflections.get(userId, parseDateParam(date));
  }

  @Put(':date')
  upsert(
    @UserId() userId: string,
    @Param('date') date: string,
    @Body(new ZodPipe(upsertReflectionSchema)) body: UpsertReflectionInput,
  ) {
    return this.reflections.upsert(userId, parseDateParam(date), body);
  }
}
