import { BadRequestException, Body, Controller, Delete, Get, HttpCode, Param, Post, Query } from '@nestjs/common';
import { addDays, startSessionSchema, type StartSessionInput } from '@rungji/shared';
import { parseDateParam } from '../common/date-query.js';
import { UserId } from '../common/user.js';
import { ZodPipe } from '../common/zod.pipe.js';
import { SessionsService } from './sessions.service.js';

@Controller('sessions')
export class SessionsController {
  constructor(private readonly sessions: SessionsService) {}

  /** 측정 중인 기록 (없으면 null) */
  @Get('active')
  async active(@UserId() userId: string) {
    return { session: await this.sessions.active(userId) };
  }

  @Post('start')
  start(@UserId() userId: string, @Body(new ZodPipe(startSessionSchema)) body: StartSessionInput) {
    return this.sessions.start(userId, body);
  }

  @Post('stop')
  stop(@UserId() userId: string) {
    return this.sessions.stop(userId);
  }

  @Get()
  list(@UserId() userId: string, @Query('date') date: string) {
    return this.sessions.listByDate(userId, parseDateParam(date));
  }

  @Get('stats')
  stats(@UserId() userId: string, @Query('date') date: string) {
    return this.sessions.dayStats(userId, parseDateParam(date));
  }

  /** GET /sessions/summary?from=2026-12-14&to=2026-12-20 */
  @Get('summary')
  summary(@UserId() userId: string, @Query('from') from: string, @Query('to') to: string) {
    const f = parseDateParam(from, 'from');
    const t = parseDateParam(to, 'to');
    if (f > t || addDays(f, 366) < t) throw new BadRequestException('기간은 1년 이내로 지정해 주세요');
    return this.sessions.summary(userId, f, t);
  }

  /** GET /sessions/heatmap?from=2026-09-01&to=2026-12-14 (최대 1년) */
  @Get('heatmap')
  heatmap(@UserId() userId: string, @Query('from') from: string, @Query('to') to: string) {
    const f = parseDateParam(from, 'from');
    const t = parseDateParam(to, 'to');
    if (f > t || addDays(f, 366) < t) throw new BadRequestException('기간은 1년 이내로 지정해 주세요');
    return this.sessions.heatmap(userId, f, t);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@UserId() userId: string, @Param('id') id: string) {
    return this.sessions.remove(userId, id);
  }
}
