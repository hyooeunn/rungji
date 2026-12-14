'use client';

import type { Category, Task } from '@rungji/shared';
import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { api } from '@/lib/api';
import { categoryLookup } from '@/lib/category';
import { refreshMatcher, useActiveSession, useSWRConfig } from '@/lib/hooks';
import styles from './TaskList.module.css';

export function TaskList({
  date,
  tasks,
  categories,
}: {
  date: string;
  tasks: Task[] | undefined;
  categories: Category[] | undefined;
}) {
  const { mutate } = useSWRConfig();
  const { data: active } = useActiveSession();
  const [error, setError] = useState<string | null>(null);
  const cats = categoryLookup(categories);
  const runningTaskId = active?.session?.taskId;

  const run = async (fn: () => Promise<unknown>) => {
    setError(null);
    try {
      await fn();
      await mutate(refreshMatcher('/tasks', '/sessions'));
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const toggle = (t: Task) =>
    run(() => api(`/tasks/${t.id}`, { method: 'PATCH', json: { status: t.status === 'done' ? 'todo' : 'done' } }));
  const startTimer = (t: Task) => run(() => api('/sessions/start', { method: 'POST', json: { taskId: t.id } }));
  const remove = (t: Task) => run(() => api(`/tasks/${t.id}`, { method: 'DELETE' }));

  const done = tasks?.filter((t) => t.status === 'done').length ?? 0;

  return (
    <section className="panel" aria-labelledby="tasks-title">
      <div className="panel-head">
        <h2 id="tasks-title" className="panel-title">
          오늘 할 일
        </h2>
        {!!tasks?.length && (
          <span className="panel-sub num">
            {done} / {tasks.length} 완료
          </span>
        )}
      </div>

      {tasks && tasks.length === 0 && (
        <div className={styles.empty}>
          <p>오늘 계획이 아직 없어요.</p>
          <p>
            <Link href="/consult" className={styles.link}>
              누룽지와 상담해서 계획 만들기
            </Link>{' '}
            또는 아래에 바로 적어 보세요.
          </p>
        </div>
      )}

      <ul className={styles.list}>
        {tasks?.map((t) => {
          const over = t.actualMinutes > t.estimatedMinutes;
          return (
            <li key={t.id} className={styles.row} data-done={t.status === 'done' ? '' : undefined}>
              <button
                type="button"
                className={styles.check}
                aria-pressed={t.status === 'done'}
                aria-label={t.status === 'done' ? `${t.title} 완료 취소` : `${t.title} 완료`}
                onClick={() => toggle(t)}
              >
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <path d="M3.5 8.5 6.5 11.5 12.5 4.5" />
                </svg>
              </button>
              <span className={`${styles.time} num`}>{t.startTime ?? '—'}</span>
              <span className="dot" style={{ background: cats.color(t.categoryId) }} title={cats.name(t.categoryId)} />
              <span className={styles.title}>{t.title}</span>
              <span className={`${styles.minutes} num`} data-over={over ? '' : undefined}>
                {t.actualMinutes > 0 && <>{t.actualMinutes} / </>}
                {t.estimatedMinutes}분
              </span>
              <span className={styles.actions}>
                {runningTaskId === t.id ? (
                  <span className={styles.running}>측정 중</span>
                ) : (
                  t.status !== 'done' && (
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => startTimer(t)}>
                      타이머
                    </button>
                  )
                )}
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => remove(t)}
                  aria-label={`${t.title} 삭제`}
                >
                  삭제
                </button>
              </span>
            </li>
          );
        })}
      </ul>

      <AddTask date={date} categories={categories} onAdded={() => mutate(refreshMatcher('/tasks'))} />
      {error && <p className="error-text">{error}</p>}
    </section>
  );
}

function AddTask({
  date,
  categories,
  onAdded,
}: {
  date: string;
  categories: Category[] | undefined;
  onAdded: () => void;
}) {
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [startTime, setStartTime] = useState('');
  const [minutes, setMinutes] = useState(60);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setError(null);
    try {
      await api('/tasks', {
        method: 'POST',
        json: {
          title,
          date,
          categoryId: categoryId || null,
          startTime: startTime || null,
          estimatedMinutes: minutes,
        },
      });
      setTitle('');
      onAdded();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <form className={styles.add} onSubmit={submit}>
      <input
        className="input"
        placeholder="할 일 추가 (예: 영단어 Day 12 외우기)"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        aria-label="할 일"
      />
      <select className="input" value={categoryId} onChange={(e) => setCategoryId(e.target.value)} aria-label="과목">
        <option value="">과목</option>
        {categories?.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>
      <input
        className="input num"
        type="time"
        value={startTime}
        onChange={(e) => setStartTime(e.target.value)}
        aria-label="시작 시각"
      />
      <input
        className={`input num ${styles.minInput}`}
        type="number"
        min={5}
        max={720}
        step={5}
        value={minutes}
        onChange={(e) => setMinutes(Number(e.target.value))}
        aria-label="예상 시간(분)"
      />
      <button type="submit" className="btn" disabled={!title.trim()}>
        추가
      </button>
      {error && <p className="error-text">{error}</p>}
    </form>
  );
}
