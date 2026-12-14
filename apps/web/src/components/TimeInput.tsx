'use client';

import { useState, type KeyboardEvent } from 'react';
import { normalizeTime } from '@/lib/time-input';

/**
 * 시간 입력. 브라우저 기본 시간 칸(--:-- 오전/오후)이 아니라
 * "19", "730", "19:30"처럼 적으면 HH:mm으로 맞춘다. 비우면 시간 미정.
 * 바깥 값이 바뀌어도 다시 그리려면 key로 다시 마운트한다.
 */
export function TimeInput({
  value,
  onCommit,
  className,
  placeholder = '시간 미정',
  onKeyDown,
  ...rest
}: {
  value: string | null;
  onCommit: (v: string | null) => void;
  className?: string;
  placeholder?: string;
  onKeyDown?: (e: KeyboardEvent<HTMLInputElement>) => void;
} & Record<`data-${string}`, string | number | undefined>) {
  const [text, setText] = useState(value ?? '');
  const [invalid, setInvalid] = useState(false);

  const commit = () => {
    const v = normalizeTime(text);
    if (v === undefined) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    setText(v ?? '');
    if (v !== value) onCommit(v);
  };

  return (
    <input
      {...rest}
      className={`${className ?? ''} num`}
      inputMode="numeric"
      autoComplete="off"
      placeholder={placeholder}
      value={text}
      data-invalid={invalid ? '' : undefined}
      title={invalid ? '시간은 19:30처럼 적어 주세요' : '19:30, 1930, 19 처럼 적어도 돼요'}
      aria-label="시작 시각"
      aria-invalid={invalid}
      onChange={(e) => {
        setText(e.target.value);
        if (invalid) setInvalid(false);
      }}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') commit();
        onKeyDown?.(e);
      }}
    />
  );
}
