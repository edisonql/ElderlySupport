import { createParamDecorator, ExecutionContext } from '@nestjs/common';

/**
 * 获取当前登录用户信息的装饰器
 * 使用方式：@CurrentUser() user: UserPayload
 */
export const CurrentUser = createParamDecorator(
  (data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    return request.user;
  },
);

/**
 * JWT Token 中的用户信息
 */
export interface UserPayload {
  userId: string;
  phone: string;
  role: number;
}

