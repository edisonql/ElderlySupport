import {
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';

/**
 * JWT 认证守卫
 * 自动应用到所有接口，除非使用 @Public() 装饰器标记。
 * 公共接口也会解析已登录用户（供 @CurrentUser() 使用），未登录时不阻断。
 */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private reflector: Reflector) {
    super();
  }

  async canActivate(context: ExecutionContext) {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    try {
      return (await super.canActivate(context)) as boolean;
    } catch (err) {
      // 公共接口：未登录/无 token 时不阻断
      if (isPublic) {
        return true;
      }
      throw err;
    }
  }
}

