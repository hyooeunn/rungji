import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import {
  addDays,
  startOfDateKey,
  toDateKey,
  UNCATEGORIZED,
  type DayStats,
  type HeatmapDay,
  type RangeSummary,
  type StartSessionInput,
  type StudySession,
} from '@rungji/shared';
import { and, asc, eq, gt, isNull, lt, or } from 'drizzle-orm';
import { CategoriesService } from '../categories/categories.service.js';
import { DB, type Db } from '../db/db.module.js';
import { studySessions } from '../db/schema.js';
import { TasksService } from '../tasks/tasks.service.js';

type Row = typeof studySessions.$inferSelect;

const CELL_MS = 10 * 60 * 1000;
const CELLS_PER_DAY = 144;
/** 끄는 걸 잊은 타이머가 하루를 통째로 채우지 않도록 한 번에 잴 수 있는 최대 시간 */
const MAX_SESSION_MS = 12 * 60 * 60 * 1000;

function toSession(r: Row, now = new Date()): StudySession {
  const end = r.endedAt ?? now;
  return {
    id: r.id,
    categoryId: r.categoryId,
    taskId: r.taskId,
    startedAt: r.startedAt.toISOString(),
    endedAt: r.endedAt?.toISOString() ?? null,
    seconds: Math.max(0, Math.floor((end.getTime() - r.startedAt.getTime()) / 1000)),
  };
}

@Injectable()
export class SessionsService {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly categoriesService: CategoriesService,
    private readonly tasksService: TasksService,
  ) {}

  async active(userId: string): Promise<StudySession | null> {
    const row = await this.activeRow(userId);
    return row ? toSession(row) : null;
  }

  /** 측정을 시작한다. 이미 측정 중인 기록이 있으면 먼저 멈춘다. */
  async start(userId: string, input: StartSessionInput): Promise<StudySession> {
    let categoryId = input.categoryId ?? null;
    if (input.taskId) {
      const task = await this.tasksService.get(userId, input.taskId);
      categoryId ??= task.categoryId;
    }
    if (categoryId) await this.categoriesService.get(userId, categoryId);

    return this.db.transaction(async (tx) => {
      const now = new Date();
      await tx
        .update(studySessions)
        .set({ endedAt: now })
        .where(and(eq(studySessions.userId, userId), isNull(studySessions.endedAt)));
      const [row] = await tx
        .insert(studySessions)
        .values({ userId, categoryId, taskId: input.taskId ?? null, startedAt: now })
        .returning();
      return toSession(row!, now);
    });
  }

  async stop(userId: string): Promise<StudySession> {
    const row = await this.activeRow(userId);
    if (!row) throw new BadRequestException('측정 중인 타이머가 없어요');
    const now = new Date();
    const endedAt = new Date(Math.min(now.getTime(), row.startedAt.getTime() + MAX_SESSION_MS));
    const [updated] = await this.db
      .update(studySessions)
      .set({ endedAt })
      .where(eq(studySessions.id, row.id))
      .returning();
    return toSession(updated!);
  }

  async remove(userId: string, id: string): Promise<void> {
    const deleted = await this.db
      .delete(studySessions)
      .where(and(eq(studySessions.id, id), eq(studySessions.userId, userId)))
      .returning({ id: studySessions.id });
    if (!deleted.length) throw new NotFoundException('기록을 찾을 수 없어요');
  }

  /** 날짜(KST)와 겹치는 기록 */
  async listByDate(userId: string, date: string): Promise<StudySession[]> {
    const rows = await this.overlapping(userId, startOfDateKey(date), startOfDateKey(addDays(date, 1)));
    const now = new Date();
    return rows.map((r) => toSession(r, now));
  }

  /** 하루 통계: 총 시간, 카테고리별 시간, 10분 단위 144칸 */
  async dayStats(userId: string, date: string): Promise<DayStats> {
    const dayStart = startOfDateKey(date).getTime();
    const dayEnd = dayStart + CELLS_PER_DAY * CELL_MS;
    const rows = await this.overlapping(userId, new Date(dayStart), new Date(dayEnd));
    const now = Date.now();

    const byCategory = new Map<string | null, number>();
    // 칸마다 카테고리별로 겹친 밀리초
    const cellShares: Map<string, number>[] = Array.from({ length: CELLS_PER_DAY }, () => new Map());

    for (const r of rows) {
      const s = Math.max(r.startedAt.getTime(), dayStart);
      const e = Math.min(r.endedAt?.getTime() ?? now, dayEnd);
      if (e <= s) continue;
      byCategory.set(r.categoryId, (byCategory.get(r.categoryId) ?? 0) + (e - s));

      const key = r.categoryId ?? UNCATEGORIZED;
      for (let i = Math.floor((s - dayStart) / CELL_MS); i < CELLS_PER_DAY; i++) {
        const cs = dayStart + i * CELL_MS;
        const ce = cs + CELL_MS;
        if (cs >= e) break;
        const overlap = Math.min(ce, e) - Math.max(cs, s);
        if (overlap > 0) cellShares[i]!.set(key, (cellShares[i]!.get(key) ?? 0) + overlap);
      }
    }

    // 칸의 절반(5분) 이상 공부한 칸만 채운다
    const cells = cellShares.map((shares) => {
      let best: string | null = null;
      let bestMs = 0;
      let total = 0;
      for (const [k, ms] of shares) {
        total += ms;
        if (ms > bestMs) [best, bestMs] = [k, ms];
      }
      return total >= CELL_MS / 2 ? best : null;
    });

    const totalMs = [...byCategory.values()].reduce((a, b) => a + b, 0);
    return {
      date,
      totalSeconds: Math.floor(totalMs / 1000),
      byCategory: [...byCategory.entries()]
        .map(([categoryId, ms]) => ({ categoryId, seconds: Math.floor(ms / 1000) }))
        .sort((a, b) => b.seconds - a.seconds),
      cells,
    };
  }

  /** from~to(포함) 동안 과목별로 공부한 시간 — 주간 목표 확인용 */
  async summary(userId: string, from: string, to: string): Promise<RangeSummary> {
    const start = startOfDateKey(from).getTime();
    const end = startOfDateKey(addDays(to, 1)).getTime();
    const rows = await this.overlapping(userId, new Date(start), new Date(end));
    const now = Date.now();
    const byCategory = new Map<string | null, number>();
    for (const r of rows) {
      const ms = Math.min(r.endedAt?.getTime() ?? now, end) - Math.max(r.startedAt.getTime(), start);
      if (ms > 0) byCategory.set(r.categoryId, (byCategory.get(r.categoryId) ?? 0) + ms);
    }
    const list = [...byCategory.entries()]
      .map(([categoryId, ms]) => ({ categoryId, seconds: Math.floor(ms / 1000) }))
      .sort((a, b) => b.seconds - a.seconds);
    return { from, to, totalSeconds: list.reduce((a, b) => a + b.seconds, 0), byCategory: list };
  }

  /** from~to(포함) 날짜별 공부 시간 — 잔디(발자국) 지도용 */
  async heatmap(userId: string, from: string, to: string): Promise<HeatmapDay[]> {
    const start = startOfDateKey(from);
    const end = startOfDateKey(addDays(to, 1));
    const rows = await this.overlapping(userId, start, end);
    const now = Date.now();
    const byDate = new Map<string, number>();

    for (const r of rows) {
      let s = Math.max(r.startedAt.getTime(), start.getTime());
      const e = Math.min(r.endedAt?.getTime() ?? now, end.getTime());
      // 자정을 넘긴 기록은 날짜별로 나눠 더한다
      while (s < e) {
        const key = toDateKey(new Date(s));
        const nextMidnight = startOfDateKey(addDays(key, 1)).getTime();
        const segEnd = Math.min(e, nextMidnight);
        byDate.set(key, (byDate.get(key) ?? 0) + (segEnd - s));
        s = segEnd;
      }
    }

    const days: HeatmapDay[] = [];
    for (let d = from; d <= to; d = addDays(d, 1)) {
      days.push({ date: d, seconds: Math.floor((byDate.get(d) ?? 0) / 1000) });
    }
    return days;
  }

  private async activeRow(userId: string): Promise<Row | undefined> {
    const [row] = await this.db
      .select()
      .from(studySessions)
      .where(and(eq(studySessions.userId, userId), isNull(studySessions.endedAt)))
      .limit(1);
    return row;
  }

  private overlapping(userId: string, from: Date, to: Date) {
    return this.db
      .select()
      .from(studySessions)
      .where(
        and(
          eq(studySessions.userId, userId),
          lt(studySessions.startedAt, to),
          or(isNull(studySessions.endedAt), gt(studySessions.endedAt, from)),
        ),
      )
      .orderBy(asc(studySessions.startedAt));
  }
}
