import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { Photo } from '@rungji/shared';
import { and, asc, eq } from 'drizzle-orm';
import { unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { DB, type Db } from '../db/db.module.js';
import { photos, studySessions } from '../db/schema.js';
import { TasksService } from '../tasks/tasks.service.js';
import { UPLOAD_DIR } from './upload-dir.js';

type Row = typeof photos.$inferSelect;

export function toPhoto(r: Row): Photo {
  return {
    id: r.id,
    url: `/uploads/${r.path}`,
    date: r.date,
    taskId: r.taskId,
    sessionId: r.sessionId,
    createdAt: r.createdAt.toISOString(),
  };
}

@Injectable()
export class PhotosService {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly tasks: TasksService,
  ) {}

  async listByDate(userId: string, date: string): Promise<Photo[]> {
    const rows = await this.db
      .select()
      .from(photos)
      .where(and(eq(photos.userId, userId), eq(photos.date, date)))
      .orderBy(asc(photos.createdAt));
    return rows.map(toPhoto);
  }

  async create(
    userId: string,
    input: { date: string; fileName: string; taskId?: string | null; sessionId?: string | null },
  ): Promise<Photo> {
    if (input.taskId) await this.tasks.get(userId, input.taskId);
    if (input.sessionId) {
      const [s] = await this.db
        .select({ id: studySessions.id })
        .from(studySessions)
        .where(and(eq(studySessions.id, input.sessionId), eq(studySessions.userId, userId)));
      if (!s) throw new NotFoundException('타이머 기록을 찾을 수 없어요');
    }
    const [row] = await this.db
      .insert(photos)
      .values({
        userId,
        date: input.date,
        path: input.fileName,
        taskId: input.taskId ?? null,
        sessionId: input.sessionId ?? null,
      })
      .returning();
    return toPhoto(row!);
  }

  async remove(userId: string, id: string): Promise<void> {
    const [row] = await this.db
      .delete(photos)
      .where(and(eq(photos.id, id), eq(photos.userId, userId)))
      .returning();
    if (!row) throw new NotFoundException('사진을 찾을 수 없어요');
    await unlink(join(UPLOAD_DIR, row.path)).catch(() => undefined);
  }
}
