import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { AuthService } from '../auth.service';
import {
  IS_PUBLIC_KEY,
  REQUIRED_PERMISSIONS_KEY,
} from '../decorators/auth.decorators';
import type { PermissionKey, SafeUser } from '../permissions';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly authService: AuthService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const request = context
      .switchToHttp()
      .getRequest<Request & { user?: SafeUser }>();
    const authHeader = request.headers.authorization || '';
    const match = authHeader.match(/^Bearer\s+(.+)$/i);
    if (!match) {
      throw new UnauthorizedException('يجب تسجيل الدخول أولاً للوصول إلى النظام');
    }

    const payload = this.authService.verifyToken(match[1].trim());
    const user = await this.authService.findSafeUserById(payload.sub);
    if (!user) {
      throw new UnauthorizedException('الحساب غير موجود');
    }
    if (!user.isActive) {
      throw new ForbiddenException('تم تعطيل هذا الحساب من قبل الإدارة');
    }

    request.user = user;

    const requiredPermissions =
      this.reflector.getAllAndOverride<PermissionKey[]>(
        REQUIRED_PERMISSIONS_KEY,
        [context.getHandler(), context.getClass()],
      ) || [];

    if (
      requiredPermissions.length > 0 &&
      !this.authService.hasPermission(user, requiredPermissions)
    ) {
      throw new ForbiddenException(
        'ليس لديك الصلاحية المطلوبة لتنفيذ هذا الإجراء',
      );
    }

    return true;
  }
}
