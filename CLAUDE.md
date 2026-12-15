# 룽지 (rungji)

AI와 상담해 공부 계획을 세우고, 타이머·인증·회고 기록으로 다음 계획을 고쳐 가는 스터디 플래너.
마스코트는 시골 누렁이 강아지 **누룽지**(애칭 룽지).

## 구조

pnpm 모노레포. 모든 패키지는 TypeScript + ESM.

```
apps/web        Next.js (App Router) — 화면
apps/server     NestJS + Drizzle ORM + PostgreSQL — API, Grok 연동
packages/shared zod 스키마·타입·날짜 유틸 (web·server 공용)
```

- API 요청/응답 타입과 검증 스키마는 반드시 `packages/shared`에 두고 양쪽에서 가져다 쓴다. 같은 타입을 앱마다 따로 정의하지 않는다.
- 날짜는 KST 기준 `YYYY-MM-DD` 문자열(`date`), 시각은 `HH:mm`(`startTime`)으로 주고받는다. 변환은 `@rungji/shared`의 `toDateKey`, `startOfDateKey` 등을 쓴다.
- 서버 import 경로는 ESM 규칙대로 `.js` 확장자를 붙인다.

## 명령어

```bash
pnpm install
pnpm db:up          # docker로 PostgreSQL 실행
pnpm db:migrate     # 마이그레이션 적용
pnpm db:seed        # 데모 사용자·카테고리
pnpm dev            # web(3000) + server(4000)
pnpm typecheck
pnpm lint           # oxlint
```

DB 스키마를 바꾸면 `pnpm --filter @rungji/server db:generate`로 마이그레이션 SQL을 만들고 함께 커밋한다.

## 서버 규칙

- 요청 본문 검증은 `ZodPipe(스키마)`로 한다. class-validator DTO는 쓰지 않는다.
- 사용자 id는 `@UserId()` 데코레이터로만 꺼낸다. 로그인이 붙기 전까지는 데모 사용자(`demo`)로 동작한다.
- 모든 조회·수정은 `userId` 조건을 함께 건다.
- 에러 메시지는 사용자에게 그대로 보여 줄 수 있는 한국어 문장으로 쓴다.
- AI는 xAI Grok(OpenAI 호환 API)을 쓴다. 계획처럼 구조가 정해진 응답은 `response_format: json_schema`로 받고 shared의 zod 스키마로 한 번 더 검증한다.

## 디자인 규칙 (web)

하얀 종이 위에 크레용으로 끄적인 느낌. 기준은 효은 님이 그린 누룽지 그림이다.

- 색은 `apps/web/src/styles/tokens.css`의 변수만 쓴다. 새 색을 직접 하드코딩하지 않는다.
- 라이트·다크 두 테마를 지원한다. 다크 값은 `tokens.css`의 `:root[data-theme='dark']`에 있다. 새 색 변수를 만들면 두 테마 값을 모두 넣는다.
  테마는 `lib/theme.ts`의 `themeBootScript`가 첫 화면 전에 `<html data-theme>`에 붙이고, 사이드 메뉴의 `ThemeToggle`로 바꾼다.
  다크에서 누룽지 그림은 `--sticker` 흰 테두리로 스티커처럼 보인다.
- 바탕은 거의 흰 종이(`--bg`). 칙칙한 아이보리, 보라·파랑 그라데이션, 빛 번짐(glow), 유리 효과 금지.
- 판(`.panel`)·버튼(`.btn`)·`.crayon`에는 크레용 테두리가 자동으로 그려진다 (`CrayonFilters`의 `#crayon-line`).
  색칠한 면(과목 칸, 막대)에는 `filter: url(#crayon-fill)`로 크레용 결을 준다. 입력 칸은 연필 선처럼 옅게 둔다.
- 캐러멜(`--accent`)은 면을 칠할 때만 쓴다. 흰 바탕 위 글자로는 `--accent-strong`, 포커스·선택 테두리는 `--ink`.
- 글꼴: 본문은 Pretendard, 제목(`h1`, `.panel-title`, `.display`)은 고운돋움. 고운돋움은 굵기가 하나라 `font-weight`를 올리지 않는다.
  타이머·시간 숫자는 Pretendard `tabular-nums`.
- 빈 공간을 낭비하지 않는 촘촘한 정보 밀도.
- 라벨을 영어 대문자로 쓰지 않는다. 버튼 문구는 일어나는 동작 그대로("계획 만들기", "캘린더에 넣기").
- 브라우저 기본 `<select>`·시간 입력은 쓰지 않고 `Select`, `TimeInput`, `MinutesInput`을 쓴다.
- 마스코트 누룽지는 효은 님이 직접 그린 그림(`public/rungji/`)이다. 다른 캐릭터를 본뜨거나 임의로 다시 그리지 않는다.
  표정별 그림이 생기면 `Rungji.tsx`에서 mood마다 그림을 바꾼다. 그 전까지는 몸짓과 끄적인 표시로 상태를 보여 준다.

## Git

- 커밋 작성자는 hyooeunn 한 명만. `Co-Authored-By` 등 Claude 공동 저자 표기는 넣지 않는다.
- 커밋은 기능·관심사 단위로 나눠서 한다. 여러 작업을 한 커밋에 몰아넣지 않는다.
- 커밋 메시지는 prefix 없이, 무엇이 바뀌었는지 한국어 한 줄로 쓴다.
  예: `타이머를 멈추지 않고 탭을 닫아도 측정이 이어지게`
- PR 리뷰 코멘트를 반영했으면 반영한 내용을, 반영하지 않았으면 그 이유를 해당 스레드에 답글로 단다.
