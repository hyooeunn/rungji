'use client';

import { formatDuration } from '@rungji/shared';
import { CategoryBreakdown } from '@/components/CategoryBreakdown';
import { DayGrid } from '@/components/DayGrid';
import { Footprints } from '@/components/Footprints';
import { TaskList } from '@/components/TaskList';
import { TimerCard } from '@/components/TimerCard';
import { WeekGoals } from '@/components/WeekGoals';
import { longDate } from '@/lib/date';
import { useActiveSession, useCategories, useDayStats, useNow, useTasks, useToday } from '@/lib/hooks';
import styles from './page.module.css';

export default function TodayPage() {
  const today = useToday();
  const now = useNow(30_000);
  const { data: active } = useActiveSession();
  const { data: categories } = useCategories();
  const { data: tasks } = useTasks(today);
  const { data: stats } = useDayStats(today, !!active?.session);

  const nowCell = Math.floor((((now.getUTCHours() + 9) % 24) * 60 + now.getUTCMinutes()) / 10);
  const filled = stats?.cells.filter(Boolean).length ?? 0;
  const planned = tasks?.reduce((sum, t) => sum + t.estimatedMinutes, 0) ?? 0;
  const done = tasks?.filter((t) => t.status === 'done').length ?? 0;

  return (
    <div className={styles.page}>
      <header className={styles.head}>
        <div>
          <p className={styles.date}>{longDate(today)}</p>
          <h1 className={`${styles.total} num`}>{formatDuration(stats?.totalSeconds ?? 0)}</h1>
        </div>
        <dl className={styles.facts}>
          <div>
            <dt>채운 칸</dt>
            <dd className="num">
              {filled}
              <small>/144</small>
            </dd>
          </div>
          <div>
            <dt>계획한 시간</dt>
            <dd className="num">{formatDuration(planned * 60)}</dd>
          </div>
          <div>
            <dt>끝낸 할 일</dt>
            <dd className="num">
              {done}
              <small>/{tasks?.length ?? 0}</small>
            </dd>
          </div>
        </dl>
      </header>

      <section className={`panel ${styles.grid}`} aria-labelledby="grid-title">
        <div className="panel-head">
          <h2 id="grid-title" className="panel-title">
            오늘의 칸
          </h2>
          <span className="panel-sub">10분 공부할 때마다 한 칸씩 채워져요</span>
        </div>
        <DayGrid stats={stats} categories={categories} nowCell={nowCell} />
      </section>

      <div className={styles.main}>
        <TaskList date={today} tasks={tasks} categories={categories} />
        <Footprints today={today} />
      </div>
      <div className={styles.side}>
        <TimerCard date={today} tasks={tasks} />
        <CategoryBreakdown stats={stats} categories={categories} />
        <WeekGoals today={today} categories={categories} />
      </div>
    </div>
  );
}
