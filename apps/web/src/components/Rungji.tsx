import { useId } from 'react';
import { RUNGJI_LINES, type RungjiMood } from './rungji-lines';
import styles from './Rungji.module.css';

export type { RungjiMood };

/**
 * 머리와 선 귀가 한 번에 이어지는 실루엣.
 * 도형을 겹치지 않고 하나의 곡선으로 그려야 봉제 인형처럼 매끈하게 보인다.
 */
const HEAD =
  'M22 54 C20 46 18 38 21 31 C23 25.5 29 25 33 28.5 C38 33 42 37 45 40 ' +
  'C51 37.5 69 37 76 39 C95 43 109 57 109 75 C109 94 88 104 60 104 ' +
  'C32 104 11 94 11 75 C11 64 15 58 22 54 Z';

/** 접혀서 머리 옆으로 늘어진 귀 */
const FLOP =
  'M70 39 C76 32 89 30 98 33.5 C104.5 36 107 43 106.5 51 C106 57 104 62 101.5 63 ' +
  'C99 64 97.5 61 96 57 C93.5 51 88 46 80 43.5 C75 42 71.5 41 70 39 Z';

/** 주둥이에서 이마까지 이어지는 크림색 무늬 */
const BLAZE =
  'M60 40 C62 40 63 46 63.5 52 C64 58 66 63 71 66 C80 67.5 85 73.5 84 81 ' +
  'C83 89.5 73 95.5 60 95.5 C47 95.5 37 89.5 36 81 C35 73.5 40 67.5 49 66 ' +
  'C54 63 56 58 56.5 52 C57 46 58 40 60 40 Z';

/** 마스코트 누룽지 — 한쪽 귀만 접힌 시골 누렁이. 상황에 따라 표정을 바꿔 앱의 상태를 알려 준다. */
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
  const id = useId().replace(/:/g, '');
  const ref = (name: string) => `url(#${name}-${id})`;
  // 작게 그릴 때는 털 결과 번짐을 줄여서 뭉개지지 않게
  const small = size < 48;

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
        <radialGradient id={`shade-${id}`} cx="46%" cy="38%" r="68%">
          <stop offset="0" stopColor="var(--rj-fur-light)" />
          <stop offset="0.62" stopColor="var(--rj-fur)" />
          <stop offset="1" stopColor="var(--rj-fur-edge)" />
        </radialGradient>
        <radialGradient id={`flop-${id}`} cx="40%" cy="30%" r="80%">
          <stop offset="0" stopColor="var(--rj-fur)" />
          <stop offset="1" stopColor="var(--rj-fur-deep)" />
        </radialGradient>
        <clipPath id={`head-${id}`}>
          <path d={HEAD} />
        </clipPath>
        <filter id={`soft-${id}`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation={small ? 0.8 : 1.6} />
        </filter>
        <filter id={`blur-${id}`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2.2" />
        </filter>
        {/* 봉제 인형처럼 보송한 결 */}
        <filter id={`fur-${id}`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="2" seed="4" result="n" />
          <feColorMatrix
            in="n"
            type="matrix"
            values="0 0 0 0 0.35  0 0 0 0 0.2  0 0 0 0 0.08  0 0 0 0.16 0"
          />
        </filter>
      </defs>

      <g className={styles.head}>
        {/* 머리 + 선 귀 */}
        <path d={HEAD} fill={ref('shade')} />
        {/* 선 귀 안쪽 */}
        <path
          d="M25 49 C24 42 24 36 26 32 C27.5 29.5 30.5 29.5 32.5 31.5 C35.5 34.5 38 37.5 39.5 40 C34 42 28.5 45 25 49 Z"
          fill="var(--rj-ear-inner)"
          filter={small ? undefined : ref('soft')}
          opacity="0.9"
        />

        <g clipPath={ref('head')}>
          {/* 정수리 털 */}
          <path
            d="M55 37.5 C55.5 32 60 29.5 63 31.5 C60.5 32 59.6 34 60.4 36.5 Z"
            fill="var(--rj-fur-deep)"
            opacity="0.55"
          />
          {/* 주둥이·이마 무늬 — 가장자리를 번지게 해서 털처럼 */}
          <path d={BLAZE} fill="var(--rj-cream)" filter={ref('soft')} />
          {/* 눈썹 점 */}
          <circle cx="41" cy="55" r="3" fill="var(--rj-cream)" filter={small ? undefined : ref('soft')} />
          <circle cx="79" cy="55" r="3" fill="var(--rj-cream)" filter={small ? undefined : ref('soft')} />
          {/* 접힌 귀가 머리에 드리우는 그림자 */}
          <ellipse cx="96" cy="54" rx="9" ry="10" fill="var(--rj-fur-edge)" opacity="0.55" filter={ref('blur')} />
          {!small && <rect x="0" y="0" width="120" height="120" filter={ref('fur')} />}
        </g>

        {/* 접힌 귀 */}
        <path className={styles.flop} d={FLOP} fill={ref('flop')} />

        {/* 볼 */}
        <ellipse cx="27" cy="79" rx="7.5" ry="4.2" fill="var(--rj-blush)" filter={ref('blur')} />
        <ellipse cx="93" cy="79" rx="7.5" ry="4.2" fill="var(--rj-blush)" filter={ref('blur')} />

        <Eyes mood={mood} />

        {/* 코 */}
        <path
          d="M55.6 72.8 C57 70.8 63 70.8 64.4 72.8 C64.9 75.6 62.2 77.6 60 77.6 C57.8 77.6 55.1 75.6 55.6 72.8 Z"
          fill="var(--rj-ink)"
        />
        <ellipse cx="58.2" cy="72.6" rx="1.7" ry="0.9" fill="var(--rj-cream)" opacity="0.55" />

        <Mouth mood={mood} />
      </g>

      {mood === 'wave' && (
        <g className={styles.paw}>
          <path
            d="M86 107 C83 97 85 85 94 82.5 C102 80.5 108 87 107.5 95 C107.2 100 105 104 102 107.5 Z"
            fill={ref('shade')}
          />
          <ellipse cx="96.5" cy="96" rx="5" ry="4.1" fill="var(--rj-ear-inner)" />
          <circle cx="90.6" cy="89.6" r="1.8" fill="var(--rj-ear-inner)" />
          <circle cx="96" cy="87" r="1.8" fill="var(--rj-ear-inner)" />
          <circle cx="101.6" cy="89" r="1.8" fill="var(--rj-ear-inner)" />
        </g>
      )}
    </svg>
  );
}

const EYE_L = 42;
const EYE_R = 78;
const EYE_Y = 65;

function Eyes({ mood }: { mood: RungjiMood }) {
  const ink = 'var(--rj-ink)';
  // 웃는 눈 ^ ^
  const smile = (cx: number) => (
    <path
      d={`M${cx - 5} ${EYE_Y + 1.5} Q${cx} ${EYE_Y - 4.5} ${cx + 5} ${EYE_Y + 1.5}`}
      stroke={ink}
      strokeWidth="2.8"
      fill="none"
      strokeLinecap="round"
    />
  );
  // 감은 눈
  const closed = (cx: number) => (
    <path
      d={`M${cx - 5} ${EYE_Y - 0.8} Q${cx} ${EYE_Y + 3.8} ${cx + 5} ${EYE_Y - 0.8}`}
      stroke={ink}
      strokeWidth="2.6"
      fill="none"
      strokeLinecap="round"
    />
  );
  // 집중해서 꾹 감은 눈
  const narrow = (cx: number) => (
    <path
      d={`M${cx - 4.6} ${EYE_Y + 0.6} Q${cx} ${EYE_Y - 1.4} ${cx + 4.6} ${EYE_Y + 0.6}`}
      stroke={ink}
      strokeWidth="2.8"
      fill="none"
      strokeLinecap="round"
    />
  );
  // 동글동글한 구슬 눈 — 큰 반짝임 하나, 작은 반짝임 하나
  const bead = (cx: number, dx = 0, dy = 0) => (
    <g>
      <ellipse cx={cx + dx} cy={EYE_Y + dy} rx="5.6" ry="6.1" fill={ink} />
      <circle cx={cx + dx + 1.9} cy={EYE_Y + dy - 2.2} r="2.1" fill="var(--rj-cream)" />
      <circle cx={cx + dx - 2} cy={EYE_Y + dy + 2.4} r="0.95" fill="var(--rj-cream)" opacity="0.8" />
    </g>
  );

  switch (mood) {
    case 'happy':
      return (
        <>
          {smile(EYE_L)}
          {smile(EYE_R)}
        </>
      );
    case 'sleepy':
      return (
        <>
          {closed(EYE_L)}
          {closed(EYE_R)}
        </>
      );
    case 'focus':
      return (
        <>
          {narrow(EYE_L)}
          {narrow(EYE_R)}
        </>
      );
    case 'wink':
      return (
        <>
          {bead(EYE_L)}
          {smile(EYE_R)}
        </>
      );
    case 'thinking':
      return (
        <>
          {bead(EYE_L, 1, -1.8)}
          {bead(EYE_R, 1, -1.8)}
        </>
      );
    default:
      return (
        <>
          {bead(EYE_L)}
          {bead(EYE_R)}
        </>
      );
  }
}

function Mouth({ mood }: { mood: RungjiMood }) {
  const ink = 'var(--rj-ink)';
  // ω
  const w = (
    <path
      d="M 60 77.8 V 79.4 M 53.6 79 Q 56.8 83.6 60 79.4 Q 63.2 83.6 66.4 79"
      stroke={ink}
      strokeWidth="2"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );

  switch (mood) {
    case 'happy':
      return (
        <>
          <path d="M 52.5 79.5 Q 56.5 82 60 79.6 Q 63.5 82 67.5 79.5 Q 66 91 60 91 Q 54 91 52.5 79.5 Z" fill={ink} />
          <path d="M 55.6 85.4 Q 60 82.6 64.4 85.4 Q 63.4 90.4 60 90.4 Q 56.6 90.4 55.6 85.4 Z" fill="var(--rj-tongue)" />
        </>
      );
    case 'wink':
      return (
        <>
          {w}
          <path d="M 57.2 81.6 Q 60 80.6 62.8 81.6 Q 62.6 86.6 60 86.6 Q 57.4 86.6 57.2 81.6 Z" fill="var(--rj-tongue)" />
        </>
      );
    case 'sleepy':
      // 하품
      return <ellipse cx="60" cy="84.5" rx="4.2" ry="5.2" fill={ink} />;
    case 'thinking':
      return <path d="M 58 82 Q 61.5 80.4 64 82.6" stroke={ink} strokeWidth="2" fill="none" strokeLinecap="round" />;
    case 'focus':
      return <path d="M 56.5 81.4 Q 60 83 63.5 81.4" stroke={ink} strokeWidth="2" fill="none" strokeLinecap="round" />;
    default:
      return w;
  }
}
