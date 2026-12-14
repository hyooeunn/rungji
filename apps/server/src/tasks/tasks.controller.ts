import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import {
  createTaskSchema,
  planDraftSchema,
  updateTaskSchema,
  type CreateTaskInput,
  type PlanDraft,
  type UpdateTaskInput,
} from '@rungji/shared';
import { parseDateParam } from '../common/date-query.js';
import { UserId } from '../common/user.js';
import { ZodPipe } from '../common/zod.pipe.js';
import { TasksService } from './tasks.service.js';

@Controller('tasks')
export class TasksController {
  constructor(private readonly tasks: TasksService) {}

  /** GET /tasks?from=2026-12-14&to=2026-12-20 */
  @Get()
  list(@UserId() userId: string, @Query('from') from: string, @Query('to') to?: string) {
    const f = parseDateParam(from, 'from');
    return this.tasks.list(userId, f, to ? parseDateParam(to, 'to') : f);
  }

  @Post()
  create(@UserId() userId: string, @Body(new ZodPipe(createTaskSchema)) body: CreateTaskInput) {
    return this.tasks.create(userId, body);
  }

  /** 계획 시트에서 확정한 초안을 캘린더에 반영 */
  @Post('apply-plan')
  applyPlan(@UserId() userId: string, @Body(new ZodPipe(planDraftSchema)) body: PlanDraft) {
    return this.tasks.applyPlan(userId, body);
  }

  @Patch(':id')
  update(
    @UserId() userId: string,
    @Param('id') id: string,
    @Body(new ZodPipe(updateTaskSchema)) body: UpdateTaskInput,
  ) {
    return this.tasks.update(userId, id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@UserId() userId: string, @Param('id') id: string) {
    return this.tasks.remove(userId, id);
  }
}
