'use client';

import type {
  Category,
  DayStats,
  HeatmapDay,
  RangeSummary,
  Reflection,
  StudySession,
  Task,
} from '@rungji/shared';
import { toDateKey } from '@rungji/shared';
import { useEffect, useState } from 'react';
import useSWR from 'swr';
import { fetcher } from './api';

export const keys = {
  categories: '/categories',
  tasks: (from: string, to = from) => `/tasks?from=${from}&to=${to}`,
  active: '/sessions/active',
  sessions: (date: string) => `/sessions?date=${date}`,
  stats: (date: string) => `/sessions/stats?date=${date}`,
  heatmap: (from: string, to: string) => `/sessions/heatmap?from=${from}&to=${to}`,
  summary: (from: string, to: string) => `/sessions/summary?from=${from}&to=${to}`,
  reflection: (date: string) => `/reflections/${date}`,
  aiStatus: '/ai/status',
};

export const useCategories = () => useSWR<Category[]>(keys.categories, fetcher);
export const useTasks = (from: string, to = from) => useSWR<Task[]>(keys.tasks(from, to), fetcher);
export const useActiveSession = () =>
  useSWR<{ session: StudySession | null }>(keys.active, fetcher, { refreshInterval: 60_000 });
export const useDaySessions = (date: string, live = false) =>
  useSWR<StudySession[]>(keys.sessions(date), fetcher, { refreshInterval: live ? 60_000 : 0 });
export const useDayStats = (date: string, live = false) =>
  useSWR<DayStats>(keys.stats(date), fetcher, { refreshInterval: live ? 60_000 : 0 });
export const useHeatmap = (from: string, to: string) => useSWR<HeatmapDay[]>(keys.heatmap(from, to), fetcher);
export const useSummary = (from: string, to: string) =>
  useSWR<RangeSummary>(keys.summary(from, to), fetcher);
export const useReflection = (date: string) => useSWR<Reflection>(keys.reflection(date), fetcher);
export const useAiStatus = () => useSWR<{ enabled: boolean }>(keys.aiStatus, fetcher);

/** intervalMs마다 다시 그려지는 현재 시각 */
export function useNow(intervalMs = 1000): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

/** KST 기준 오늘 날짜. 자정이 지나면 바뀐다. */
export function useToday(): string {
  return toDateKey(useNow(30_000));
}

/** 경로가 prefix로 시작하는 SWR 캐시를 모두 다시 불러온다 */
export { useSWRConfig } from 'swr';
export function refreshMatcher(...prefixes: string[]) {
  return (key: unknown) => typeof key === 'string' && prefixes.some((p) => key.startsWith(p));
}
