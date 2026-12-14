import { randomBytes } from 'node:crypto';

/** 시간순으로 정렬되는 짧은 id (밀리초 타임스탬프 + 랜덤) */
export function createId(): string {
  return Date.now().toString(36) + randomBytes(6).toString('hex');
}
