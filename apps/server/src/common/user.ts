import { createParamDecorator, type ExecutionContext } from '@nestjs/common';

/**
 * 로그인 기능이 붙기 전까지는 시드로 만든 데모 사용자 한 명으로 동작한다.
 * 인증을 붙일 때는 이 데코레이터가 토큰에서 꺼낸 사용자 id를 돌려주도록 바꾸면 된다.
 */
export const DEMO_USER_ID = 'demo';

export const UserId = createParamDecorator((_: unknown, ctx: ExecutionContext): string => {
  const req = ctx.switchToHttp().getRequest<{ userId?: string }>();
  return req.userId ?? DEMO_USER_ID;
});
