// apps/api/src/auth/auth.service.ts
import { Injectable, NotFoundException, UnauthorizedException } from "@nestjs/common";
import * as argon2 from "argon2";
import { randomBytes } from "node:crypto";
import { AuditService } from "../audit/audit.service";
import { PrismaService } from "../prisma/prisma.service";
import { LoginThrottle } from "./login-throttle";
import { SessionService } from "./session.service";

@Injectable()
export class AuthService {
  /** ইউজার না থাকলেও একই সময় লাগানোর জন্য (timing attack ঠেকাতে) */
  private readonly dummyHash = argon2.hash(randomBytes(16).toString("hex"));

  constructor(
    private readonly prisma: PrismaService,
    private readonly sessions: SessionService,
    private readonly throttle: LoginThrottle,
    private readonly audit: AuditService,
  ) {}

  async login(username: string, password: string, ip: string | null, userAgent: string | null) {
    const key = `${ip ?? "?"}|${username.toLowerCase()}`;
    this.throttle.assertAllowed(key);

    const user = await this.prisma.user.findUnique({ where: { username } });
    const hash = user?.passwordHash ?? (await this.dummyHash);
    const ok = await argon2.verify(hash, password).catch(() => false);

    if (!user || !user.isActive || !ok) {
      this.throttle.fail(key);
      await this.audit.log({
        userId: user?.id ?? null,
        action: "LOGIN_FAILED",
        entity: "auth",
        meta: { username },
        ip,
      });
      throw new UnauthorizedException("ইউজারনেম বা পাসওয়ার্ড ভুল");
    }

    this.throttle.success(key);
    const session = await this.sessions.create(user.id, ip, userAgent);
    await this.prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    await this.audit.log({ userId: user.id, action: "LOGIN_SUCCESS", entity: "auth", ip });

    return { ...session, csrf: randomBytes(24).toString("base64url"), userId: user.id };
  }

  async me(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        name: true,
        email: true,
        role: true,
        branchId: true,
        thanaId: true,
        thana: { select: { id: true, code: true, name: true } },
        branch: { select: { id: true, name: true } },
      },
    });
    if (!user) throw new NotFoundException();
    return user;
  }

  async logout(userId: string, sessionId: string, ip: string | null) {
    await this.sessions.revoke(sessionId);
    await this.audit.log({ userId, action: "LOGOUT", entity: "auth", ip });
  }

  async changePassword(
    userId: string,
    sessionId: string,
    currentPassword: string,
    newPassword: string,
    ip: string | null,
  ) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user || !(await argon2.verify(user.passwordHash, currentPassword).catch(() => false))) {
      throw new UnauthorizedException("বর্তমান পাসওয়ার্ড ভুল");
    }
    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash: await argon2.hash(newPassword) },
    });
    await this.sessions.revokeAllForUser(userId, sessionId);
    await this.audit.log({ userId, action: "PASSWORD_CHANGED", entity: "auth", ip });
  }
}