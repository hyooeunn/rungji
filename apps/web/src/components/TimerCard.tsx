'use client';

import { formatClock, formatDuration, type StudySession, type Task } from '@rungji/shared';
import { useState } from 'react';
import { api } from '@/lib/api';
import { categoryLookup, colorVar } from '@/lib/category';
import { refreshMatcher, useActiveSession, useCategories, useNow, useSWRConfig } from '@/lib/hooks';
import { PhotoUpload } from './PhotoUpload';
import { Select } from './Select';
import { Rungji } from './Rungji';
import { RUNGJI_LINES, type RungjiMood } from './rungji-lines';
import styles from './TimerCard.module.css';

export function TimerCard({ date, tasks }: { date: string; tasks: Task[] | undefined }) {
  const { data: active } = useActiveSession();
  const { data: categories } = useCategories();
  const { mutate } = useSWRConfig();
  const now = useNow(1000);
  const [categoryId, setCategoryId] = useState('');
  const [finished, setFinished] = useState<StudySession | null>(null);
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const cats = categoryLookup(categories);
  const session = active?.session ?? null;
  const elapsed = session ? Math.max(0, (now.getTime() - new Date(session.startedAt).getTime()) / 1000) : 0;
  const task = session?.taskId ? tasks?.find((t) => t.id === session.taskId) : undefined;

  const refresh = () => mutate(refreshMatcher('/sessions', '/tasks'));

  const start = async () => {
    setBusy(true);
    setError(null);
    try {
      await api('/sessions/start', { method: 'POST', json: { categoryId: categoryId || null } });
      setFinished(null);
      setVerified(false);
      await refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const stop = async () => {
    setBusy(true);
    setError(null);
    try {
      setFinished(await api<StudySession>('/sessions/stop', { method: 'POST' }));
      await refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const mood: RungjiMood = session ? 'focus' : verified ? 'wink' : finished ? 'happy' : 'idle';

  return (
    <section className={`panel ${styles.card}`} aria-labelledby="timer-title">
      <div className="panel-head">
        <h2 id="timer-title" className="panel-title">
          공부 타이머
        </h2>
        {session && (
          <span className={styles.live}>
            <span className={styles.liveDot} />
            측정 중
          </span>
        )}
      </div>

      <div className={styles.body}>
        <Rungji mood={mood} size={104} />
        <div className={styles.readout}>
          <p className={`${styles.clock} num`}>
            {session ? formatClock(elapsed) : finished ? formatClock(finished.seconds) : '00:00:00'}
          </p>
          <p className={styles.line}>
            {session ? (
              <>
                <span className="dot" style={{ background: cats.color(session.categoryId) }} />
                {task ? task.title : cats.name(session.categoryId)}
              </>
            ) : finished ? (
              verified ? (
                RUNGJI_LINES.wink
              ) : (
                `${formatDuration(finished.seconds)} 공부했어요. 인증 사진을 남겨 볼까요?`
              )
            ) : (
              RUNGJI_LINES.idle
            )}
          </p>
        </div>
      </div>

      <div className={styles.controls}>
        {session ? (
          <button type="button" className="btn btn-primary" onClick={stop} disabled={busy}>
            멈추기
          </button>
        ) : (
          <>
            <Select
              className={styles.pick}
              value={categoryId}
              onChange={setCategoryId}
              ariaLabel="과목"
              options={[
                { value: '', label: '과목 없이' },
                ...(categories ?? []).map((c) => ({ value: c.id, label: c.name, color: colorVar(c.color) })),
              ]}
            />
            <button type="button" className="btn btn-primary" onClick={start} disabled={busy}>
              시작하기
            </button>
          </>
        )}
        {finished && !session && !verified && (
          <PhotoUpload
            date={date}
            sessionId={finished.id}
            taskId={finished.taskId}
            onUploaded={() => {
              setVerified(true);
              void mutate(refreshMatcher('/reflections'));
            }}
          />
        )}
      </div>
      {error && <p className="error-text">{error}</p>}
    </section>
  );
}
