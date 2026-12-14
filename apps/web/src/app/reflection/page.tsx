'use client';

import { addDays, formatDuration, type Reflection, type ReflectionDraft } from '@rungji/shared';
import { useState } from 'react';
import { DayGrid } from '@/components/DayGrid';
import { PhotoUpload } from '@/components/PhotoUpload';
import { Rungji } from '@/components/Rungji';
import { api, assetUrl } from '@/lib/api';
import { categoryLookup } from '@/lib/category';
import { longDate } from '@/lib/date';
import { useAiStatus, useCategories, useDayStats, useReflection, useTasks, useToday } from '@/lib/hooks';
import styles from './page.module.css';

const MOODS = ['지쳤어요', '별로', '보통', '좋았어요', '최고'];
const FIELDS = [
  { key: 'good', label: '잘한 점', placeholder: '오늘 해낸 것, 생각보다 잘 된 것' },
  { key: 'regret', label: '아쉬운 점', placeholder: '못 한 것, 생각보다 오래 걸린 것' },
  { key: 'tomorrow', label: '내일 할 것', placeholder: '내일 꼭 챙길 것' },
] as const;
type Form = Pick<Reflection, 'good' | 'regret' | 'tomorrow' | 'mood'>;
type FormState = 'idle' | 'saving' | 'saved' | 'drafting';

export default function ReflectionPage() {
  const today = useToday();
  const [date, setDate] = useState(today);
  const { data: reflection, mutate } = useReflection(date);
  const { data: stats } = useDayStats(date);
  const { data: tasks } = useTasks(date);
  const { data: categories } = useCategories();
  const { data: ai } = useAiStatus();
  const cats = categoryLookup(categories);

  const [state, setState] = useState<FormState>('idle');
  const [error, setError] = useState<string | null>(null);

  const removePhoto = async (id: string) => {
    setError(null);
    try {
      await api(`/photos/${id}`, { method: 'DELETE' });
      await mutate();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const done = tasks?.filter((t) => t.status === 'done') ?? [];
  const left = tasks?.filter((t) => t.status !== 'done') ?? [];

  return (
    <div className={styles.page}>
      <header className={styles.head}>
        <Rungji mood={state === 'saved' ? 'wink' : state === 'drafting' ? 'thinking' : 'sleepy'} size={56} />
        <div className={styles.headText}>
          <h1 className={styles.title}>하루 회고</h1>
          <p className="panel-sub">{longDate(date)}</p>
        </div>
        <div className={styles.dateNav}>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              setDate(addDays(date, -1));
              setState('idle');
            }}
          >
            전날
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              setDate(addDays(date, 1));
              setState('idle');
            }}
            disabled={date >= today}
          >
            다음 날
          </button>
          {date !== today && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setDate(today);
                setState('idle');
              }}
            >
              오늘
            </button>
          )}
        </div>
      </header>

      <div className={styles.grid}>
        <section className="panel" aria-labelledby="record-title">
          <div className="panel-head">
            <h2 id="record-title" className="panel-title">
              이날의 기록
            </h2>
            <span className="panel-sub num">{formatDuration(stats?.totalSeconds ?? 0)}</span>
          </div>
          <DayGrid stats={stats} categories={categories} />

          <div className={styles.taskCols}>
            <div>
              <h3 className={styles.subTitle}>끝낸 일 {done.length}</h3>
              <ul className={styles.taskList}>
                {done.map((t) => (
                  <li key={t.id}>
                    <span className="dot" style={{ background: cats.color(t.categoryId) }} />
                    {t.title}
                  </li>
                ))}
                {done.length === 0 && <li className={styles.none}>없어요</li>}
              </ul>
            </div>
            <div>
              <h3 className={styles.subTitle}>남은 일 {left.length}</h3>
              <ul className={styles.taskList}>
                {left.map((t) => (
                  <li key={t.id} data-left="">
                    <span className="dot" style={{ background: cats.color(t.categoryId) }} />
                    {t.title}
                  </li>
                ))}
                {left.length === 0 && <li className={styles.none}>다 끝냈어요</li>}
              </ul>
            </div>
          </div>

          {error && <p className="error-text">{error}</p>}
          <div className={styles.photosHead}>
            <h3 className={styles.subTitle}>인증 사진 {reflection?.photos.length ?? 0}</h3>
            <PhotoUpload date={date} className="btn btn-sm" label="사진 추가" onUploaded={() => void mutate()} />
          </div>
          {reflection && reflection.photos.length > 0 ? (
            <ul className={styles.photos}>
              {reflection.photos.map((p) => (
                <li key={p.id}>
                  {/* 서버에 올린 사진이라 next/image 최적화 대상이 아니다 */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={assetUrl(p.url)} alt="인증 사진" loading="lazy" />
                  <span className={`${styles.photoTime} num`}>
                    {new Date(p.createdAt).toLocaleTimeString('ko-KR', {
                      hour: '2-digit',
                      minute: '2-digit',
                      timeZone: 'Asia/Seoul',
                    })}
                  </span>
                  <button
                    type="button"
                    className={styles.photoRemove}
                    onClick={() => removePhoto(p.id)}
                    aria-label="사진 삭제"
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="panel-sub">타이머를 멈출 때나 여기서 공부 인증 사진을 남길 수 있어요.</p>
          )}
        </section>

        {reflection ? (
          <ReflectionForm
            key={date}
            date={date}
            reflection={reflection}
            aiEnabled={ai?.enabled !== false}
            state={state}
            onState={setState}
            onSaved={(r) => mutate(r, false)}
          />
        ) : (
          <section className="panel" aria-busy="true" />
        )}
      </div>
    </div>
  );
}

/** 날짜마다 key로 새로 마운트되어, 처음 받은 회고를 그대로 고쳐 쓴다 */
function ReflectionForm({
  date,
  reflection,
  aiEnabled,
  state,
  onState,
  onSaved,
}: {
  date: string;
  reflection: Reflection;
  aiEnabled: boolean;
  state: FormState;
  onState: (s: FormState) => void;
  onSaved: (r: Reflection) => Promise<unknown>;
}) {
  const [saved, setSaved] = useState<Form>(reflection);
  const [form, setForm] = useState<Form>({
    good: reflection.good,
    regret: reflection.regret,
    tomorrow: reflection.tomorrow,
    mood: reflection.mood,
  });
  const [error, setError] = useState<string | null>(null);

  const changed =
    form.good !== saved.good ||
    form.regret !== saved.regret ||
    form.tomorrow !== saved.tomorrow ||
    form.mood !== saved.mood;

  const save = async () => {
    onState('saving');
    setError(null);
    try {
      const r = await api<Reflection>(`/reflections/${date}`, { method: 'PUT', json: form });
      setSaved(r);
      await onSaved(r);
      onState('saved');
    } catch (e) {
      setError((e as Error).message);
      onState('idle');
    }
  };

  /** 기록을 바탕으로 한 초안. 이미 쓴 칸은 덮어쓰지 않고 비어 있는 칸만 채운다. */
  const draft = async () => {
    onState('drafting');
    setError(null);
    try {
      const d = await api<ReflectionDraft>(`/ai/reflection-draft?date=${date}`, { method: 'POST' });
      setForm((f) => ({
        ...f,
        good: f.good.trim() ? f.good : d.good,
        regret: f.regret.trim() ? f.regret : d.regret,
        tomorrow: f.tomorrow.trim() ? f.tomorrow : d.tomorrow,
      }));
    } catch (e) {
      setError((e as Error).message);
    }
    onState('idle');
  };

  return (
    <section className={`panel ${styles.form}`} aria-labelledby="write-title">
      <div className="panel-head">
        <h2 id="write-title" className="panel-title">
          돌아보기
        </h2>
        <button
          type="button"
          className="btn btn-sm"
          onClick={draft}
          disabled={state === 'drafting' || !aiEnabled}
          title={!aiEnabled ? '서버에 XAI_API_KEY를 넣으면 쓸 수 있어요' : '비어 있는 칸만 채워요'}
        >
          {state === 'drafting' ? '기록 정리하는 중…' : '기록으로 초안 쓰기'}
        </button>
      </div>

      <fieldset className={styles.moods}>
        <legend className={styles.subTitle}>오늘 기분</legend>
        {MOODS.map((label, i) => (
          <label key={label} className={styles.mood}>
            <input
              type="radio"
              name="mood"
              checked={form.mood === i + 1}
              onChange={() => setForm((f) => ({ ...f, mood: i + 1 }))}
            />
            <span>{label}</span>
          </label>
        ))}
      </fieldset>

      {FIELDS.map(({ key, label, placeholder }) => (
        <label key={key} className={styles.field}>
          <span className={styles.subTitle}>{label}</span>
          <textarea
            className="input"
            rows={4}
            value={form[key]}
            placeholder={placeholder}
            onChange={(e) => {
              setForm((f) => ({ ...f, [key]: e.target.value }));
              onState('idle');
            }}
          />
        </label>
      ))}

      <div className={styles.formFoot}>
        {error && <p className="error-text">{error}</p>}
        <span className={styles.status} aria-live="polite">
          {state === 'saved' && !changed ? '저장했어요' : changed ? '저장하지 않은 내용이 있어요' : ''}
        </span>
        <button type="button" className="btn btn-primary" onClick={save} disabled={!changed || state === 'saving'}>
          {state === 'saving' ? '저장 중…' : '저장하기'}
        </button>
      </div>
    </section>
  );
}
