'use client';

import styles from './MinutesInput.module.css';

/** 분 단위 숫자 입력. 화살표 버튼 없이 숫자 뒤에 '분'을 붙여 보여 준다. */
export function MinutesInput({
  value,
  onChange,
  ariaLabel = '예상 시간(분)',
  className,
}: {
  value: number;
  onChange: (v: number) => void;
  ariaLabel?: string;
  className?: string;
}) {
  return (
    <label className={`${styles.wrap} ${className ?? ''}`}>
      <input
        className={`${styles.input} num`}
        type="number"
        inputMode="numeric"
        min={5}
        max={720}
        step={5}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label={ariaLabel}
      />
      <span className={styles.unit}>분</span>
    </label>
  );
}
