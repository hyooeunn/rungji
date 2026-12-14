'use client';

import { addDays, formatDuration, startOfWeek, type Category } from '@rungji/shared';
import { categoryLookup } from '@/lib/category';
import { useSummary } from '@/lib/hooks';
import styles from './WeekGoals.module.css';

/** 이번 주(월~일) 과목별 공부 시간과 주간 목표 */
export function WeekGoals({ today, categories }: { today: string; categories: Category[] | undefined }) {
  const from = startOfWeek(today);
  const { data } = useSummary(from, addDays(from, 6));
  const cats = categoryLookup(categories);
  const secondsOf = new Map((data?.byCategory ?? []).map((b) => [b.categoryId, b.seconds]));

  // 목표가 있는 과목 먼저, 그다음 이번 주에 공부한 과목
  const rows = (categories ?? [])
    .map((c) => ({ c, seconds: secondsOf.get(c.id) ?? 0, goal: (c.weeklyGoalMinutes ?? 0) * 60 }))
    .filter((r) => r.goal > 0 || r.seconds > 0)
    .sort((a, b) => Number(b.goal > 0) - Number(a.goal > 0) || b.seconds - a.seconds);

  return (
    <section className="panel" aria-labelledby="week-title">
      <div className="panel-head">
        <h2 id="week-title" className="panel-title">
          이번 주
        </h2>
        <span className="panel-sub num">{formatDuration(data?.totalSeconds ?? 0)}</span>
      </div>
      {rows.length === 0 ? (
        <p className="panel-sub">과목 메뉴에서 주간 목표 시간을 정하면 여기서 채워 가는 걸 볼 수 있어요.</p>
      ) : (
        <ul className={styles.list}>
          {rows.map(({ c, seconds, goal }) => {
            const pct = goal ? Math.min(100, Math.round((seconds / goal) * 100)) : 0;
            return (
              <li key={c.id}>
                <div className={styles.line}>
                  <span className="dot" style={{ background: cats.color(c.id) }} />
                  <span className={styles.name}>{c.name}</span>
                  <span className="num">
                    {formatDuration(seconds)}
                    {goal > 0 && <span className={styles.goal}> / {formatDuration(goal)}</span>}
                  </span>
                </div>
                {goal > 0 && (
                  <div className={styles.track} role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${c.name} 주간 목표`}>
                    <span style={{ width: `${pct}%`, background: cats.color(c.id) }} />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
