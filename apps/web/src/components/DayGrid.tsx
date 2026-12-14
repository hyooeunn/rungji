'use client';

import type { Category, DayStats } from '@rungji/shared';
import { categoryLookup } from '@/lib/category';
import styles from './DayGrid.module.css';

const BANDS = [0, 6, 12, 18];

/**
 * 오늘의 칸 — 하루를 10분짜리 144칸으로 나눠, 공부한 칸을 과목 색으로 채운다.
 * 한 줄에 6시간(36칸)씩 네 줄.
 */
export function DayGrid({
  stats,
  categories,
  nowCell,
}: {
  stats: DayStats | undefined;
  categories: Category[] | undefined;
  /** 지금 시각의 칸 번호 (오늘이 아니면 undefined) */
  nowCell?: number;
}) {
  const cats = categoryLookup(categories);
  const cells = stats?.cells ?? Array<null>(144).fill(null);
  const filled = cells.filter(Boolean).length;

  return (
    <div className={styles.wrap}>
      <div className={styles.grid} role="img" aria-label={`하루 144칸 중 ${filled}칸을 채웠어요`}>
        {BANDS.map((startHour) => (
          <div key={startHour} className={styles.band}>
            <span className={`${styles.hour} num`}>{String(startHour).padStart(2, '0')}시</span>
            <div className={styles.cells}>
              {Array.from({ length: 36 }, (_, j) => {
                const i = startHour * 6 + j;
                const cat = cells[i];
                const h = Math.floor(i / 6);
                const m = (i % 6) * 10;
                const label = `${h}시 ${m}분${cat ? ` · ${cats.name(cat)}` : ''}`;
                return (
                  <span
                    key={i}
                    title={label}
                    className={styles.cell}
                    data-hour-start={j % 6 === 0 && j > 0 ? '' : undefined}
                    data-now={i === nowCell ? '' : undefined}
                    data-past={nowCell !== undefined && i < nowCell && !cat ? '' : undefined}
                    style={cat ? { background: cats.color(cat) } : undefined}
                  />
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
