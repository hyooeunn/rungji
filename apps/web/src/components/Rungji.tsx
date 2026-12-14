import { useId } from 'react';
import { RUNGJI_LINES, type RungjiMood } from './rungji-lines';
import styles from './Rungji.module.css';

export type { RungjiMood };

/**
 * 머리와 선 귀가 한 번에 이어지는 실루엣.
 * 도형을 겹치지 않고 하나의 곡선으로 그려야 봉제 인형처럼 매끈하게 보인다.
 */
const HEAD =
  'M24 50 C22 40 20 30 23 22 C25 16 31 15 35 19 C40 24 44 29 46 32 ' +
  'C51 29 69 28 76 31 C93 37 105 54 105 74 C105 94 86 106.5 60 106.5 ' +
  'C34 106.5 15 94 15 74 C15 63 18 55 24 50 Z';

/** 접혀서 머리 옆으로 늘어진 귀 */
const FLOP =
  'M70 33 C76 26 88 23 96 27 C102 30 104 38 103 47 C102.5 53 100.5 58 98 59 ' +
  'C95.5 60 94 57 92.5 53 C90 47 85 41 78 38.5 C74.5 37 71.5 35.5 70 33 Z';

/** 주둥이에서 이마까지 이어지는 크림색 무늬 */
const BLAZE =
  'M60 35 C62 35 63 43 63.5 51 C64 58 66 63 70 66.5 C78 68 82.5 74 81.5 82 ' +
  'C80.5 91 72 97.5 60 97.5 ' +
  'C48 97.5 39.5 91 38.5 82 C37.5 74 42 68 50 66.5 C54 63 56 58 56.5 51 C57 43 58 35 60 35 Z';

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
          d="M27 44 C26 36 26 28 28 24 C29.5 21 32.5 21 34.5 23.5 C37.5 27 40 30.5 41.5 33 C36 35 30.5 39 27 44 Z"
          fill="var(--rj-ear-inner)"
          filter={small ? undefined : ref('soft')}
          opacity="0.9"
        />

        <g clipPath={ref('head')}>
          {/* 정수리 털 */}
          <path
            d="M55 30.5 C55.5 25 60 22.5 63 24.5 C60.5 25 59.6 27 60.4 29.5 Z"
            fill="var(--rj-fur-deep)"
            opacity="0.55"
          />
          {/* 주둥이·이마 무늬 — 가장자리를 번지게 해서 털처럼 */}
          <path d={BLAZE} fill="var(--rj-cream)" filter={ref('soft')} />
          {/* 눈썹 점 */}
          <circle cx="44.5" cy="54" r="3.3" fill="var(--rj-cream)" filter={small ? undefined : ref('soft')} />
          <circle cx="75.5" cy="54" r="3.3" fill="var(--rj-cream)" filter={small ? undefined : ref('soft')} />
          {/* 접힌 귀가 머리에 드리우는 그림자 */}
          <ellipse cx="94" cy="50" rx="9" ry="11" fill="var(--rj-fur-edge)" opacity="0.55" filter={ref('blur')} />
          {!small && <rect x="0" y="0" width="120" height="120" filter={ref('fur')} />}
        </g>

        {/* 접힌 귀 */}
        <path className={styles.flop} d={FLOP} fill={ref('flop')} />

        {/* 볼 */}
        <ellipse cx="31" cy="83" rx="6.5" ry="4" fill="var(--rj-blush)" filter={ref('blur')} />
        <ellipse cx="89" cy="83" rx="6.5" ry="4" fill="var(--rj-blush)" filter={ref('blur')} />

        <Eyes mood={mood} />

        {/* 코 */}
        <path
          d="M55.2 75.6 C56.6 73.4 63.4 73.4 64.8 75.6 C65.3 78.6 62.4 80.8 60 80.8 C57.6 80.8 54.7 78.6 55.2 75.6 Z"
          fill="var(--rj-ink)"
        />
        <ellipse cx="58" cy="75.4" rx="1.9" ry="1" fill="var(--rj-cream)" opacity="0.55" />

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

const EYE_L = 45;
const EYE_R = 75;
const EYE_Y = 66;

function Eyes({ mood }: { mood: RungjiMood }) {
  const ink = 'var(--rj-ink)';
  // 웃는 눈 ^ ^
  const smile = (cx: number) => (
    <path
      d={`M${cx - 5} ${EYE_Y + 1.5} Q${cx} ${EYE_Y - 5} ${cx + 5} ${EYE_Y + 1.5}`}
      stroke={ink}
      strokeWidth="2.8"
      fill="none"
      strokeLinecap="round"
    />
  );
  // 감은 눈
  const closed = (cx: number) => (
    <path
      d={`M${cx - 5} ${EYE_Y - 1} Q${cx} ${EYE_Y + 4} ${cx + 5} ${EYE_Y - 1}`}
      stroke={ink}
      strokeWidth="2.6"
      fill="none"
      strokeLinecap="round"
    />
  );
  // 집중해서 가늘게 뜬 눈
  const narrow = (cx: number) => (
    <path
      d={`M${cx - 5} ${EYE_Y} Q${cx} ${EYE_Y + 2.2} ${cx + 5} ${EYE_Y}`}
      stroke={ink}
      strokeWidth="3"
      fill="none"
      strokeLinecap="round"
    />
  );
  // 반짝이는 동그란 눈
  const round = (cx: number, dy = 0) => (
    <g>
      <ellipse cx={cx} cy={EYE_Y + dy} rx="5.4" ry="6" fill={ink} />
      <circle cx={cx + 1.9} cy={EYE_Y + dy - 2.3} r="2" fill="var(--rj-cream)" />
      <circle cx={cx - 1.8} cy={EYE_Y + dy + 2.4} r="0.9" fill="var(--rj-cream)" opacity="0.75" />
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
          {round(EYE_L)}
          {smile(EYE_R)}
        </>
      );
    case 'thinking':
      return (
        <>
          {round(EYE_L, -1.5)}
          {round(EYE_R, -1.5)}
        </>
      );
    default:
      return (
        <>
          {round(EYE_L)}
          {round(EYE_R)}
        </>
      );
  }
}

function Mouth({ mood }: { mood: RungjiMood }) {
  const ink = 'var(--rj-ink)';
  // ω
  const w = (
    <path
      d="M60 80.8 V82.4 M53.6 82 Q56.8 86.6 60 82.4 Q63.2 86.6 66.4 82"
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
          <path d="M52.5 82.5 Q56.5 85 60 82.6 Q63.5 85 67.5 82.5 Q66 94 60 94 Q54 94 52.5 82.5 Z" fill={ink} />
          <path d="M55.6 88.4 Q60 85.6 64.4 88.4 Q63.4 93.4 60 93.4 Q56.6 93.4 55.6 88.4 Z" fill="var(--rj-tongue)" />
        </>
      );
    case 'wink':
      return (
        <>
          {w}
          <path d="M57.2 84.6 Q60 83.6 62.8 84.6 Q62.6 89.6 60 89.6 Q57.4 89.6 57.2 84.6 Z" fill="var(--rj-tongue)" />
        </>
      );
    case 'sleepy':
      // 하품
      return <ellipse cx="60" cy="87.5" rx="4.2" ry="5.2" fill={ink} />;
    case 'thinking':
      return <path d="M58 85 Q61.5 83.4 64 85.6" stroke={ink} strokeWidth="2" fill="none" strokeLinecap="round" />;
    case 'focus':
      return <path d="M56.5 84.4 Q60 86 63.5 84.4" stroke={ink} strokeWidth="2" fill="none" strokeLinecap="round" />;
    default:
      return w;
  }
}
