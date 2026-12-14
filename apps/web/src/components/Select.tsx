'use client';

import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import styles from './Select.module.css';

export interface SelectOption<V extends string | number> {
  value: V;
  label: string;
  /** 앞에 붙는 색 점 (과목 색 등) */
  color?: string;
}

/**
 * 브라우저 기본 드롭다운 대신 쓰는 선택 상자.
 * 운영체제마다 다른 파란 강조색이 뜨지 않고, 테마 색과 Pretendard로 보인다.
 */
export function Select<V extends string | number>({
  value,
  options,
  onChange,
  placeholder = '선택',
  emptyText,
  ariaLabel,
  variant = 'field',
  disabled,
  title,
  className,
}: {
  value: V;
  options: SelectOption<V>[];
  onChange: (value: V) => void;
  placeholder?: string;
  /** 고를 수 있는 항목이 없을 때 목록에 보이는 안내 */
  emptyText?: string;
  ariaLabel: string;
  /** field: 일반 입력 칸, cell: 표 안의 칸 */
  variant?: 'field' | 'cell';
  disabled?: boolean;
  title?: string;
  className?: string;
}) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [pos, setPos] = useState<{ left: number; top: number; width: number; up: boolean } | null>(null);

  const selected = options.find((o) => o.value === value);

  const place = () => {
    const r = trigger.current?.getBoundingClientRect();
    if (!r) return;
    const height = Math.min(280, Math.max(1, options.length) * 34 + 10);
    const up = r.bottom + height + 8 > window.innerHeight && r.top > height + 8;
    setPos({ left: r.left, top: up ? r.top - 4 : r.bottom + 4, width: Math.max(r.width, 140), up });
  };

  const openList = () => {
    if (disabled) return;
    place();
    setActive(Math.max(0, options.findIndex((o) => o.value === value)));
    setOpen(true);
  };

  const close = (focusTrigger = true) => {
    setOpen(false);
    if (focusTrigger) trigger.current?.focus();
  };

  const choose = (i: number) => {
    const o = options[i];
    if (o) onChange(o.value);
    close();
  };

  // 열리면 목록으로 포커스를 옮기고, 바깥을 누르거나 화면이 움직이면 닫는다
  useLayoutEffect(() => {
    if (open) list.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!list.current?.contains(t) && !trigger.current?.contains(t)) close(false);
    };
    const onMove = (e: Event) => {
      if (e.target instanceof Node && list.current?.contains(e.target)) return;
      close(false);
    };
    document.addEventListener('mousedown', onDown);
    window.addEventListener('scroll', onMove, true);
    window.addEventListener('resize', onMove);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('scroll', onMove, true);
      window.removeEventListener('resize', onMove);
    };
  }, [open]);

  useEffect(() => {
    if (open) list.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [open, active]);

  const onTriggerKey = (e: KeyboardEvent) => {
    if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
      e.preventDefault();
      openList();
    }
  };

  const onListKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((a) => Math.min(options.length - 1, a + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === 'Home') {
      e.preventDefault();
      setActive(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      setActive(options.length - 1);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      choose(active);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      close();
    } else if (e.key === 'Tab') {
      close(false);
    }
  };

  return (
    <>
      <button
        ref={trigger}
        type="button"
        className={`${styles.trigger} ${variant === 'cell' ? styles.cell : styles.field} ${className ?? ''}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? `${id}-list` : undefined}
        aria-label={ariaLabel}
        disabled={disabled}
        title={title}
        data-open={open ? '' : undefined}
        onClick={() => (open ? close() : openList())}
        onKeyDown={onTriggerKey}
      >
        {selected?.color && <span className="dot" style={{ background: selected.color }} />}
        <span className={styles.value} data-placeholder={selected ? undefined : ''}>
          {selected?.label ?? placeholder}
        </span>
        <svg className={styles.chevron} viewBox="0 0 12 12" aria-hidden="true">
          <path d="M3 4.5 6 7.5 9 4.5" />
        </svg>
      </button>

      {open &&
        pos &&
        createPortal(
          <ul
            ref={list}
            id={`${id}-list`}
            role="listbox"
            aria-label={ariaLabel}
            aria-activedescendant={options.length ? `${id}-${active}` : undefined}
            tabIndex={-1}
            className={styles.list}
            data-up={pos.up ? '' : undefined}
            style={{ left: pos.left, top: pos.top, minWidth: pos.width }}
            onKeyDown={onListKey}
          >
            {options.length === 0 && <li className={styles.empty}>{emptyText ?? '고를 수 있는 항목이 없어요'}</li>}
            {options.map((o, i) => (
              <li
                key={String(o.value)}
                id={`${id}-${i}`}
                role="option"
                aria-selected={o.value === value}
                data-index={i}
                data-active={i === active ? '' : undefined}
                className={styles.option}
                onMouseEnter={() => setActive(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(i)}
              >
                {o.color && <span className="dot" style={{ background: o.color }} />}
                <span className={styles.label}>{o.label}</span>
                {o.value === value && (
                  <svg className={styles.check} viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M3.5 8.5 6.5 11.5 12.5 4.5" />
                  </svg>
                )}
              </li>
            ))}
          </ul>,
          document.body,
        )}
    </>
  );
}
