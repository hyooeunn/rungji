import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { CreateTaskInput, PlanDraft, Task, UpdateTaskInput } from '@rungji/shared';
import { and, asc, eq, gte, inArray, isNotNull, lte, sql } from 'drizzle-orm';
import { CategoriesService } from '../categories/categories.service.js';
import { DB, type Db } from '../db/db.module.js';
import { categories, studySessions, tasks } from '../db/schema.js';

type Row = typeof tasks.$inferSelect;

@Injectable()
export class TasksService {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly categoriesService: CategoriesService,
  ) {}

  async list(userId: string, from: string, to: string): Promise<Task[]> {
    const rows = await this.db
      .select()
      .from(tasks)
      .where(and(eq(tasks.userId, userId), gte(tasks.date, from), lte(tasks.date, to)))
      .orderBy(asc(tasks.date), sql`${tasks.startTime} asc nulls last`, asc(tasks.createdAt));
    return this.withActual(rows);
  }

  async create(userId: string, input: CreateTaskInput): Promise<Task> {
    if (input.categoryId) await this.categoriesService.get(userId, input.categoryId);
    const [row] = await this.db.insert(tasks).values(this.toValues(userId, input)).returning();
    return (await this.withActual([row!]))[0]!;
  }

  async update(userId: string, id: string, input: UpdateTaskInput): Promise<Task> {
    await this.get(userId, id);
    if (input.categoryId) await this.categoriesService.get(userId, input.categoryId);
    const patch: Partial<typeof tasks.$inferInsert> = {};
    if (input.title !== undefined) patch.title = input.title;
    if (input.categoryId !== undefined) patch.categoryId = input.categoryId;
    if (input.date !== undefined) patch.date = input.date;
    if (input.startTime !== undefined) patch.startTime = input.startTime;
    if (input.estimatedMinutes !== undefined) patch.estimatedMinutes = input.estimatedMinutes;
    if (input.priority !== undefined) patch.priority = input.priority;
    if (input.note !== undefined) patch.note = input.note;
    if (input.status !== undefined) patch.status = input.status;
    const [row] = await this.db
      .update(tasks)
      .set(patch)
      .where(and(eq(tasks.id, id), eq(tasks.userId, userId)))
      .returning();
    return (await this.withActual([row!]))[0]!;
  }

  async remove(userId: string, id: string): Promise<void> {
    await this.get(userId, id);
    await this.db.delete(tasks).where(and(eq(tasks.id, id), eq(tasks.userId, userId)));
  }

  /**
   * AI 계획 초안(시트에서 고친 것 포함)을 실제 할 일로 저장한다.
   * 이름이 같은 카테고리가 없으면 새로 만든다.
   */
  async applyPlan(userId: string, draft: PlanDraft): Promise<{ created: number }> {
    return this.db.transaction(async (tx) => {
      const existing = await tx.select().from(categories).where(eq(categories.userId, userId));
      const idByName = new Map(existing.map((c) => [c.name.trim(), c.id]));

      const colorByName = new Map(draft.categories.map((c) => [c.name.trim(), c.color]));
      const needed = [...new Set(draft.items.map((i) => i.categoryName.trim()))].filter(
        (n) => n && !idByName.has(n),
      );
      if (needed.length) {
        const created = await tx
          .insert(categories)
          .values(
            needed.map((name, i) => ({
              userId,
              name,
              color: colorByName.get(name) ?? 'caramel',
              sortOrder: existing.length + i,
            })),
          )
          .returning();
        for (const c of created) idByName.set(c.name, c.id);
      }

      if (!draft.items.length) return { created: 0 };
      await tx.insert(tasks).values(
        draft.items.map((item) => ({
          userId,
          title: item.title,
          categoryId: idByName.get(item.categoryName.trim()) ?? null,
          date: item.date,
          startTime: item.startTime,
          estimatedMinutes: Math.min(720, Math.max(5, item.estimatedMinutes)),
          priority: item.priority,
        })),
      );
      return { created: draft.items.length };
    });
  }

  async get(userId: string, id: string): Promise<Row> {
    const [row] = await this.db
      .select()
      .from(tasks)
      .where(and(eq(tasks.id, id), eq(tasks.userId, userId)));
    if (!row) throw new NotFoundException('할 일을 찾을 수 없어요');
    return row;
  }

  private toValues(userId: string, input: CreateTaskInput): typeof tasks.$inferInsert {
    return {
      userId,
      title: input.title,
      categoryId: input.categoryId ?? null,
      date: input.date,
      startTime: input.startTime ?? null,
      estimatedMinutes: input.estimatedMinutes,
      priority: input.priority,
      note: input.note ?? null,
    };
  }

  /** 할 일마다 연결된 타이머 기록 시간을 더해 붙인다 */
  private async withActual(rows: Row[]): Promise<Task[]> {
    const ids = rows.map((r) => r.id);
    const sums = ids.length
      ? await this.db
          .select({
            taskId: studySessions.taskId,
            seconds: sql<number>`coalesce(sum(extract(epoch from (coalesce(${studySessions.endedAt}, now()) - ${studySessions.startedAt}))), 0)::int`,
          })
          .from(studySessions)
          .where(and(isNotNull(studySessions.taskId), inArray(studySessions.taskId, ids)))
          .groupBy(studySessions.taskId)
      : [];
    const secondsById = new Map(sums.map((s) => [s.taskId, Number(s.seconds)]));
    return rows.map((r) => ({
      id: r.id,
      title: r.title,
      categoryId: r.categoryId,
      date: r.date,
      startTime: r.startTime,
      estimatedMinutes: r.estimatedMinutes,
      priority: r.priority as Task['priority'],
      status: r.status as Task['status'],
      note: r.note,
      actualMinutes: Math.round((secondsById.get(r.id) ?? 0) / 60),
    }));
  }
}
