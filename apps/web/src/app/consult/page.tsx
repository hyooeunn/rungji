'use client';

import { addDays, type ChatMessage, type ConsultReply, type PlanDraft } from '@rungji/shared';
import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { PlanSheet, type SheetRow } from '@/components/PlanSheet';
import { Rungji, type RungjiMood } from '@/components/Rungji';
import { Select } from '@/components/Select';
import { api } from '@/lib/api';
import { shortDate } from '@/lib/date';
import { refreshMatcher, useAiStatus, useCategories, useSWRConfig, useToday } from '@/lib/hooks';
import { draftToRows, newKey, rowsToDraft } from '@/lib/plan';
import styles from './page.module.css';

const STORAGE_KEY = 'rungji:consult';
const GREETING: ChatMessage = {
  role: 'assistant',
  content:
    '안녕하세요, 누룽지예요! 같이 공부 계획을 세워 볼까요?\n어떤 시험이나 목표를 준비하고 있는지, 언제까지인지 알려 주세요.',
};

export default function ConsultPage() {
  const today = useToday();
  const { data: ai } = useAiStatus();
  const { data: categories } = useCategories();
  const { mutate } = useSWRConfig();

  const [messages, setMessages] = useState<ChatMessage[]>([GREETING]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [startDate, setStartDate] = useState(today);
  const [days, setDays] = useState(7);
  const [planning, setPlanning] = useState(false);
  const [draft, setDraft] = useState<PlanDraft | null>(null);
  const [rows, setRows] = useState<SheetRow[]>([]);
  const [applied, setApplied] = useState<number | null>(null);

  const listRef = useRef<HTMLDivElement>(null);

  // 새로고침해도 상담 내용이 남도록 이 브라우저에만 저장
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
      // 브라우저 저장소는 서버 렌더링 때 없어서 마운트 뒤에 읽는다
      // oxlint-disable-next-line react/set-state-in-effect
      if (Array.isArray(saved) && saved.length) setMessages(saved);
    } catch {
      /* 저장된 대화가 없거나 읽을 수 없으면 새로 시작 */
    }
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    } catch {
      /* 저장할 수 없는 환경이면 이번 탭에서만 유지 */
    }
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  const userTurns = messages.filter((m) => m.role === 'user').length;
  const mood: RungjiMood = sending || planning ? 'thinking' : applied !== null ? 'happy' : 'idle';

  const send = async (e: FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || sending) return;
    const next = [...messages, { role: 'user' as const, content: text }];
    setMessages(next);
    setInput('');
    setSending(true);
    setError(null);
    try {
      const res = await api<ConsultReply>('/ai/consult', {
        method: 'POST',
        json: { messages: next.filter((m) => m !== GREETING).slice(-40) },
      });
      setMessages([...next, res.message]);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSending(false);
    }
  };

  const makePlan = async () => {
    setPlanning(true);
    setError(null);
    setApplied(null);
    try {
      const res = await api<PlanDraft>('/ai/plan', {
        method: 'POST',
        json: { messages: messages.filter((m) => m !== GREETING).slice(-40), startDate, days },
      });
      setDraft(res);
      setRows(draftToRows(res));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setPlanning(false);
    }
  };

  const apply = async () => {
    setError(null);
    try {
      const res = await api<{ created: number }>('/tasks/apply-plan', {
        method: 'POST',
        json: rowsToDraft(rows, draft),
      });
      setApplied(res.created);
      setDraft(null);
      setRows([]);
      await mutate(refreshMatcher('/tasks', '/categories'));
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const reset = () => {
    setMessages([GREETING]);
    setDraft(null);
    setRows([]);
    setApplied(null);
    setError(null);
  };

  const totalMinutes = rows.reduce((s, r) => s + (r.title.trim() ? r.estimatedMinutes : 0), 0);

  return (
    <div className={styles.page}>
      <section className={`panel ${styles.chat}`} aria-label="일정 상담">
        <div className={styles.chatHead}>
          <Rungji mood={mood} size={44} />
          <div>
            <h1 className="panel-title">누룽지와 일정 상담</h1>
            <p className="panel-sub">목표, 과목, 공부할 수 있는 시간을 이야기하면 계획을 짜 드려요</p>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={reset}>
            새로 상담하기
          </button>
        </div>

        {ai && !ai.enabled && (
          <p className={styles.notice}>
            AI가 꺼져 있어요. 서버 <code>.env</code>에 <code>XAI_API_KEY</code>를 넣고 서버를 다시 켜 주세요.
          </p>
        )}

        <div className={styles.messages} ref={listRef}>
          {messages.map((m, i) => (
            <div key={i} className={styles.msg} data-role={m.role}>
              {m.content}
            </div>
          ))}
          {sending && (
            <div className={styles.msg} data-role="assistant" aria-live="polite">
              <span className={styles.typing}>
                <i />
                <i />
                <i />
              </span>
            </div>
          )}
        </div>

        <form className={styles.composer} onSubmit={send}>
          <textarea
            className="input"
            rows={2}
            value={input}
            placeholder="예: 3월 모의고사까지 수학이랑 영어를 올리고 싶어요. 평일은 저녁 7시부터 11시까지 돼요."
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                e.currentTarget.form?.requestSubmit();
              }
            }}
            aria-label="메시지"
          />
          <button type="submit" className="btn btn-primary" disabled={!input.trim() || sending || ai?.enabled === false}>
            보내기
          </button>
        </form>
      </section>

      <section className={`panel ${styles.plan}`} aria-labelledby="plan-title">
        <div className="panel-head">
          <h2 id="plan-title" className="panel-title">
            계획 시트
          </h2>
          {rows.length > 0 && (
            <span className="panel-sub num">
              {rows.length}개 · {Math.round(totalMinutes / 6) / 10}시간
            </span>
          )}
        </div>

        <div className={styles.planControls}>
          <label>
            <span>시작일</span>
            <input className="input num" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </label>
          <label className={styles.daysField}>
            <span>기간</span>
            <Select
              value={days}
              onChange={setDays}
              ariaLabel="기간"
              options={[3, 7, 14, 21, 28].map((d) => ({
                value: d,
                label: `${d}일 (${shortDate(addDays(startDate, d - 1))}까지)`,
              }))}
            />
          </label>
          <button
            type="button"
            className="btn"
            onClick={makePlan}
            disabled={planning || userTurns === 0 || ai?.enabled === false}
            title={userTurns === 0 ? '먼저 상담에서 목표와 시간을 알려 주세요' : undefined}
          >
            {planning ? '계획 짜는 중…' : draft ? '다시 만들기' : '계획 만들기'}
          </button>
        </div>

        {draft?.summary && <p className={styles.summary}>{draft.summary}</p>}

        {rows.length > 0 ? (
          <>
            <PlanSheet
              rows={rows}
              categories={categories}
              onChange={(key, patch) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)))}
              onRemove={(key) => setRows((rs) => rs.filter((r) => r.key !== key))}
            />
            <div className={styles.planFoot}>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() =>
                  setRows((rs) => [
                    ...rs,
                    {
                      key: newKey(),
                      date: rs.at(-1)?.date ?? startDate,
                      startTime: null,
                      category: rs.at(-1)?.category ?? '',
                      title: '',
                      estimatedMinutes: 60,
                      priority: 'medium',
                    },
                  ])
                }
              >
                행 추가
              </button>
              <button type="button" className="btn btn-primary" onClick={apply}>
                캘린더에 넣기
              </button>
            </div>
          </>
        ) : (
          <div className={styles.empty}>
            {applied !== null ? (
              <p>
                할 일 {applied}개를 캘린더에 넣었어요.{' '}
                <Link href="/calendar" className={styles.link}>
                  캘린더에서 보기
                </Link>
              </p>
            ) : (
              <p>
                상담을 마치고 <strong>계획 만들기</strong>를 누르면 여기에 시트가 생겨요. 셀을 눌러 바로 고친 뒤 캘린더에
                넣으면 돼요.
              </p>
            )}
          </div>
        )}
        {error && <p className="error-text">{error}</p>}
      </section>
    </div>
  );
}
