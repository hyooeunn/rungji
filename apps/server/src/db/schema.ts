import { createId } from './id.js';
import {
  type AnyPgColumn,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

const id = () =>
  text('id')
    .primaryKey()
    .$defaultFn(() => createId());
const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow();

export const users = pgTable('users', {
  id: id(),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  createdAt: createdAt(),
});

/** 과목 > 단원 2단계 카테고리 */
export const categories = pgTable(
  'categories',
  {
    id: id(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    color: text('color').notNull().default('caramel'),
    parentId: text('parent_id').references((): AnyPgColumn => categories.id, { onDelete: 'set null' }),
    weeklyGoalMinutes: integer('weekly_goal_minutes'),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: createdAt(),
  },
  (t) => [index('categories_user_idx').on(t.userId)],
);

/** 계획 시트의 한 행이자 캘린더의 한 블록 */
export const tasks = pgTable(
  'tasks',
  {
    id: id(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    categoryId: text('category_id').references(() => categories.id, { onDelete: 'set null' }),
    title: text('title').notNull(),
    /** KST 기준 YYYY-MM-DD */
    date: text('date').notNull(),
    /** HH:mm, 시간을 정하지 않은 할 일은 null */
    startTime: text('start_time'),
    estimatedMinutes: integer('estimated_minutes').notNull().default(60),
    priority: text('priority').notNull().default('medium'),
    status: text('status').notNull().default('todo'),
    note: text('note'),
    createdAt: createdAt(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [index('tasks_user_date_idx').on(t.userId, t.date)],
);

/** 공부 타이머 기록. endedAt이 null이면 측정 중 */
export const studySessions = pgTable(
  'study_sessions',
  {
    id: id(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    categoryId: text('category_id').references(() => categories.id, { onDelete: 'set null' }),
    taskId: text('task_id').references(() => tasks.id, { onDelete: 'set null' }),
    startedAt: timestamp('started_at', { withTimezone: true }).notNull(),
    endedAt: timestamp('ended_at', { withTimezone: true }),
  },
  (t) => [index('sessions_user_started_idx').on(t.userId, t.startedAt)],
);

export const reflections = pgTable(
  'reflections',
  {
    id: id(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    date: text('date').notNull(),
    good: text('good').notNull().default(''),
    regret: text('regret').notNull().default(''),
    tomorrow: text('tomorrow').notNull().default(''),
    mood: integer('mood'),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [uniqueIndex('reflections_user_date_uq').on(t.userId, t.date)],
);

/** 인증 사진 */
export const photos = pgTable(
  'photos',
  {
    id: id(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    date: text('date').notNull(),
    /** 업로드 폴더 기준 파일 이름 */
    path: text('path').notNull(),
    taskId: text('task_id').references(() => tasks.id, { onDelete: 'set null' }),
    sessionId: text('session_id').references(() => studySessions.id, { onDelete: 'set null' }),
    createdAt: createdAt(),
  },
  (t) => [index('photos_user_date_idx').on(t.userId, t.date)],
);
