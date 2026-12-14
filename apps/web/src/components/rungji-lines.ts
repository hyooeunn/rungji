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
