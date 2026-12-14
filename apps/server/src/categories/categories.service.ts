import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { Category, CreateCategoryInput, UpdateCategoryInput } from '@rungji/shared';
import { and, asc, eq } from 'drizzle-orm';
import { DB, type Db } from '../db/db.module.js';
import { categories } from '../db/schema.js';

type Row = typeof categories.$inferSelect;

export function toCategory(r: Row): Category {
  return {
    id: r.id,
    name: r.name,
    color: r.color as Category['color'],
    parentId: r.parentId,
    weeklyGoalMinutes: r.weeklyGoalMinutes,
  };
}

@Injectable()
export class CategoriesService {
  constructor(@Inject(DB) private readonly db: Db) {}

  async list(userId: string): Promise<Category[]> {
    const rows = await this.db
      .select()
      .from(categories)
      .where(eq(categories.userId, userId))
      .orderBy(asc(categories.sortOrder), asc(categories.createdAt));
    return rows.map(toCategory);
  }

  async create(userId: string, input: CreateCategoryInput): Promise<Category> {
    if (input.parentId) await this.get(userId, input.parentId);
    const [row] = await this.db
      .insert(categories)
      .values({
        userId,
        name: input.name,
        color: input.color,
        parentId: input.parentId ?? null,
        weeklyGoalMinutes: input.weeklyGoalMinutes ?? null,
      })
      .returning();
    return toCategory(row!);
  }

  async update(userId: string, id: string, input: UpdateCategoryInput): Promise<Category> {
    await this.get(userId, id);
    const [row] = await this.db
      .update(categories)
      .set({
        ...(input.name !== undefined && { name: input.name }),
        ...(input.color !== undefined && { color: input.color }),
        ...(input.parentId !== undefined && { parentId: input.parentId }),
        ...(input.weeklyGoalMinutes !== undefined && { weeklyGoalMinutes: input.weeklyGoalMinutes }),
      })
      .where(and(eq(categories.id, id), eq(categories.userId, userId)))
      .returning();
    return toCategory(row!);
  }

  async remove(userId: string, id: string): Promise<void> {
    await this.get(userId, id);
    await this.db.delete(categories).where(and(eq(categories.id, id), eq(categories.userId, userId)));
  }

  async get(userId: string, id: string): Promise<Row> {
    const [row] = await this.db
      .select()
      .from(categories)
      .where(and(eq(categories.id, id), eq(categories.userId, userId)));
    if (!row) throw new NotFoundException('카테고리를 찾을 수 없어요');
    return row;
  }
}
