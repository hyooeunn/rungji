import { weekdayOf } from '@rungji/shared';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

export const weekdayLabel = (dateKey: string) => WEEKDAYS[weekdayOf(dateKey)];

/** "12월 14일 월요일" */
export function longDate(dateKey: string): string {
  const [, m, d] = dateKey.split('-').map(Number);
  return `${m}월 ${d}일 ${weekdayLabel(dateKey)}요일`;
}

/** "12.14 (월)" */
export function shortDate(dateKey: string): string {
  const [, m, d] = dateKey.split('-').map(Number);
  return `${m}.${d} (${weekdayLabel(dateKey)})`;
}
