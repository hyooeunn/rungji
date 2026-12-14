/** "19", "730", "19:5" 같은 입력을 "19:00", "07:30", "19:05"로 맞춘다. 비우면 null(시간 미정), 잘못된 값은 undefined. */
export function normalizeTime(raw: string): string | null | undefined {
  const t = raw.trim();
  if (!t) return null;
  let h: number;
  let m: number;
  const colon = t.match(/^(\d{1,2}):(\d{1,2})$/);
  if (colon) {
    h = Number(colon[1]);
    m = Number(colon[2]);
  } else if (/^\d{1,4}$/.test(t)) {
    // 7 → 07:00, 19 → 19:00, 730 → 07:30, 1930 → 19:30
    const hLen = t.length <= 2 ? t.length : t.length - 2;
    h = Number(t.slice(0, hLen));
    m = Number(t.slice(hLen) || 0);
  } else {
    return undefined;
  }
  if (h > 23 || m > 59) return undefined;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
