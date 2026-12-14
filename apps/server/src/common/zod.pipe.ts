import { BadRequestException, type PipeTransform } from '@nestjs/common';
import type { z } from 'zod';

/** zod 스키마로 요청 값을 검증하고, 기본값이 채워진 결과를 넘겨준다 */
export class ZodPipe<T extends z.ZodType> implements PipeTransform<unknown, z.output<T>> {
  constructor(private readonly schema: T) {}

  transform(value: unknown): z.output<T> {
    const result = this.schema.safeParse(value);
    if (!result.success) {
      throw new BadRequestException({
        message: '요청 값이 올바르지 않아요',
        issues: result.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
      });
    }
    return result.data;
  }
}
