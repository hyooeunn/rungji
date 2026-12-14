'use client';

import { addDays, formatDuration, startOfWeek } from '@rungji/shared';
import { shortDate } from '@/lib/date';
import { useHeatmap } from '@/lib/hooks';
import styles from './Footprints.module.css';

/** 넉넉히 1년치를 그리고, 화면에 들어가는 만큼 최근 주부터 보여 준다 */
const WEEKS = 53;

function level(seconds: number) {
  if (seconds <= 0) return 0;
  if (seconds < 3600) return 1;
  if (seconds < 2 * 3600) return 2;
  if (seconds < 4 * 3600) return 3;
  return 4;
}

/** 발자국 지도 — 공부한 날마다 누룽지 발자국이 찍힌다 */
export function Footprints({ today }: { today: string }) {
  const from = addDays(startOfWeek(today), -(WEEKS - 1) * 7);
  const { data } = useHeatmap(from, today);
  const byDate = new Map((data ?? []).map((d) => [d.date, d.seconds]));
  const studiedDays = (data ?? []).filter((d) => d.seconds > 0).length;

  // 오늘부터 거꾸로 이어진 날 수
  let streak = 0;
  for (let d = today; byDate.get(d); d = addDays(d, -1)) streak++;

  const weeks = Array.from({ length: WEEKS }, (_, w) =>
    Array.from({ length: 7 }, (_, i) => addDays(from, w * 7 + i)),
  );

  return (
    <section className="panel" aria-labelledby="foot-title">
      <div className="panel-head">
        <h2 id="foot-title" className="panel-title">
          발자국
        </h2>
        <span className="panel-sub num">
          {streak > 0 ? `${streak}일째 이어 걷는 중, 1년 동안 ${studiedDays}일` : `1년 동안 ${studiedDays}일 걸었어요`}
        </span>
      </div>
      <div className={styles.map}>
        {weeks.map((days, w) => (
          <div key={w} className={styles.week}>
            {days.map((d) => {
              const s = byDate.get(d) ?? 0;
              const future = d > today;
              return (
                <span
                  key={d}
                  className={styles.day}
                  data-level={future ? undefined : level(s)}
                  data-future={future ? '' : undefined}
                  data-today={d === today ? '' : undefined}
                  title={future ? undefined : `${shortDate(d)} ${s ? formatDuration(s) : '쉼'}`}
                >
                  {level(s) >= 3 && !future && (
                    <svg viewBox="0 0 12 12" aria-hidden="true">
                      <ellipse cx="6" cy="7.6" rx="2.6" ry="2.2" />
                      <circle cx="2.6" cy="4.6" r="1.1" />
                      <circle cx="4.9" cy="3" r="1.1" />
                      <circle cx="7.1" cy="3" r="1.1" />
                      <circle cx="9.4" cy="4.6" r="1.1" />
                    </svg>
                  )}
                </span>
              );
            })}
          </div>
        ))}
      </div>
      <div className={styles.legend}>
        <span>적게</span>
        {[0, 1, 2, 3, 4].map((l) => (
          <span key={l} className={styles.day} data-level={l} />
        ))}
        <span>많이</span>
      </div>
    </section>
  );
}
