'use client';

import type { Category, Priority, TaskStatus } from '@rungji/shared';
import { useEffect, useId, useState, type KeyboardEvent } from 'react';
import { categoryLookup, colorVar } from '@/lib/category';
import { shortDate } from '@/lib/date';
import styles from './PlanSheet.module.css';

/** 시트의 한 행. 과목은 이름으로 다뤄서, 새 이름을 쓰면 새 과목이 된다. */
export interface SheetRow {
  key: string;
  date: string;
  startTime: string | null;
  category: string;
  title: string;
  estimatedMinutes: number;
  priority: Priority;
  status?: TaskStatus;
  actualMinutes?: number;
}

type Field = 'date' | 'startTime' | 'category' | 'title' | 'estimatedMinutes' | 'priority';
const FIELDS: Field[] = ['date', 'startTime', 'category', 'title', 'estimatedMinutes', 'priority'];

const PRIORITY_LABEL: Record<Priority, string> = { high: '높음', medium: '보통', low: '낮음' };

/**
 * 스프레드시트처럼 셀을 바로 고치는 계획 표.
 * Enter·↑·↓로 같은 열의 위아래 셀로 옮겨 다닌다.
 */
export function PlanSheet({
  rows,
  categories,
  onChange,
  onRemove,
  onToggleDone,
  onRowBlur,
  showStatus = false,
}: {
  rows: SheetRow[];
  categories: Category[] | undefined;
  onChange: (key: string, patch: Partial<SheetRow>) => void;
  onRemove: (key: string) => void;
  onToggleDone?: (key: string) => void;
  /** 포커스가 행 밖으로 나갈 때 — 글자 칸 저장 시점으로 쓴다 */
  onRowBlur?: (key: string) => void;
  showStatus?: boolean;
}) {
  const listId = useId();
  const cats = categoryLookup(categories);
  const colorByName = new Map((categories ?? []).map((c) => [c.name, colorVar(c.color)]));

  const move = (e: KeyboardEvent<HTMLElement>, row: number, field: Field) => {
    const down = e.key === 'Enter' || e.key === 'ArrowDown';
    const up = e.key === 'ArrowUp';
    if (!down && !up) return;
    // 숫자 칸의 위아래 화살표는 값 조절에 쓰이므로 Enter만 이동
    if (field === 'estimatedMinutes' && e.key !== 'Enter') return;
    if (field === 'priority' || field === 'date') return;
    const next = document.querySelector<HTMLElement>(
      `[data-sheet="${listId}"][data-row="${row + (up ? -1 : 1)}"][data-field="${field}"]`,
    );
    if (next) {
      e.preventDefault();
      next.focus();
    }
  };

  const cell = (row: number, field: Field) => ({
    'data-sheet': listId,
    'data-row': row,
    'data-field': field,
    onKeyDown: (e: KeyboardEvent<HTMLElement>) => move(e, row, field),
  });

  return (
    <div className={styles.scroll}>
      <table className={styles.sheet}>
        <colgroup>
          {showStatus && <col style={{ width: 40 }} />}
          <col style={{ width: 96 }} />
          <col style={{ width: 64 }} />
          <col style={{ width: 108 }} />
          <col />
          <col style={{ width: showStatus ? 92 : 72 }} />
          <col style={{ width: 80 }} />
          <col style={{ width: 44 }} />
        </colgroup>
        <thead>
          <tr>
            {showStatus && <th aria-label="완료" />}
            <th>날짜</th>
            <th>시작</th>
            <th>과목</th>
            <th>할 일</th>
            <th className={styles.right}>{showStatus ? '실제 / 예상' : '예상(분)'}</th>
            <th>중요도</th>
            <th aria-label="삭제" />
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => {
            const sameDay = i > 0 && rows[i - 1]!.date === r.date;
            return (
              <tr
                key={r.key}
                data-newday={sameDay ? undefined : ''}
                data-done={r.status === 'done' ? '' : undefined}
                onBlur={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node | null)) onRowBlur?.(r.key);
                }}
              >
                {showStatus && (
                  <td className={styles.center}>
                    <input
                      type="checkbox"
                      className={styles.check}
                      checked={r.status === 'done'}
                      onChange={() => onToggleDone?.(r.key)}
                      aria-label={`${r.title} 완료`}
                    />
                  </td>
                )}
                <td>
                  <label className={styles.dateCell} data-dim={sameDay ? '' : undefined}>
                    <span className="num">{shortDate(r.date)}</span>
                    <input
                      type="date"
                      value={r.date}
                      onChange={(e) => e.target.value && onChange(r.key, { date: e.target.value })}
                      aria-label="날짜"
                      {...cell(i, 'date')}
                    />
                  </label>
                </td>
                <td>
                  <TimeCell
                    value={r.startTime}
                    onCommit={(startTime) => onChange(r.key, { startTime })}
                    {...cell(i, 'startTime')}
                  />
                </td>
                <td>
                  <div className={styles.catCell}>
                    <span className="dot" style={{ background: colorByName.get(r.category.trim()) ?? cats.color(null) }} />
                    <input
                      className={styles.cell}
                      list={`${listId}-cats`}
                      value={r.category}
                      placeholder="과목"
                      onChange={(e) => onChange(r.key, { category: e.target.value })}
                      aria-label="과목"
                      {...cell(i, 'category')}
                    />
                  </div>
                </td>
                <td>
                  <input
                    className={styles.cell}
                    value={r.title}
                    onChange={(e) => onChange(r.key, { title: e.target.value })}
                    aria-label="할 일"
                    {...cell(i, 'title')}
                  />
                </td>
                <td className={styles.right}>
                  <div className={styles.minutes}>
                    {showStatus && (
                      <span
                        className="num"
                        data-over={(r.actualMinutes ?? 0) > r.estimatedMinutes ? '' : undefined}
                      >
                        {r.actualMinutes ?? 0} /
                      </span>
                    )}
                    <input
                      className={`${styles.cell} ${styles.right} num`}
                      type="number"
                      min={5}
                      max={720}
                      step={5}
                      value={r.estimatedMinutes}
                      onChange={(e) => onChange(r.key, { estimatedMinutes: Number(e.target.value) || 5 })}
                      aria-label="예상 시간(분)"
                      {...cell(i, 'estimatedMinutes')}
                    />
                  </div>
                </td>
                <td>
                  <select
                    className={styles.cell}
                    value={r.priority}
                    data-priority={r.priority}
                    onChange={(e) => onChange(r.key, { priority: e.target.value as Priority })}
                    aria-label="중요도"
                    {...cell(i, 'priority')}
                  >
                    {(Object.keys(PRIORITY_LABEL) as Priority[]).map((p) => (
                      <option key={p} value={p}>
                        {PRIORITY_LABEL[p]}
                      </option>
                    ))}
                  </select>
                </td>
                <td className={styles.center}>
                  <button
                    type="button"
                    className={styles.remove}
                    onClick={() => onRemove(r.key)}
                    aria-label={`${r.title || '이 행'} 삭제`}
                  >
                    ×
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <datalist id={`${listId}-cats`}>
        {categories?.map((c) => <option key={c.id} value={c.name} />)}
      </datalist>
    </div>
  );
}

/** "19", "730", "19:5" 같은 입력을 "19:00", "07:30", "19:05"로 맞춘다. 비우면 시간 미정. */
export function normalizeTime(raw: string): string | null | undefined {
  const t = raw.trim();
  if (!t) return null;
  let h: number;
  let m: number;
  const colon = t.match(/^(\d{1,2}):(\d{1,2})$/);
  if (colon) {
    h = Number(colon[1]);
    m = Number(colon[2]);
  } else if (/^\d{1,4}$/.test(t)) {
    // 7 → 07:00, 19 → 19:00, 730 → 07:30, 1930 → 19:30
    const hLen = t.length <= 2 ? t.length : t.length - 2;
    h = Number(t.slice(0, hLen));
    m = Number(t.slice(hLen) || 0);
  } else {
    return undefined;
  }
  if (h > 23 || m > 59) return undefined;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function TimeCell({
  value,
  onCommit,
  ...rest
}: {
  value: string | null;
  onCommit: (v: string | null) => void;
  onKeyDown: (e: KeyboardEvent<HTMLElement>) => void;
}) {
  const [text, setText] = useState(value ?? '');
  const [invalid, setInvalid] = useState(false);
  useEffect(() => setText(value ?? ''), [value]);

  const commit = () => {
    const v = normalizeTime(text);
    if (v === undefined) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    setText(v ?? '');
    if (v !== value) onCommit(v);
  };

  return (
    <input
      className={`${styles.cell} num`}
      inputMode="numeric"
      placeholder="미정"
      value={text}
      data-invalid={invalid ? '' : undefined}
      title={invalid ? '시간은 19:30처럼 적어 주세요' : undefined}
      onChange={(e) => setText(e.target.value)}
      onBlur={commit}
      aria-label="시작 시각"
      aria-invalid={invalid}
      {...rest}
      onKeyDown={(e) => {
        if (e.key === 'Enter') commit();
        rest.onKeyDown(e);
      }}
    />
  );
}
