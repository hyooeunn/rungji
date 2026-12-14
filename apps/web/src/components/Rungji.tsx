import Image from 'next/image';
import nurungji from '../../public/rungji/nurungji.png';
import { RUNGJI_LINES, type RungjiMood } from './rungji-lines';
import styles from './Rungji.module.css';

export type { RungjiMood };

/**
 * 마스코트 누룽지 — 효은 님이 크레용으로 그린 그림.
 * 표정 그림이 하나라서, 상황은 몸짓(움직임)과 옆에 끄적인 표시로 알려 준다.
 * 표정별 그림이 생기면 public/rungji/에 넣고 여기서 mood마다 그림을 바꾸면 된다.
 */
export function Rungji({
  mood = 'idle',
  size = 96,
  className,
  title,
}: {
  mood?: RungjiMood;
  size?: number;
  className?: string;
  title?: string;
}) {
  return (
    <span
      className={`${styles.root} ${styles[mood]} ${className ?? ''}`}
      style={{ width: size, height: size }}
      role="img"
      aria-label={title ?? `누룽지: ${RUNGJI_LINES[mood]}`}
    >
      <Image src={nurungji} alt="" width={size} height={size} className={styles.body} priority={size >= 80} />
      {size >= 48 && <Mark mood={mood} />}
    </span>
  );
}

/** 머리 옆에 크레용으로 끄적인 표시 */
function Mark({ mood }: { mood: RungjiMood }) {
  const stroke = {
    fill: 'none',
    stroke: 'var(--ink)',
    strokeWidth: 3.2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };

  switch (mood) {
    case 'focus':
      // 집중할 때 머리 위에 연필 끄적임
      return (
        <svg className={`${styles.mark} ${styles.markTop}`} viewBox="0 0 40 24" aria-hidden="true">
          <path {...stroke} d="M4 18 C8 10 12 10 14 15 C16 20 20 19 22 12 C24 6 30 6 34 12" />
        </svg>
      );
    case 'happy':
      return (
        <svg className={styles.mark} viewBox="0 0 40 40" aria-hidden="true">
          <path {...stroke} d="M14 6 V16 M9 11 H19" />
          <path {...stroke} d="M29 18 V25 M25.5 21.5 H32.5" strokeWidth={2.2} />
          <path {...stroke} d="M8 28 l2 2" strokeWidth={2.2} />
        </svg>
      );
    case 'thinking':
      return (
        <svg className={styles.mark} viewBox="0 0 40 40" aria-hidden="true">
          <path {...stroke} d="M13 12 C13 5 26 4 26 11 C26 16 19 16 19 22" />
          <path {...stroke} d="M19 29 v0.5" strokeWidth={3.4} />
        </svg>
      );
    case 'sleepy':
      return (
        <svg className={`${styles.mark} ${styles.zz}`} viewBox="0 0 40 40" aria-hidden="true">
          <path {...stroke} d="M20 6 H31 L20 17 H31" />
          <path {...stroke} d="M8 20 H15 L8 27 H15" strokeWidth={2.2} />
        </svg>
      );
    case 'wink':
      return (
        <svg className={styles.mark} viewBox="0 0 40 40" aria-hidden="true">
          <path
            d="M20 30 C9 22 7 15 11 11 C14.5 8 18.5 10 20 13.5 C21.5 10 25.5 8 29 11 C33 15 31 22 20 30 Z"
            fill="var(--blush)"
            stroke="var(--ink)"
            strokeWidth={2.4}
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'wave':
      return (
        <svg className={`${styles.mark} ${styles.markLeft}`} viewBox="0 0 40 40" aria-hidden="true">
          <path {...stroke} d="M30 10 C24 14 24 22 30 26" />
          <path {...stroke} d="M20 6 C12 12 12 24 20 30" strokeWidth={2.2} />
        </svg>
      );
    default:
      return null;
  }
}
