'use client';

import { categoryColors, type Category, type CategoryColor } from '@rungji/shared';
import { useState, type FormEvent } from 'react';
import { api } from '@/lib/api';
import { COLOR_LABEL, colorVar } from '@/lib/category';
import { refreshMatcher, useCategories, useSWRConfig } from '@/lib/hooks';
import styles from './page.module.css';

export default function CategoriesPage() {
  const { data: categories } = useCategories();
  const { mutate } = useSWRConfig();
  const [error, setError] = useState<string | null>(null);

  const run = async (fn: () => Promise<unknown>) => {
    setError(null);
    try {
      await fn();
      await mutate(refreshMatcher('/categories', '/sessions/summary'));
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const update = (c: Category, patch: Partial<Category>) =>
    run(() => api(`/categories/${c.id}`, { method: 'PATCH', json: patch }));
  const remove = (c: Category) => {
    if (!confirm(`'${c.name}' 과목을 지울까요? 이 과목의 할 일과 기록은 미분류로 남아요.`)) return;
    void run(() => api(`/categories/${c.id}`, { method: 'DELETE' }));
  };

  const parents = (categories ?? []).filter((c) => !c.parentId);
  const ordered = parents.flatMap((p) => [p, ...(categories ?? []).filter((c) => c.parentId === p.id)]);

  return (
    <div className={styles.page}>
      <header>
        <h1 className={styles.title}>과목</h1>
        <p className="panel-sub">과목 아래에 단원을 둘 수 있어요. 주간 목표를 정하면 오늘 화면에서 채워 가는 걸 볼 수 있어요.</p>
      </header>

      <section className="panel">
        <div className={styles.tableHead}>
          <span>이름</span>
          <span>색</span>
          <span>상위 과목</span>
          <span>주간 목표</span>
          <span />
        </div>
        <ul className={styles.list}>
          {ordered.map((c) => (
            <CategoryRow
              key={c.id}
              category={c}
              parents={parents.filter((p) => p.id !== c.id)}
              hasChildren={(categories ?? []).some((x) => x.parentId === c.id)}
              onUpdate={(patch) => update(c, patch)}
              onRemove={() => remove(c)}
            />
          ))}
        </ul>
        <AddCategory parents={parents} onAdd={(body) => run(() => api('/categories', { method: 'POST', json: body }))} />
        {error && <p className="error-text">{error}</p>}
      </section>
    </div>
  );
}

function CategoryRow({
  category: c,
  parents,
  hasChildren,
  onUpdate,
  onRemove,
}: {
  category: Category;
  parents: Category[];
  hasChildren: boolean;
  onUpdate: (patch: Partial<Category>) => void;
  onRemove: () => void;
}) {
  const [name, setName] = useState(c.name);
  const [goal, setGoal] = useState(c.weeklyGoalMinutes ? String(c.weeklyGoalMinutes / 60) : '');

  return (
    <li className={styles.row} data-child={c.parentId ? '' : undefined}>
      <div className={styles.nameCell}>
        <span className="dot" style={{ background: colorVar(c.color) }} />
        <input
          className="input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => name.trim() && name !== c.name && onUpdate({ name: name.trim() })}
          aria-label="과목 이름"
        />
      </div>
      <ColorPicker value={c.color} onChange={(color) => onUpdate({ color })} />
      <select
        className="input"
        value={c.parentId ?? ''}
        disabled={hasChildren}
        title={hasChildren ? '단원이 있는 과목은 다른 과목 아래로 옮길 수 없어요' : undefined}
        onChange={(e) => onUpdate({ parentId: e.target.value || null })}
        aria-label="상위 과목"
      >
        <option value="">없음</option>
        {parents.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>
      <label className={styles.goal}>
        <input
          className="input num"
          type="number"
          min={0}
          max={168}
          step={0.5}
          value={goal}
          placeholder="없음"
          onChange={(e) => setGoal(e.target.value)}
          onBlur={() => {
            const minutes = goal ? Math.round(Number(goal) * 60) : null;
            if (minutes !== c.weeklyGoalMinutes) onUpdate({ weeklyGoalMinutes: minutes });
          }}
          aria-label="주간 목표 시간"
        />
        <span>시간</span>
      </label>
      <button type="button" className="btn btn-ghost btn-sm" onClick={onRemove}>
        삭제
      </button>
    </li>
  );
}

function ColorPicker({ value, onChange }: { value: CategoryColor; onChange: (c: CategoryColor) => void }) {
  return (
    <div className={styles.colors} role="radiogroup" aria-label="색">
      {categoryColors.map((color) => (
        <button
          key={color}
          type="button"
          role="radio"
          aria-checked={value === color}
          aria-label={COLOR_LABEL[color]}
          title={COLOR_LABEL[color]}
          className={styles.swatch}
          style={{ background: colorVar(color) }}
          onClick={() => onChange(color)}
        />
      ))}
    </div>
  );
}

function AddCategory({
  parents,
  onAdd,
}: {
  parents: Category[];
  onAdd: (body: { name: string; color: CategoryColor; parentId: string | null }) => Promise<void>;
}) {
  const [name, setName] = useState('');
  const [color, setColor] = useState<CategoryColor>('mugwort');
  const [parentId, setParentId] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await onAdd({ name: name.trim(), color, parentId: parentId || null });
    setName('');
  };

  return (
    <form className={styles.add} onSubmit={submit}>
      <input
        className="input"
        placeholder="새 과목이나 단원 (예: 한국사, 미적분)"
        value={name}
        onChange={(e) => setName(e.target.value)}
        aria-label="새 과목 이름"
      />
      <ColorPicker value={color} onChange={setColor} />
      <select className="input" value={parentId} onChange={(e) => setParentId(e.target.value)} aria-label="상위 과목">
        <option value="">상위 과목 없음</option>
        {parents.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}의 단원
          </option>
        ))}
      </select>
      <button type="submit" className="btn btn-primary" disabled={!name.trim()}>
        과목 추가
      </button>
    </form>
  );
}
