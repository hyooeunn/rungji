'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { applyTheme, readThemePref, saveThemePref, subscribeThemePref, type ThemePref } from '@/lib/theme';

const NEXT: Record<ThemePref, ThemePref> = { system: 'light', light: 'dark', dark: 'system' };
const LABEL: Record<ThemePref, string> = { system: '시스템 따라가기', light: '라이트 모드', dark: '다크 모드' };

/** 화면 테마 바꾸기: 시스템 → 라이트 → 다크 */
export function ThemeToggle() {
  const pref = useSyncExternalStore(subscribeThemePref, readThemePref, () => 'system' as ThemePref);

  // 시스템을 따라갈 때는 운영체제 설정이 바뀌면 바로 반영
  useEffect(() => {
    if (pref !== 'system') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => applyTheme('system');
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [pref]);

  return (
    <button
      type="button"
      className="btn btn-ghost btn-sm"
      onClick={() => saveThemePref(NEXT[pref])}
      title={`지금: ${LABEL[pref]} — 눌러서 ${LABEL[NEXT[pref]]}로`}
      aria-label={`화면 테마: ${LABEL[pref]}. 눌러서 ${LABEL[NEXT[pref]]}로 바꾸기`}
    >
      <ThemeIcon pref={pref} />
      <span className="theme-label">{LABEL[pref]}</span>
    </button>
  );
}

function ThemeIcon({ pref }: { pref: ThemePref }) {
  const common = {
    width: 16,
    height: 16,
    viewBox: '0 0 20 20',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  };
  if (pref === 'light') {
    return (
      <svg {...common}>
        <circle cx="10" cy="10" r="3.6" />
        <path d="M10 2.5v2M10 15.5v2M2.5 10h2M15.5 10h2M4.7 4.7l1.4 1.4M13.9 13.9l1.4 1.4M4.7 15.3l1.4-1.4M13.9 6.1l1.4-1.4" />
      </svg>
    );
  }
  if (pref === 'dark') {
    return (
      <svg {...common}>
        <path d="M15.5 12.6A6.5 6.5 0 0 1 7.4 4.5a6.5 6.5 0 1 0 8.1 8.1Z" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <circle cx="10" cy="10" r="6.5" />
      <path d="M10 3.5v13" />
      <path d="M10 3.5a6.5 6.5 0 0 1 0 13Z" fill="currentColor" stroke="none" />
    </svg>
  );
}
