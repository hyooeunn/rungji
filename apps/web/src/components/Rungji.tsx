import { useId } from 'react';
import styles from './Rungji.module.css';

/**
 * 마스코트 누룽지 — 한쪽 귀만 접힌 시골 누렁이.
 * 상황에 따라 표정을 바꿔 앱의 상태를 알려 준다.
 */
export type RungjiMood =
  | 'idle' // 기본
  | 'focus' // 타이머 측정 중
  | 'happy' // 할 일 완료
  | 'thinking' // AI가 생각하는 중
  | 'sleepy' // 밤 회고 시간
  | 'wink' // 인증 성공
  | 'wave'; // 인사

export const RUNGJI_LINES: Record<RungjiMood, string> = {
  idle: '오늘은 뭐부터 할까요?',
  focus: '옆에서 기다릴게요',
  happy: '해냈다! 멍!',
  thinking: '음… 생각 중이에요',
  sleepy: '하암, 오늘 하루 돌아볼까요?',
  wink: '인증 완료!',
  wave: '왔어요? 반가워요',
};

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
  const uid = useId().replace(/:/g, '');
  const fur = `fur-${uid}`;

  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      className={`${styles.root} ${styles[mood]} ${className ?? ''}`}
      role="img"
      aria-label={title ?? `누룽지: ${RUNGJI_LINES[mood]}`}
    >
      <defs>
        {/* 봉제 인형처럼 보송한 결 */}
        <filter id={fur} x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="2" seed="7" result="n" />
          <feColorMatrix
            in="n"
            type="matrix"
            values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.22 0"
            result="grain"
          />
          <feComposite in="grain" in2="SourceGraphic" operator="in" result="g" />
          <feMerge>
            <feMergeNode in="SourceGraphic" />
            <feMergeNode in="g" />
          </feMerge>
        </filter>
      </defs>

      <g className={styles.head}>
        <g filter={`url(#${fur})`}>
          {/* 선 귀 */}
          <path d="M27 50 C22 34 22 18 27 11 C33 13 45 27 50 38 Z" fill="var(--rj-fur-deep)" />
          <path d="M31 44 C28 33 28 24 30 19 C34 23 40 30 43 37 Z" fill="var(--rj-fur)" />
          {/* 접힌 귀 */}
          <path
            className={styles.flop}
            d="M72 36 C82 22 96 17 104 22 C109 30 106 44 98 54 C93 48 84 41 72 36 Z"
            fill="var(--rj-fur-deep)"
          />
          {/* 얼굴 */}
          <ellipse cx="60" cy="66" rx="41" ry="37" fill="var(--rj-fur)" />
          {/* 흰 주둥이와 턱 */}
          <path d="M38 84 C38 72 48 68 60 68 C72 68 82 72 82 84 C82 96 72 101 60 101 C48 101 38 96 38 84 Z" fill="var(--rj-cream)" />
        </g>

        {/* 눈썹 점 */}
        <circle cx="45" cy="49" r="3.2" fill="var(--rj-cream)" />
        <circle cx="75" cy="49" r="3.2" fill="var(--rj-cream)" />

        {/* 볼 */}
        <ellipse cx="34" cy="76" rx="6" ry="3.5" fill="var(--rj-blush)" />
        <ellipse cx="86" cy="76" rx="6" ry="3.5" fill="var(--rj-blush)" />

        <Eyes mood={mood} />

        {/* 코 */}
        <path d="M53.5 73 C56 70.5 64 70.5 66.5 73 C66 77.5 62.5 80 60 80 C57.5 80 54 77.5 53.5 73 Z" fill="var(--rj-ink)" />
        <ellipse cx="57.5" cy="73" rx="2" ry="1" fill="var(--rj-cream)" opacity="0.5" />

        <Mouth mood={mood} />
      </g>

      {mood === 'wave' && (
        <g className={styles.paw}>
          <ellipse cx="99" cy="96" rx="12" ry="14" fill="var(--rj-fur)" />
          <ellipse cx="99" cy="99" rx="6" ry="5" fill="var(--rj-fur-deep)" opacity="0.55" />
          <circle cx="92.5" cy="89" r="2.2" fill="var(--rj-fur-deep)" opacity="0.55" />
          <circle cx="99" cy="86.5" r="2.2" fill="var(--rj-fur-deep)" opacity="0.55" />
          <circle cx="105.5" cy="89" r="2.2" fill="var(--rj-fur-deep)" opacity="0.55" />
        </g>
      )}
    </svg>
  );
}

function Eyes({ mood }: { mood: RungjiMood }) {
  const ink = 'var(--rj-ink)';
  const arc = (cx: number) => (
    <path d={`M${cx - 5} 63 Q${cx} 56.5 ${cx + 5} 63`} stroke={ink} strokeWidth="2.6" fill="none" strokeLinecap="round" />
  );
  const closed = (cx: number) => (
    <path d={`M${cx - 5} 60 Q${cx} 65.5 ${cx + 5} 60`} stroke={ink} strokeWidth="2.4" fill="none" strokeLinecap="round" />
  );
  const dot = (cx: number, cy = 61) => (
    <g className="eye">
      <ellipse cx={cx} cy={cy} rx="4.2" ry="4.6" fill={ink} />
      <circle cx={cx + 1.4} cy={cy - 1.6} r="1.3" fill="var(--rj-cream)" />
    </g>
  );

  switch (mood) {
    case 'happy':
      return (
        <>
          {arc(45)}
          {arc(75)}
        </>
      );
    case 'sleepy':
      return (
        <>
          {closed(45)}
          {closed(75)}
        </>
      );
    case 'focus':
      return (
        <>
          <path d="M40 61 H50" stroke={ink} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M70 61 H80" stroke={ink} strokeWidth="2.6" strokeLinecap="round" />
        </>
      );
    case 'wink':
      return (
        <>
          {dot(45)}
          {arc(75)}
        </>
      );
    case 'thinking':
      return (
        <>
          {dot(46, 58)}
          {dot(76, 58)}
        </>
      );
    default:
      return (
        <>
          {dot(45)}
          {dot(75)}
        </>
      );
  }
}

function Mouth({ mood }: { mood: RungjiMood }) {
  const ink = 'var(--rj-ink)';
  const w = (
    <path
      d="M60 80 V83 M60 83 Q56.5 87.5 52.5 84.5 M60 83 Q63.5 87.5 67.5 84.5"
      stroke={ink}
      strokeWidth="2"
      fill="none"
      strokeLinecap="round"
    />
  );

  switch (mood) {
    case 'happy':
      return (
        <>
          <path d="M51 84 Q60 99 69 84 Z" fill={ink} />
          <path d="M55 88 Q60 99 65 88 Q60 86 55 88 Z" fill="var(--rj-tongue)" />
        </>
      );
    case 'wink':
      return (
        <>
          {w}
          <path d="M57 85.5 Q60 93 63 85.5 Z" fill="var(--rj-tongue)" />
        </>
      );
    case 'sleepy':
      return <ellipse cx="60" cy="88" rx="4.5" ry="5.5" fill={ink} />;
    case 'thinking':
      return <ellipse cx="62" cy="87" rx="2.6" ry="2.2" fill={ink} />;
    case 'focus':
      return <path d="M56 85 Q60 87 64 85" stroke={ink} strokeWidth="2" fill="none" strokeLinecap="round" />;
    default:
      return w;
  }
}
