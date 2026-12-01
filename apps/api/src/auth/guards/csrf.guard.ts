// apps/api/src/auth/guards/csrf.guard.ts
import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { timingSafeEqual } from "node:crypto";
import type { Request } from "express";
import { CSRF_COOKIE, SAFE_METHODS } from "../../common/constants";
import { SKIP_CSRF } from "../../common/decorators/skip-csrf.decorator";
import { env } from "../../config/env";

const safeEqual = (a: string, b: string) => {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && timingSafeEqual(ba, bb);
};

@Injectable()
export class CsrfGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(ctx: ExecutionContext): boolean {
    const req = ctx.switchToHttp().getRequest<Request>();
    if (SAFE_METHODS.has(req.method)) return true;

    const origin = req.headers.origin;
    if (origin && origin !== env.WEB_ORIGIN) throw new ForbiddenException("অনুমোদিত উৎস নয়");

    const skip = this.reflector.getAllAndOverride<boolean>(SKIP_CSRF, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);
    if (skip) return true;

    const cookie: unknown = req.cookies?.[CSRF_COOKIE];
    const header = req.headers["x-csrf-token"];
    if (typeof cookie !== "string" || typeof header !== "string" || !safeEqual(cookie, header)) {
      throw new ForbiddenException("CSRF যাচাই ব্যর্থ");
    }
    return true;
  }
}