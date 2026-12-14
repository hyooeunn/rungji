import { Inject, Injectable } from '@nestjs/common';
import type { Reflection, UpsertReflectionInput } from '@rungji/shared';
import { and, eq } from 'drizzle-orm';
import { DB, type Db } from '../db/db.module.js';
import { reflections } from '../db/schema.js';
import { PhotosService } from '../photos/photos.service.js';

@Injectable()
export class ReflectionsService {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly photos: PhotosService,
  ) {}

  async get(userId: string, date: string): Promise<Reflection> {
    const [[row], dayPhotos] = await Promise.all([
      this.db
        .select()
        .from(reflections)
        .where(and(eq(reflections.userId, userId), eq(reflections.date, date))),
      this.photos.listByDate(userId, date),
    ]);
    return {
      date,
      good: row?.good ?? '',
      regret: row?.regret ?? '',
      tomorrow: row?.tomorrow ?? '',
      mood: row?.mood ?? null,
      photos: dayPhotos,
    };
  }

  async upsert(userId: string, date: string, input: UpsertReflectionInput): Promise<Reflection> {
    const values = { good: input.good, regret: input.regret, tomorrow: input.tomorrow, mood: input.mood ?? null };
    await this.db
      .insert(reflections)
      .values({ userId, date, ...values })
      .onConflictDoUpdate({ target: [reflections.userId, reflections.date], set: values });
    return this.get(userId, date);
  }
}
