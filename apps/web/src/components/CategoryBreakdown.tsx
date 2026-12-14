'use client';

import { formatDuration, type Category, type DayStats } from '@rungji/shared';
import { categoryLookup } from '@/lib/category';
import styles from './CategoryBreakdown.module.css';

export function CategoryBreakdown({
  stats,
  categories,
}: {
  stats: DayStats | undefined;
  categories: Category[] | undefined;
}) {
  const cats = categoryLookup(categories);
  const rows = stats?.byCategory ?? [];
  const total = stats?.totalSeconds ?? 0;

  return (
    <section className="panel" aria-labelledby="cat-title">
      <div className="panel-head">
        <h2 id="cat-title" className="panel-title">
          과목별 시간
        </h2>
      </div>
      {total === 0 ? (
        <p className="panel-sub">타이머를 켜면 과목별로 쌓여요.</p>
      ) : (
        <>
          <div className={styles.bar} aria-hidden="true">
            {rows.map((r) => (
              <span
                key={r.categoryId ?? 'none'}
                style={{ flexGrow: r.seconds, background: cats.color(r.categoryId) }}
              />
            ))}
          </div>
          <ul className={styles.list}>
            {rows.map((r) => (
              <li key={r.categoryId ?? 'none'}>
                <span className="dot" style={{ background: cats.color(r.categoryId) }} />
                <span className={styles.name}>{cats.name(r.categoryId)}</span>
                <span className="num">{formatDuration(r.seconds)}</span>
                <span className={`${styles.pct} num`}>{Math.round((r.seconds / total) * 100)}%</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
