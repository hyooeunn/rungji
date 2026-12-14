/**
 * 크레용 질감 필터. 레이아웃에 한 번만 두고 CSS에서 filter: url(#…)로 가져다 쓴다.
 * - crayon-line: 선을 살짝 흔들고, 종이 결처럼 하얀 틈을 낸다 (누룽지 그림의 검정 선 느낌)
 * - crayon-fill: 색칠한 면에 크레용 결을 낸다
 */
export function CrayonFilters() {
  return (
    <svg width="0" height="0" aria-hidden="true" focusable="false" style={{ position: 'absolute' }}>
      <defs>
        <filter id="crayon-line" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="3" result="wobble" />
          <feDisplacementMap
            in="SourceGraphic"
            in2="wobble"
            scale="2.2"
            xChannelSelector="R"
            yChannelSelector="G"
            result="shaky"
          />
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" seed="11" result="paper" />
          <feColorMatrix
            in="paper"
            type="matrix"
            values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -6 0 0 0 4.4"
            result="gaps"
          />
          <feComposite in="shaky" in2="gaps" operator="in" />
        </filter>

        <filter id="crayon-fill" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="2" seed="5" result="grain" />
          <feColorMatrix
            in="grain"
            type="matrix"
            values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -2 0 0 0 1.9"
            result="mask"
          />
          <feComposite in="SourceGraphic" in2="mask" operator="in" />
        </filter>
      </defs>
    </svg>
  );
}
