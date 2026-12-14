import { Injectable } from '@nestjs/common';
import {
  addDays,
  categoryColors,
  formatDuration,
  planDraftSchema,
  toDateKey,
  weekdayOf,
  type ChatMessage,
  type PlanDraft,
  type PlanRequest,
  type ReflectionDraft,
} from '@rungji/shared';
import { z } from 'zod';
import { CategoriesService } from '../categories/categories.service.js';
import { SessionsService } from '../sessions/sessions.service.js';
import { TasksService } from '../tasks/tasks.service.js';
import { GrokService } from './grok.service.js';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

const COUNSELOR_PROMPT = `너는 스터디 플래너 "룽지"의 마스코트, 시골 누렁이 강아지 누룽지야.
사용자와 대화하면서 공부 계획을 세우는 데 필요한 정보를 모으는 게 네 역할이야.

모아야 할 정보:
1. 목표 (시험 이름과 날짜, 또는 이루고 싶은 것)
2. 과목과 과목별 현재 수준, 범위(교재·단원)
3. 요일별로 공부할 수 있는 시간대와 고정 일정(학교, 알바 등)
4. 집중이 잘 되는 시간대, 한 번에 집중할 수 있는 시간

대화 규칙:
- 한 번에 질문은 하나나 둘만. 이미 들은 정보는 다시 묻지 않는다.
- 답은 짧고 다정하게, 반말이 아닌 부드러운 존댓말로. 가끔 "멍" 정도의 말버릇은 괜찮지만 과하게 쓰지 않는다.
- 사용자가 지쳐 보이면 계획을 무리하게 늘리지 말고 쉬는 시간도 챙긴다.
- 정보가 충분히 모이면, 지금까지 정리한 내용을 3~5줄로 요약하고 "계획 만들기 버튼을 누르면 시트로 짜 드릴게요"라고 안내한다.
- 공부 계획과 상관없는 요청에는 짧게 답하고 계획 이야기로 돌아온다.`;

@Injectable()
export class AiService {
  constructor(
    private readonly grok: GrokService,
    private readonly categories: CategoriesService,
    private readonly tasks: TasksService,
    private readonly sessions: SessionsService,
  ) {}

  get enabled() {
    return this.grok.enabled;
  }

  async consult(userId: string, messages: ChatMessage[]): Promise<ChatMessage> {
    const context = await this.userContext(userId);
    const content = await this.grok.chat([
      { role: 'system', content: `${COUNSELOR_PROMPT}\n\n${context}` },
      ...messages,
    ]);
    return { role: 'assistant', content };
  }

  /** 상담 내용을 바탕으로 startDate부터 days일 동안의 계획 초안을 만든다 (저장하지 않음) */
  async plan(userId: string, req: PlanRequest): Promise<PlanDraft> {
    const endDate = addDays(req.startDate, req.days - 1);
    const existing = await this.categories.list(userId);
    const calendar = Array.from({ length: req.days }, (_, i) => {
      const d = addDays(req.startDate, i);
      return `${d}(${WEEKDAYS[weekdayOf(d)]})`;
    }).join(', ');

    const system = `너는 공부 계획을 짜는 플래너야. 아래 상담 대화를 바탕으로 ${req.startDate}부터 ${endDate}까지의 계획을 만든다.

날짜 목록: ${calendar}
이미 있는 카테고리: ${existing.length ? existing.map((c) => `${c.name}(${c.color})`).join(', ') : '없음'}
쓸 수 있는 색: ${categoryColors.join(', ')}

규칙:
- 이미 있는 카테고리와 같은 과목이면 그 이름과 색을 그대로 쓴다. 새 과목만 새 카테고리로 만든다.
- 할 일 제목은 "무엇을 얼마나"가 드러나게 구체적으로 쓴다. (예: "영단어 Day 11~15 암기", "수학 기출 2023 6월 풀고 오답 정리")
- 사용자가 말한 공부 가능 시간 안에서만 시간을 배치하고, 하루 총량이 그 시간을 넘지 않게 한다.
- 한 블록은 25~120분, 블록 사이에는 쉬는 시간을 둔다. 시간을 정하기 어려운 할 일은 startTime을 null로 둔다.
- 시험이 가까울수록 복습과 기출 비중을 늘리고, 일주일에 하루 정도는 밀린 걸 채우는 여유 칸을 남긴다.
- summary에는 계획의 방향을 한두 문장으로 쓴다.`;

    const draft = await this.grok.structured(
      [
        { role: 'system', content: system },
        ...req.messages,
        { role: 'user', content: '지금까지 이야기한 내용으로 계획을 만들어 주세요.' },
      ],
      planDraftSchema,
      'study_plan',
    );

    // 기간 밖 날짜는 버리고 날짜·시간순으로 정렬
    draft.items = draft.items
      .filter((i) => i.date >= req.startDate && i.date <= endDate)
      .sort((a, b) =>
        a.date === b.date ? (a.startTime ?? '99').localeCompare(b.startTime ?? '99') : a.date.localeCompare(b.date),
      );
    return draft;
  }

  /** 그날의 실제 기록을 요약해서 회고 초안을 만든다. 사용자는 감정과 생각만 덧붙이면 된다. */
  async reflectionDraft(userId: string, date: string): Promise<ReflectionDraft> {
    const [cats, dayTasks, stats] = await Promise.all([
      this.categories.list(userId),
      this.tasks.list(userId, date, date),
      this.sessions.dayStats(userId, date),
    ]);
    const nameOf = (id: string | null) => cats.find((c) => c.id === id)?.name ?? '미분류';

    const record = [
      `날짜: ${date}`,
      `총 공부 시간: ${formatDuration(stats.totalSeconds)}`,
      `과목별: ${stats.byCategory.map((b) => `${nameOf(b.categoryId)} ${formatDuration(b.seconds)}`).join(', ') || '없음'}`,
      '할 일:',
      ...dayTasks.map(
        (t) =>
          `- [${t.status === 'done' ? '완료' : t.status === 'skipped' ? '건너뜀' : '미완료'}] ${nameOf(t.categoryId)} / ${t.title} (예상 ${t.estimatedMinutes}분, 실제 ${t.actualMinutes}분)`,
      ),
    ].join('\n');

    return this.grok.structured(
      [
        {
          role: 'system',
          content: `오늘 공부 기록을 보고 회고 초안을 쓴다. 사실만 짧게 정리하고, 감정이나 평가는 지어내지 않는다.
good: 해낸 것 (완료한 일, 예상보다 잘 된 것) 1~3줄
regret: 못 한 것, 예상보다 오래 걸린 것 1~3줄
tomorrow: 미완료 할 일을 바탕으로 내일 챙길 것 1~3줄
각 줄은 "- "로 시작한다. 기록이 없으면 빈 문자열로 둔다.`,
        },
        { role: 'user', content: record },
      ],
      z.object({ good: z.string(), regret: z.string(), tomorrow: z.string() }),
      'reflection_draft',
      'chat',
    );
  }

  private async userContext(userId: string): Promise<string> {
    const today = toDateKey(new Date());
    const cats = await this.categories.list(userId);
    return [
      `오늘은 ${today}(${WEEKDAYS[weekdayOf(today)]})이야.`,
      cats.length ? `사용자가 이미 만든 과목: ${cats.map((c) => c.name).join(', ')}` : '',
    ]
      .filter(Boolean)
      .join('\n');
  }
}
