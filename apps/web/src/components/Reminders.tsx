'use client';

import { timeToMinutes, toDateKey } from '@rungji/shared';
import { useEffect, useRef, useState } from 'react';
import { useActiveSession, useReflection, useTasks, useToday } from '@/lib/hooks';

const STORAGE_KEY = 'rungji:reminders';
const REFLECTION_HOUR = 22;
const LONG_SESSION_MS = 3 * 60 * 60 * 1000;

function readEnabled() {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'on';
  } catch {
    return false;
  }
}

/**
 * 브라우저 알림. 탭이 열려 있는 동안 동작한다.
 * - 할 일 시작 10분 전
 * - 밤 10시, 회고를 아직 안 썼으면
 * - 타이머를 3시간 넘게 켜 두었으면
 * 탭이 닫혀 있어도 오는 웹 푸시는 서버 쪽 작업이 필요해서 다음 단계로 남겨 둔다.
 */
export function Reminders() {
  const [enabled, setEnabled] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>('default');
  const today = useToday();
  const { data: tasks } = useTasks(today);
  const { data: reflection } = useReflection(today);
  const { data: active } = useActiveSession();
  const sent = useRef(new Set<string>());

  useEffect(() => {
    // 브라우저 저장소는 서버 렌더링 때 없어서 마운트 뒤에 읽는다
    // oxlint-disable-next-line react/set-state-in-effect
    setEnabled(readEnabled());
    setPermission(typeof Notification === 'undefined' ? 'unsupported' : Notification.permission);
  }, []);

  useEffect(() => {
    if (!enabled || permission !== 'granted') return;

    const notify = (key: string, title: string, body: string) => {
      if (sent.current.has(key)) return;
      sent.current.add(key);
      new Notification(title, { body, tag: key, icon: '/rungji/nurungji.png' });
    };

    const check = () => {
      const now = new Date();
      const nowMin = (now.getUTCHours() + 9) % 24 * 60 + now.getUTCMinutes();
      const date = toDateKey(now);

      for (const t of tasks ?? []) {
        if (!t.startTime || t.status !== 'todo' || t.date !== date) continue;
        const left = timeToMinutes(t.startTime) - nowMin;
        if (left > 0 && left <= 10) notify(`task:${t.id}`, `${left}분 뒤에 시작해요`, t.title);
      }

      const r = reflection;
      if (nowMin >= REFLECTION_HOUR * 60 && r && !r.good && !r.regret && !r.tomorrow) {
        notify(`reflection:${date}`, '오늘 하루 돌아볼까요?', '누룽지가 기록을 모아서 회고 초안을 써 둘게요.');
      }

      const s = active?.session;
      if (s && now.getTime() - new Date(s.startedAt).getTime() > LONG_SESSION_MS) {
        notify(`long:${s.id}`, '타이머가 3시간째 켜져 있어요', '공부를 마쳤다면 타이머를 멈춰 주세요.');
      }
    };

    check();
    const id = setInterval(check, 30_000);
    return () => clearInterval(id);
  }, [enabled, permission, tasks, reflection, active]);

  if (permission === 'unsupported') return null;

  const toggle = async () => {
    let p = permission;
    if (!enabled && p === 'default') {
      p = await Notification.requestPermission();
      setPermission(p);
    }
    const next = !enabled && p === 'granted';
    setEnabled(next);
    try {
      localStorage.setItem(STORAGE_KEY, next ? 'on' : 'off');
    } catch {
      /* 저장할 수 없는 환경이면 이번 탭에서만 켠다 */
    }
  };

  return (
    <button
      type="button"
      className="btn btn-ghost btn-sm"
      onClick={toggle}
      disabled={permission === 'denied'}
      title={permission === 'denied' ? '브라우저 설정에서 이 사이트의 알림을 허용해 주세요' : undefined}
    >
      {permission === 'denied' ? '알림이 차단됨' : enabled ? '알림 켜짐' : '알림 켜기'}
    </button>
  );
}
