# 🐕 룽지 (rungji)

> 누룽지랑 상담해서 공부 계획을 세우고, 공부한 만큼 하루 칸을 채워 가는 AI 스터디 플래너

시골 마당의 누렁이 **누룽지**가 공부 메이트예요.
목표와 공부할 수 있는 시간을 이야기하면 누룽지가 계획을 시트로 짜 주고, 시트에서 고친 계획은 그대로 캘린더에 들어가요.
타이머로 공부한 시간은 10분마다 한 칸씩 채워지고, 인증 사진과 회고까지 남기면 다음 계획이 더 정확해져요.

```
상담 → 계획 시트 → 캘린더 → 타이머·인증 사진 → 회고 → 다시 상담 ↺
```

## 화면

| 화면 | 하는 일 |
|---|---|
| 오늘 | 오늘의 칸(10분 × 144칸), 오늘 할 일, 공부 타이머, 과목별·이번 주 시간, 1년치 발자국 지도 |
| 상담 | 누룽지(Grok)와 대화 → 계획 만들기 → 시트에서 고치고 캘린더에 넣기 |
| 계획 시트 | 한 주의 할 일을 스프레드시트처럼 셀에서 바로 고치기, 계획 대비 실제 시간 |
| 캘린더 | 주간 시간 블록, 계획 옆에 실제로 공부한 시간을 나란히 |
| 회고 | 기분·잘한 점·아쉬운 점·내일 할 것, 그날 기록으로 AI 초안 쓰기, 인증 사진 모아 보기 |
| 과목 | 과목 > 단원, 색, 주간 목표 시간 |

사이드 메뉴에서 화면 테마를 시스템 따라가기, 라이트, 다크 중에 고를 수 있어요. 다크 모드에서는 칠판 같은 바탕에 크림색 크레용 선이고, 누룽지는 스티커처럼 흰 테두리가 둘러져요.

알림은 브라우저 알림으로 할 일 10분 전, 밤 10시 회고, 타이머를 3시간 넘게 켜 뒀을 때 와요. (탭이 열려 있을 때)

### 누룽지

효은 님이 크레용으로 직접 그린 그림이에요. 화면 전체도 이 그림에 맞춰 하얀 종이 위에 크레용으로 끄적인 느낌이에요.
지금은 그림이 하나라서, 상황은 몸짓과 머리 옆에 끄적인 표시로 보여 줘요.

| 상황 | 몸짓·표시 | 언제 |
|---|---|---|
| 기본 | — | 대시보드 |
| 집중 | 숨 쉬듯 살짝, 머리 위 끄적임 | 타이머 측정 중 |
| 해냈다 | 폴짝, 반짝 | 공부를 마쳤을 때, 계획을 캘린더에 넣었을 때 |
| 생각 중 | 갸웃, 물음표 | AI가 생각하는 중 |
| 졸림 | 꾸벅, Zz | 회고 화면 |
| 인증 | 폴짝, 하트 | 인증 사진을 올렸을 때, 회고를 저장했을 때 |
| 인사 | 좌우로 흔들기 | 인사 |

## 실행

Node 22 이상, pnpm 10, Docker(PostgreSQL)가 필요해요.

```bash
pnpm install

# 환경 변수
cp apps/server/.env.example apps/server/.env   # XAI_API_KEY 넣기
cp apps/web/.env.example apps/web/.env.local

pnpm db:up        # PostgreSQL 실행 (docker compose)
pnpm db:migrate   # 테이블 만들기
pnpm db:seed      # 데모 사용자와 기본 과목

pnpm dev          # web http://localhost:3000 · server http://localhost:4000
```

`XAI_API_KEY`는 [xAI 콘솔](https://console.x.ai)에서 발급해요. 키가 없어도 AI 상담·초안을 뺀 나머지 기능은 모두 동작해요.

| 명령 | 설명 |
|---|---|
| `pnpm dev` | 웹 + 서버 개발 모드 |
| `pnpm build` | 전체 빌드 |
| `pnpm typecheck` | 전체 타입 검사 |
| `pnpm lint` | oxlint |
| `pnpm --filter @rungji/server db:generate` | DB 스키마를 바꾼 뒤 마이그레이션 SQL 만들기 |

## 기술 스택

- **pnpm 모노레포** — 웹·서버가 `packages/shared`의 zod 스키마와 타입을 같이 씀
- **웹** — Next.js 16 (App Router) + React 19, SWR, CSS Modules, Pretendard + 고운돋움(제목)
- **서버** — NestJS 12 + Drizzle ORM + PostgreSQL
- **AI** — xAI Grok (OpenAI 호환 API). 상담은 빠른 모델, 계획 생성은 추론 모델.
  계획은 `response_format: json_schema`로 받고 zod로 한 번 더 검증
- **사진** — 서버 `uploads/` 폴더 (배포할 때 S3 등으로 교체)

## 폴더 구조

```
apps/
├─ web/src/
│  ├─ app/                 # 화면: 오늘, consult, plan, calendar, reflection, categories
│  ├─ components/
│  │  ├─ Rungji.tsx        # 🐕 마스코트 누룽지 (그림 + 상황별 몸짓)
│  │  ├─ CrayonFilters.tsx # 🖍️ 크레용 테두리·결 필터
│  │  ├─ DayGrid.tsx       # 오늘의 칸 — 10분 × 144칸
│  │  ├─ PlanSheet.tsx     # 스프레드시트처럼 고치는 계획 표
│  │  ├─ TimerCard.tsx     # 공부 타이머 + 인증 사진
│  │  ├─ Footprints.tsx    # 1년치 발자국 지도
│  │  └─ Reminders.tsx     # 브라우저 알림
│  ├─ lib/                 # API 클라이언트, SWR 훅, 날짜·과목 도우미
│  └─ styles/tokens.css    # 🎨 디자인 토큰 (하얀 종이 + 크레용)
└─ server/
   ├─ src/
   │  ├─ db/               # Drizzle 스키마, 시드
   │  ├─ categories/       # 과목
   │  ├─ tasks/            # 할 일 + AI 계획 반영(apply-plan)
   │  ├─ sessions/         # 타이머, 하루 144칸 통계, 발자국, 주간 요약
   │  ├─ photos/           # 인증 사진 업로드
   │  ├─ reflections/      # 회고
   │  └─ ai/               # Grok 연동 — 상담, 계획 초안, 회고 초안
   └─ drizzle/             # 마이그레이션 SQL
packages/
└─ shared/src/             # zod 스키마·타입, KST 날짜 유틸
```

## API

| 메서드 | 경로 | 설명 |
|---|---|---|
| GET·POST·PATCH·DELETE | `/categories` | 과목 |
| GET | `/tasks?from=&to=` | 기간의 할 일 (실제 공부 시간 포함) |
| POST·PATCH·DELETE | `/tasks` | 할 일 |
| POST | `/tasks/apply-plan` | 계획 초안을 할 일로 저장 (없는 과목은 새로 만듦) |
| GET | `/sessions/active` | 측정 중인 타이머 |
| POST | `/sessions/start`, `/sessions/stop` | 타이머 시작·정지 |
| GET | `/sessions?date=` | 그날의 타이머 기록 |
| GET | `/sessions/stats?date=` | 하루 통계 + 144칸 |
| GET | `/sessions/summary?from=&to=` | 기간의 과목별 시간 |
| GET | `/sessions/heatmap?from=&to=` | 날짜별 공부 시간 |
| GET·POST·DELETE | `/photos` | 인증 사진 (multipart) |
| GET·PUT | `/reflections/:date` | 회고 |
| GET | `/ai/status` | AI 사용 가능 여부 |
| POST | `/ai/consult` | 상담 대화 한 턴 |
| POST | `/ai/plan` | 계획 초안 만들기 (저장하지 않음) |
| POST | `/ai/reflection-draft?date=` | 그날 기록으로 회고 초안 |

## 다음 할 일

- [ ] 로그인 (지금은 데모 사용자 한 명으로 동작 — `@UserId()` 데코레이터만 바꾸면 됨)
- [ ] 탭이 닫혀 있어도 오는 웹 푸시 알림 (서비스 워커 + VAPID)
- [ ] 사진 저장소를 S3로
- [ ] 회고·실제 공부 시간을 바탕으로 AI가 다음 주 계획 조정 제안 ("수학은 늘 1.3배 더 걸려요")
- [ ] 구글 캘린더 내보내기
