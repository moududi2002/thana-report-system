// apps/api/src/auth/auth.controller.ts
import { Body, Controller, Get, HttpCode, Post, Req, Res } from "@nestjs/common";
import {
  changePasswordSchema,
  loginSchema,
  type ChangePasswordInput,
  type LoginInput,
} from "@repo/validation";
import type { Request, Response } from "express";
import { CSRF_COOKIE, SESSION_COOKIE } from "../common/constants";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import { Public } from "../common/decorators/public.decorator";
import { SkipCsrf } from "../common/decorators/skip-csrf.decorator";
import { ZodPipe } from "../common/pipes/zod.pipe";
import type { AuthUser } from "../common/types/auth-user";
import { AuthService } from "./auth.service";
import { csrfCookieOptions, sessionCookieOptions } from "./cookies";

@Controller("auth")
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @SkipCsrf()
  @Post("login")
  @HttpCode(200)
  async login(
    @Body(new ZodPipe(loginSchema)) body: LoginInput,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.auth.login(
      body.username,
      body.password,
      req.ip ?? null,
      req.headers["user-agent"] ?? null,
    );
    res.cookie(SESSION_COOKIE, result.token, sessionCookieOptions(result.expiresAt));
    res.cookie(CSRF_COOKIE, result.csrf, csrfCookieOptions(result.expiresAt));
    return this.auth.me(result.userId);
  }

  @Post("logout")
  @HttpCode(200)
  async logout(
    @CurrentUser() user: AuthUser,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    if (req.sessionId) await this.auth.logout(user.id, req.sessionId, req.ip ?? null);
    res.clearCookie(SESSION_COOKIE, { path: "/" });
    res.clearCookie(CSRF_COOKIE, { path: "/" });
    return { ok: true };
  }

  @Get("me")
  me(@CurrentUser() user: AuthUser) {
    return this.auth.me(user.id);
  }

  @Post("change-password")
  @HttpCode(200)
  async changePassword(
    @CurrentUser() user: AuthUser,
    @Body(new ZodPipe(changePasswordSchema)) body: ChangePasswordInput,
    @Req() req: Request,
  ) {
    await this.auth.changePassword(
      user.id,
      req.sessionId ?? "",
      body.currentPassword,
      body.newPassword,
      req.ip ?? null,
    );
    return { ok: true };
  }
}