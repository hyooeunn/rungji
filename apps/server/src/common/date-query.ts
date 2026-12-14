import { BadRequestException } from '@nestjs/common';
import { dateString } from '@rungji/shared';

export function parseDateParam(value: unknown, name = 'date'): string {
  const r = dateString.safeParse(value);
  if (!r.success) throw new BadRequestException(`${name}는 YYYY-MM-DD 형식이어야 해요`);
  return r.data;
}
