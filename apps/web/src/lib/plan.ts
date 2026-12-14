import type { Category, PlanDraft, Task } from '@rungji/shared';
import { api } from './api';
import type { SheetRow } from '@/components/PlanSheet';

let seq = 0;
export const newKey = () => `row-${Date.now().toString(36)}-${seq++}`;

export function draftToRows(draft: PlanDraft): SheetRow[] {
  return draft.items.map((i) => ({
    key: newKey(),
    date: i.date,
    startTime: i.startTime,
    category: i.categoryName,
    title: i.title,
    estimatedMinutes: i.estimatedMinutes,
    priority: i.priority,
  }));
}

export function rowsToDraft(rows: SheetRow[], base: PlanDraft | null): PlanDraft {
  const items = rows
    .filter((r) => r.title.trim())
    .map((r) => ({
      categoryName: r.category.trim(),
      title: r.title.trim(),
      date: r.date,
      startTime: r.startTime,
      estimatedMinutes: Math.min(720, Math.max(5, r.estimatedMinutes)),
      priority: r.priority,
    }));
  const names = [...new Set(items.map((i) => i.categoryName).filter(Boolean))];
  const known = new Map((base?.categories ?? []).map((c) => [c.name, c.color]));
  return {
    summary: base?.summary ?? '',
    categories: names.map((name) => ({ name, color: known.get(name) ?? 'caramel' })),
    items,
  };
}

export function taskToRow(t: Task, categories: Category[] | undefined): SheetRow {
  return {
    key: t.id,
    date: t.date,
    startTime: t.startTime,
    category: categories?.find((c) => c.id === t.categoryId)?.name ?? '',
    title: t.title,
    estimatedMinutes: t.estimatedMinutes,
    priority: t.priority,
    status: t.status,
    actualMinutes: t.actualMinutes,
  };
}

/** 과목 이름 → id. 없는 이름이면 과목을 새로 만든다. */
export async function resolveCategoryId(name: string, categories: Category[] | undefined): Promise<string | null> {
  const n = name.trim();
  if (!n) return null;
  const found = categories?.find((c) => c.name === n);
  if (found) return found.id;
  const created = await api<Category>('/categories', { method: 'POST', json: { name: n } });
  return created.id;
}
