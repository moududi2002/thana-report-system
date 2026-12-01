// apps/api/src/auth/guards/session-auth.guard.ts
import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { Request } from "express";
import { SESSION_COOKIE } from "../../common/constants";
import { IS_PUBLIC } from "../../common/decorators/public.decorator";
import { SessionService } from "../session.service";

@Injectable()
export class SessionAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly sessions: SessionService,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);
    const req = ctx.switchToHttp().getRequest<Request>();
    const token: unknown = req.cookies?.[SESSION_COOKIE];

    if (typeof token === "string" && token) {
      const found = await this.sessions.validate(token);
      if (found) {
        req.user = found.user;
        req.sessionId = found.sessionId;
      }
    }

    if (isPublic) return true;
    if (!req.user) throw new UnauthorizedException("লগইন করুন");
    return true;
  }
}