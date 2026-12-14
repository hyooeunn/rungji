'use client';

import {
  addDays,
  formatDuration,
  minutesToTime,
  startOfDateKey,
  startOfWeek,
  timeToMinutes,
  type Category,
  type Task,
} from '@rungji/shared';
import { useState } from 'react';
import { api } from '@/lib/api';
import { categoryLookup } from '@/lib/category';
import { shortDate, weekdayLabel } from '@/lib/date';
import { useCategories, useDaySessions, useNow, useTasks, useToday } from '@/lib/hooks';
import styles from './page.module.css';

const HOUR_PX = 44;

export default function CalendarPage() {
  const today = useToday();
  const now = useNow(60_000);
  const [weekStart, setWeekStart] = useState(() => startOfWeek(today));
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const { data: tasks, mutate } = useTasks(weekStart, days[6]!);
  const { data: categories } = useCategories();

  const timed = (tasks ?? []).filter((t) => t.startTime);
  const earliest = Math.min(6, ...timed.map((t) => Math.floor(timeToMinutes(t.startTime!) / 60)));
  const startHour = Math.max(0, earliest);
  const hours = Array.from({ length: 24 - startHour }, (_, i) => startHour + i);
  const nowMin = (((now.getUTCHours() + 9) % 24) * 60 + now.getUTCMinutes()) - startHour * 60;

  const toggle = async (t: Task) => {
    await api(`/tasks/${t.id}`, { method: 'PATCH', json: { status: t.status === 'done' ? 'todo' : 'done' } });
    await mutate();
  };

  return (
    <div className={styles.page}>
      <header className={styles.head}>
        <h1 className={styles.title}>캘린더</h1>
        <div className={styles.legend}>
          <span>
            <i className={styles.legendPlan} /> 계획
          </span>
          <span>
            <i className={styles.legendActual} /> 실제 공부
          </span>
        </div>
        <div className={styles.weekNav}>
          <button type="button" className="btn btn-sm" onClick={() => setWeekStart(addDays(weekStart, -7))}>
            지난주
          </button>
          <span className="num">
            {shortDate(weekStart)} ~ {shortDate(days[6]!)}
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

      <div className={`panel ${styles.board}`}>
        <div className={styles.dayHeads}>
          <span />
          {days.map((d) => (
            <div key={d} className={styles.dayHead} data-today={d === today ? '' : undefined}>
              <span className={styles.wd}>{weekdayLabel(d)}</span>
              <span className={`${styles.dd} num`}>{Number(d.slice(8))}</span>
            </div>
          ))}
        </div>

        <div className={styles.untimedRow}>
          <span className={styles.gutterLabel}>시간 미정</span>
          {days.map((d) => (
            <div key={d} className={styles.untimed}>
              {(tasks ?? [])
                .filter((t) => t.date === d && !t.startTime)
                .map((t) => (
                  <TaskChip key={t.id} task={t} categories={categories} onToggle={toggle} />
                ))}
            </div>
          ))}
        </div>

        <div className={styles.body} style={{ height: hours.length * HOUR_PX }}>
          <div className={styles.gutter}>
            {hours.map((h) => (
              <span key={h} className="num" style={{ top: (h - startHour) * HOUR_PX }}>
                {String(h).padStart(2, '0')}
              </span>
            ))}
          </div>
          {days.map((d) => (
            <DayColumn
              key={d}
              date={d}
              isToday={d === today}
              tasks={(tasks ?? []).filter((t) => t.date === d && t.startTime)}
              categories={categories}
              startHour={startHour}
              hourCount={hours.length}
              nowMin={d === today ? nowMin : undefined}
              nowMs={now.getTime()}
              onToggle={toggle}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function DayColumn({
  date,
  isToday,
  tasks,
  categories,
  startHour,
  hourCount,
  nowMin,
  nowMs,
  onToggle,
}: {
  date: string;
  isToday: boolean;
  tasks: Task[];
  categories: Category[] | undefined;
  startHour: number;
  hourCount: number;
  nowMin?: number;
  nowMs: number;
  onToggle: (t: Task) => void;
}) {
  const { data: sessions } = useDaySessions(date, isToday);
  const cats = categoryLookup(categories);
  const dayStart = startOfDateKey(date).getTime();
  const offset = startHour * 60;
  const px = (min: number) => (min / 60) * HOUR_PX;

  // 겹치는 계획은 옆으로 나란히
  const sorted = [...tasks].sort((a, b) => a.startTime!.localeCompare(b.startTime!));
  const laneEnds: number[] = [];
  const placed = sorted.map((t) => {
    const s = timeToMinutes(t.startTime!);
    const e = s + t.estimatedMinutes;
    let lane = laneEnds.findIndex((end) => end <= s);
    if (lane === -1) lane = laneEnds.push(e) - 1;
    else laneEnds[lane] = e;
    return { t, s, e, lane };
  });
  const lanes = Math.max(1, laneEnds.length);

  return (
    <div className={styles.col} data-today={isToday ? '' : undefined}>
      {Array.from({ length: hourCount }, (_, i) => (
        <span key={i} className={styles.hourLine} style={{ top: i * HOUR_PX }} />
      ))}

      <div className={styles.planLane}>
        {placed.map(({ t, s, e, lane }) => (
          <button
            type="button"
            key={t.id}
            className={styles.block}
            data-done={t.status === 'done' ? '' : undefined}
            data-short={px(e - s) < 48 ? '' : undefined}
            style={{
              top: px(s - offset),
              height: Math.max(px(e - s) - 2, 18),
              left: `${(lane / lanes) * 100}%`,
              width: `calc(${100 / lanes}% - 2px)`,
              ['--c' as string]: cats.color(t.categoryId),
            }}
            title={`${t.startTime}~${minutesToTime(e)} ${cats.name(t.categoryId)} · ${t.title}\n눌러서 ${t.status === 'done' ? '완료 취소' : '완료'}`}
            onClick={() => onToggle(t)}
          >
            <span className={`${styles.blockTime} num`}>{t.startTime}</span>
            <span className={styles.blockTitle}>{t.title}</span>
          </button>
        ))}
      </div>

      <div className={styles.actualRail} aria-label="실제 공부 기록">
        {(sessions ?? []).map((s) => {
          const st = Math.max(0, (new Date(s.startedAt).getTime() - dayStart) / 60000);
          const en = Math.min(
            24 * 60,
            ((s.endedAt ? new Date(s.endedAt).getTime() : nowMs) - dayStart) / 60000,
          );
          if (en <= offset) return null;
          return (
            <span
              key={s.id}
              className={styles.actual}
              title={`${cats.name(s.categoryId)} ${formatDuration(s.seconds)}`}
              style={{
                top: px(Math.max(st, offset) - offset),
                height: Math.max(px(en - Math.max(st, offset)), 2),
                background: cats.color(s.categoryId),
              }}
            />
          );
        })}
      </div>

      {nowMin !== undefined && nowMin >= 0 && <span className={styles.now} style={{ top: px(nowMin) }} />}
    </div>
  );
}

function TaskChip({
  task,
  categories,
  onToggle,
}: {
  task: Task;
  categories: Category[] | undefined;
  onToggle: (t: Task) => void;
}) {
  const cats = categoryLookup(categories);
  return (
    <button
      type="button"
      className={styles.chip}
      data-done={task.status === 'done' ? '' : undefined}
      style={{ ['--c' as string]: cats.color(task.categoryId) }}
      title={`${task.title}\n눌러서 ${task.status === 'done' ? '완료 취소' : '완료'}`}
      onClick={() => onToggle(task)}
    >
      {task.title}
    </button>
  );
}
