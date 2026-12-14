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

- 따뜻한 블랙 테마. 색은 `apps/web/src/styles/tokens.css`의 변수만 쓴다. 새 색을 직접 하드코딩하지 않는다.
- 글꼴은 Pretendard 하나. 타이머·시간 숫자는 `tabular-nums`.
- 보라·파랑 그라데이션, 빛 번짐(glow), 유리 효과, 칙칙한 아이보리 배경 금지.
- 빈 공간을 낭비하지 않는 촘촘한 정보 밀도. 카드마다 같은 그림자를 반복하지 않는다.
- 라벨을 영어 대문자로 쓰지 않는다. 버튼 문구는 일어나는 동작 그대로("계획 만들기", "캘린더에 넣기").
- 마스코트 누룽지는 오리지널 캐릭터다. 기존 캐릭터(실바니안 등)를 본뜨지 않는다.

## Git

- 커밋 작성자는 hyooeunn 한 명만. `Co-Authored-By` 등 Claude 공동 저자 표기는 넣지 않는다.
- 커밋은 기능·관심사 단위로 나눠서 한다. 여러 작업을 한 커밋에 몰아넣지 않는다.
- 커밋 메시지는 prefix 없이, 무엇이 바뀌었는지 한국어 한 줄로 쓴다.
  예: `타이머를 멈추지 않고 탭을 닫아도 측정이 이어지게`
- PR 리뷰 코멘트를 반영했으면 반영한 내용을, 반영하지 않았으면 그 이유를 해당 스레드에 답글로 단다.
