'use client';

import { addDays, startOfWeek, type Task } from '@rungji/shared';
import Link from 'next/link';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { PlanSheet, type SheetRow } from '@/components/PlanSheet';
import { api } from '@/lib/api';
import { shortDate } from '@/lib/date';
import { refreshMatcher, useCategories, useSWRConfig, useTasks, useToday } from '@/lib/hooks';
import { newKey, resolveCategoryId, taskToRow } from '@/lib/plan';
import styles from './page.module.css';

const IMMEDIATE: (keyof SheetRow)[] = ['date', 'startTime', 'estimatedMinutes', 'priority'];

export default function PlanPage() {
  const today = useToday();
  const [weekStart, setWeekStart] = useState(() => startOfWeek(today));
  const weekEnd = addDays(weekStart, 6);
  const { data: tasks, mutate: reloadTasks } = useTasks(weekStart, weekEnd);
  const { data: categories } = useCategories();
  const { mutate } = useSWRConfig();
  const [rows, setRows] = useState<SheetRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(0);
  /** 저장 시점에 최신 행을 읽기 위한 참조 */
  const rowsRef = useRef(rows);
  useLayoutEffect(() => {
    rowsRef.current = rows;
  }, [rows]);
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  /** 고쳤지만 아직 서버에 저장하지 않은 행 */
  const dirty = useRef(new Set<string>());
  /** 저장 요청이 진행 중인 새 행 — 같은 행을 두 번 만들지 않도록 */
  const creating = useRef(new Set<string>());

  // 서버 데이터가 바뀌면 시트를 다시 맞춘다. 고치는 중인 행과 아직 저장 안 한 새 행은 남겨 둔다.
  useEffect(() => {
    if (!tasks) return;
    setRows((prev) => {
      const local = new Map(prev.map((r) => [r.key, r]));
      return [
        ...tasks.map((t) => (dirty.current.has(t.id) && local.get(t.id)) || taskToRow(t, categories)),
        ...prev.filter((r) => r.key.startsWith('row-')),
      ];
    });
  }, [tasks, categories]);

  const commit = async (key: string) => {
    const row = rowsRef.current.find((r) => r.key === key);
    if (!row) return;
    const isNew = key.startsWith('row-');
    if (isNew && creating.current.has(key)) return;
    const original = tasks?.find((t) => t.id === key);
    if (isNew && !row.title.trim()) return;
    if (!isNew && original && sameAs(row, original, categories)) {
      dirty.current.delete(key);
      return;
    }

    dirty.current.delete(key);
    if (isNew) creating.current.add(key);
    setSaving((n) => n + 1);
    setError(null);
    try {
      const categoryId = await resolveCategoryId(row.category, categories);
      const body = {
        title: row.title.trim() || original?.title,
        categoryId,
        date: row.date,
        startTime: row.startTime,
        estimatedMinutes: row.estimatedMinutes,
        priority: row.priority,
      };
      if (isNew) {
        await api<Task>('/tasks', { method: 'POST', json: body });
        setRows((rs) => rs.filter((r) => r.key !== key));
      } else {
        await api<Task>(`/tasks/${key}`, { method: 'PATCH', json: body });
      }
      await Promise.all([reloadTasks(), mutate(refreshMatcher('/categories'))]);
    } catch (e) {
      dirty.current.add(key);
      setError((e as Error).message);
    } finally {
      creating.current.delete(key);
      setSaving((n) => n - 1);
    }
  };

  const onChange = (key: string, patch: Partial<SheetRow>) => {
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));
    dirty.current.add(key);
    // 새 행은 할 일 제목을 쓰고 행을 벗어날 때 한 번에 만든다
    if (!key.startsWith('row-') && Object.keys(patch).some((k) => IMMEDIATE.includes(k as keyof SheetRow))) {
      clearTimeout(timers.current.get(key));
      timers.current.set(key, setTimeout(() => void commit(key), 400));
    }
  };

  const remove = async (key: string) => {
    setRows((rs) => rs.filter((r) => r.key !== key));
    if (key.startsWith('row-')) return;
    try {
      await api(`/tasks/${key}`, { method: 'DELETE' });
      await reloadTasks();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const toggleDone = async (key: string) => {
    const row = rows.find((r) => r.key === key);
    if (!row || key.startsWith('row-')) return;
    try {
      await api(`/tasks/${key}`, { method: 'PATCH', json: { status: row.status === 'done' ? 'todo' : 'done' } });
      await reloadTasks();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const addRow = () =>
    setRows((rs) => [
      ...rs,
      {
        key: newKey(),
        date: rs.at(-1)?.date ?? (today >= weekStart && today <= weekEnd ? today : weekStart),
        startTime: null,
        category: rs.at(-1)?.category ?? '',
        title: '',
        estimatedMinutes: 60,
        priority: 'medium',
        status: 'todo',
        actualMinutes: 0,
      },
    ]);

  const planned = rows.reduce((s, r) => s + r.estimatedMinutes, 0);
  const actual = rows.reduce((s, r) => s + (r.actualMinutes ?? 0), 0);
  const done = rows.filter((r) => r.status === 'done').length;

  return (
    <div className={styles.page}>
      <header className={styles.head}>
        <div>
          <h1 className={styles.title}>계획 시트</h1>
          <p className="panel-sub">셀을 눌러 바로 고치면 캘린더에도 그대로 반영돼요. 새 과목 이름을 쓰면 과목이 새로 생겨요.</p>
        </div>
        <div className={styles.weekNav}>
          <button type="button" className="btn btn-sm" onClick={() => setWeekStart(addDays(weekStart, -7))}>
            지난주
          </button>
          <span className="num">
            {shortDate(weekStart)} ~ {shortDate(weekEnd)}
          </span>
          <button type="button" className="btn btn-sm" onClick={() => setWeekStart(addDays(weekStart, 7))}>
            다음 주
          </button>
          {weekStart !== startOfWeek(today) && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setWeekStart(startOfWeek(today))}>
              이번 주
            </button>
          )}
        </div>
      </header>

      <dl className={styles.stats}>
        <div>
          <dt>할 일</dt>
          <dd className="num">
            {done}
            <small>/{rows.length} 완료</small>
          </dd>
        </div>
        <div>
          <dt>계획한 시간</dt>
          <dd className="num">{Math.round(planned / 6) / 10}시간</dd>
        </div>
        <div>
          <dt>실제 공부</dt>
          <dd className="num">{Math.round(actual / 6) / 10}시간</dd>
        </div>
        <div>
          <dt>계획 대비</dt>
          <dd className="num">{planned ? Math.round((actual / planned) * 100) : 0}%</dd>
        </div>
        <p className={styles.saving} aria-live="polite">
          {saving > 0 ? '저장 중…' : ''}
        </p>
      </dl>

      {tasks && rows.length === 0 ? (
        <div className={styles.empty}>
          <p>이 주에는 계획이 없어요.</p>
          <p>
            <Link href="/consult" className={styles.link}>
              누룽지와 상담해서 계획 만들기
            </Link>{' '}
            또는 아래 행 추가로 직접 적어도 돼요.
          </p>
        </div>
      ) : (
        <PlanSheet
          rows={rows}
          categories={categories}
          showStatus
          onChange={onChange}
          onRemove={remove}
          onToggleDone={toggleDone}
          // 칸의 마지막 값이 상태에 반영된 다음에 저장
          onRowBlur={(key) => setTimeout(() => void commit(key), 0)}
        />
      )}
      <div className={styles.foot}>
        <button type="button" className="btn btn-sm" onClick={addRow}>
          행 추가
        </button>
        {error && <p className="error-text">{error}</p>}
      </div>
    </div>
  );
}

function sameAs(row: SheetRow, t: Task, categories: Parameters<typeof taskToRow>[1]) {
  const r = taskToRow(t, categories);
  return (
    r.title === row.title.trim() &&
    r.category === row.category.trim() &&
    r.date === row.date &&
    r.startTime === row.startTime &&
    r.estimatedMinutes === row.estimatedMinutes &&
    r.priority === row.priority
  );
}
