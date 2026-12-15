export type ThemePref = 'system' | 'light' | 'dark';

export const THEME_KEY = 'rungji:theme';
const CHANGE_EVENT = 'rungji:theme-change';

export function readThemePref(): ThemePref {
  try {
    const v = localStorage.getItem(THEME_KEY);
    return v === 'light' || v === 'dark' ? v : 'system';
  } catch {
    return 'system';
  }
}

export function resolveTheme(pref: ThemePref): 'light' | 'dark' {
  if (pref !== 'system') return pref;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function applyTheme(pref: ThemePref) {
  document.documentElement.dataset.theme = resolveTheme(pref);
}

export function saveThemePref(pref: ThemePref) {
  try {
    localStorage.setItem(THEME_KEY, pref);
  } catch {
    /* 저장할 수 없는 환경이면 이번 탭에서만 바뀐다 */
  }
  applyTheme(pref);
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function subscribeThemePref(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

/**
 * 첫 화면이 그려지기 전에 테마를 붙이는 스크립트.
 * 이게 없으면 다크 모드 사용자가 새로고침할 때 하얀 화면이 번쩍인다.
 */
export const themeBootScript = `(function(){try{var p=localStorage.getItem('${THEME_KEY}');var d=p==='dark'||(p!=='light'&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.dataset.theme=d?'dark':'light';}catch(e){document.documentElement.dataset.theme='light';}})();`;
