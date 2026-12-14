import { UNCATEGORIZED, type Category, type CategoryColor } from '@rungji/shared';

export const COLOR_LABEL: Record<CategoryColor, string> = {
  caramel: '누룽지',
  mugwort: '쑥',
  sky: '하늘',
  redbean: '팥',
  butter: '버터',
  plum: '오디',
  stone: '돌',
};

export const colorVar = (color: CategoryColor | null | undefined) =>
  color ? `var(--cat-${color})` : 'var(--cat-none)';

export function categoryLookup(categories: Category[] | undefined) {
  const map = new Map((categories ?? []).map((c) => [c.id, c]));
  return {
    get: (id: string | null | undefined) => (id ? map.get(id) : undefined),
    name: (id: string | null | undefined) =>
      id && id !== UNCATEGORIZED ? (map.get(id)?.name ?? '삭제된 과목') : '미분류',
    color: (id: string | null | undefined) =>
      id && id !== UNCATEGORIZED ? colorVar(map.get(id)?.color) : 'var(--cat-none)',
  };
}
