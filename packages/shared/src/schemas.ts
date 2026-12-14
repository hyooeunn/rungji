import { z } from 'zod';

/** YYYY-MM-DD */
export const dateString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, '날짜는 YYYY-MM-DD 형식이어야 해요');
/** HH:mm (24시간) */
export const timeString = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, '시간은 HH:mm 형식이어야 해요');

export const priority = z.enum(['high', 'medium', 'low']);
export type Priority = z.infer<typeof priority>;

export const taskStatus = z.enum(['todo', 'done', 'skipped']);
export type TaskStatus = z.infer<typeof taskStatus>;

// ── 카테고리 ─────────────────────────────────────────────
export const categoryColors = ['caramel', 'mugwort', 'sky', 'redbean', 'butter', 'plum', 'stone'] as const;
export const categoryColor = z.enum(categoryColors);
export type CategoryColor = z.infer<typeof categoryColor>;

export const createCategorySchema = z.object({
  name: z.string().trim().min(1).max(30),
  color: categoryColor.default('caramel'),
  parentId: z.string().nullish(),
  weeklyGoalMinutes: z.number().int().min(0).max(10080).nullish(),
});
export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export const updateCategorySchema = createCategorySchema.partial();
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;

export interface Category {
  id: string;
  name: string;
  color: CategoryColor;
  parentId: string | null;
  weeklyGoalMinutes: number | null;
}

// ── 할 일 (계획 시트의 한 행 = 캘린더의 한 블록) ─────────────
export const createTaskSchema = z.object({
  title: z.string().trim().min(1).max(120),
  categoryId: z.string().nullish(),
  date: dateString,
  startTime: timeString.nullish(),
  estimatedMinutes: z.number().int().min(5).max(720).default(60),
  priority: priority.default('medium'),
  note: z.string().max(500).nullish(),
});
export type CreateTaskInput = z.infer<typeof createTaskSchema>;

export const updateTaskSchema = createTaskSchema.partial().extend({
  status: taskStatus.optional(),
});
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;

export const bulkCreateTasksSchema = z.object({
  tasks: z.array(createTaskSchema).min(1).max(300),
});
export type BulkCreateTasksInput = z.infer<typeof bulkCreateTasksSchema>;

export interface Task {
  id: string;
  title: string;
  categoryId: string | null;
  date: string;
  startTime: string | null;
  estimatedMinutes: number;
  priority: Priority;
  status: TaskStatus;
  note: string | null;
  /** 이 할 일에 연결된 타이머 기록의 합 (분) */
  actualMinutes: number;
}

// ── 공부 타이머 ───────────────────────────────────────────
export const startSessionSchema = z.object({
  categoryId: z.string().nullish(),
  taskId: z.string().nullish(),
});
export type StartSessionInput = z.infer<typeof startSessionSchema>;

export interface StudySession {
  id: string;
  categoryId: string | null;
  taskId: string | null;
  startedAt: string;
  endedAt: string | null;
  /** 종료된 기록이면 확정 시간, 진행 중이면 지금까지의 시간 (초) */
  seconds: number;
}

export interface DayStats {
  date: string;
  totalSeconds: number;
  byCategory: { categoryId: string | null; seconds: number }[];
  /**
   * 하루 144칸(10분 단위). 칸마다 가장 오래 공부한 카테고리 id.
   * 카테고리 없이 공부했으면 UNCATEGORIZED, 공부하지 않은 칸은 null.
   */
  cells: (string | null)[];
}

export interface RangeSummary {
  from: string;
  to: string;
  totalSeconds: number;
  byCategory: { categoryId: string | null; seconds: number }[];
}

export interface HeatmapDay {
  date: string;
  seconds: number;
}

// ── 회고 ─────────────────────────────────────────────────
export const upsertReflectionSchema = z.object({
  good: z.string().max(2000).default(''),
  regret: z.string().max(2000).default(''),
  tomorrow: z.string().max(2000).default(''),
  mood: z.number().int().min(1).max(5).nullish(),
});
export type UpsertReflectionInput = z.infer<typeof upsertReflectionSchema>;

export interface Reflection {
  date: string;
  good: string;
  regret: string;
  tomorrow: string;
  mood: number | null;
  photos: Photo[];
}

export interface Photo {
  id: string;
  url: string;
  date: string;
  taskId: string | null;
  sessionId: string | null;
  createdAt: string;
}

// ── AI 상담 ───────────────────────────────────────────────
export const chatMessageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().min(1).max(4000),
});
export type ChatMessage = z.infer<typeof chatMessageSchema>;

export const consultRequestSchema = z.object({
  messages: z.array(chatMessageSchema).min(1).max(60),
});
export type ConsultRequest = z.infer<typeof consultRequestSchema>;

/** AI가 상담 내용을 바탕으로 만드는 계획 초안. Grok structured output 스키마로도 쓰인다. */
export const planDraftSchema = z.object({
  summary: z.string().describe('계획 전체를 한두 문장으로 요약'),
  categories: z
    .array(z.object({ name: z.string(), color: categoryColor }))
    .describe('계획에 쓰이는 카테고리(과목) 목록'),
  items: z
    .array(
      z.object({
        categoryName: z.string().describe('categories 중 하나의 name'),
        title: z.string().describe('구체적인 할 일. 예: 수학 미적분 2단원 문제 30개'),
        date: dateString.describe('YYYY-MM-DD'),
        startTime: timeString.nullable().describe('HH:mm, 정하지 않았으면 null'),
        estimatedMinutes: z.number().int().describe('예상 소요 시간(분)'),
        priority,
      }),
    )
    .describe('날짜순으로 정렬된 할 일 목록'),
});
export type PlanDraft = z.infer<typeof planDraftSchema>;

export const planRequestSchema = consultRequestSchema.extend({
  startDate: dateString,
  days: z.number().int().min(1).max(31).default(7),
});
export type PlanRequest = z.infer<typeof planRequestSchema>;

export interface ConsultReply {
  message: ChatMessage;
}

export interface ReflectionDraft {
  good: string;
  regret: string;
  tomorrow: string;
}
