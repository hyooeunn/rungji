import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import OpenAI from 'openai';
import type { z } from 'zod';
import { z as zod } from 'zod';

type Message = { role: 'system' | 'user' | 'assistant'; content: string };

/**
 * xAI Grok 클라이언트. Grok API는 OpenAI 형식과 호환되므로 openai SDK에 baseURL만 바꿔 쓴다.
 * 대화(상담)는 빠른 모델, 계획 생성처럼 오래 걸려도 되는 일은 추론 모델을 쓴다.
 */
@Injectable()
export class GrokService {
  private readonly logger = new Logger(GrokService.name);
  private readonly client: OpenAI | null;
  private readonly chatModel = process.env.XAI_CHAT_MODEL || 'grok-4-fast-non-reasoning';
  private readonly planModel = process.env.XAI_PLAN_MODEL || 'grok-4-fast-reasoning';

  constructor() {
    const apiKey = process.env.XAI_API_KEY;
    this.client = apiKey ? new OpenAI({ apiKey, baseURL: 'https://api.x.ai/v1', timeout: 120_000 }) : null;
  }

  get enabled() {
    return this.client !== null;
  }

  async chat(messages: Message[]): Promise<string> {
    const res = await this.call(() =>
      this.requireClient().chat.completions.create({
        model: this.chatModel,
        messages,
        temperature: 0.7,
      }),
    );
    const text = res.choices[0]?.message.content?.trim();
    if (!text) throw new ServiceUnavailableException('룽지가 답을 만들지 못했어요. 다시 보내 주세요.');
    return text;
  }

  /** 스키마에 맞는 JSON을 받아 zod로 한 번 더 검증한다 */
  async structured<T extends z.ZodType>(
    messages: Message[],
    schema: T,
    name: string,
    model: 'chat' | 'plan' = 'plan',
  ): Promise<z.output<T>> {
    const { $schema: _ignored, ...jsonSchema } = zod.toJSONSchema(schema, { io: 'output' }) as Record<
      string,
      unknown
    >;
    const res = await this.call(() =>
      this.requireClient().chat.completions.create({
        model: model === 'plan' ? this.planModel : this.chatModel,
        messages,
        response_format: {
          type: 'json_schema',
          json_schema: { name, schema: jsonSchema, strict: true },
        },
      }),
    );
    const raw = res.choices[0]?.message.content;
    try {
      return schema.parse(JSON.parse(raw ?? ''));
    } catch (e) {
      this.logger.warn(`구조화 응답 검증 실패 (${name}): ${(e as Error).message}`);
      throw new ServiceUnavailableException('AI 응답 형식이 올바르지 않아요. 다시 시도해 주세요.');
    }
  }

  private requireClient(): OpenAI {
    if (!this.client) {
      throw new ServiceUnavailableException(
        'AI 기능을 쓰려면 서버 .env에 XAI_API_KEY를 넣어 주세요.',
      );
    }
    return this.client;
  }

  private async call<R>(fn: () => Promise<R>): Promise<R> {
    try {
      return await fn();
    } catch (e) {
      if (e instanceof ServiceUnavailableException) throw e;
      if (e instanceof OpenAI.APIError) {
        this.logger.error(`Grok API 오류 ${e.status}: ${e.message}`);
        if (e.status === 401) throw new ServiceUnavailableException('XAI_API_KEY가 올바르지 않아요.');
        if (e.status === 429) {
          throw new ServiceUnavailableException('AI 요청이 너무 많아요. 잠시 뒤에 다시 시도해 주세요.');
        }
      } else {
        this.logger.error(`Grok 호출 실패: ${(e as Error).message}`);
      }
      throw new ServiceUnavailableException('AI 서버에 연결하지 못했어요. 잠시 뒤에 다시 시도해 주세요.');
    }
  }
}
