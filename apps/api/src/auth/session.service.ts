// apps/api/src/auth/session.service.ts
import { Injectable } from "@nestjs/common";
import { createHash, randomBytes } from "node:crypto";
import type { Role } from "@repo/contracts";
import { env } from "../config/env";
import { PrismaService } from "../prisma/prisma.service";
import type { AuthUser } from "../common/types/auth-user";

const TOUCH_INTERVAL_MS = 5 * 60 * 1000;

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

@Injectable()
export class SessionService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, ip: string | null, userAgent: string | null) {
    const token = randomBytes(32).toString("base64url");
    const expiresAt = new Date(Date.now() + env.SESSION_TTL_DAYS * 86_400_000);
    await this.prisma.session.create({
      data: { userId, tokenHash: hashToken(token), ip, userAgent, expiresAt },
    });
    return { token, expiresAt };
  }

  async validate(token: string): Promise<{ user: AuthUser; sessionId: string } | null> {
    const session = await this.prisma.session.findUnique({
      where: { tokenHash: hashToken(token) },
      include: { user: true },
    });
    if (!session || session.revokedAt || session.expiresAt < new Date()) return null;
    if (!session.user.isActive) return null;

    if (Date.now() - session.lastSeenAt.getTime() > TOUCH_INTERVAL_MS) {
      await this.prisma.session.update({
        where: { id: session.id },
        data: { lastSeenAt: new Date() },
      });
    }

    const u = session.user;
    return {
      sessionId: session.id,
      user: {
        id: u.id,
        username: u.username,
        name: u.name,
        role: u.role as Role,
        branchId: u.branchId,
        thanaId: u.thanaId,
      },
    };
  }

  async revoke(sessionId: string) {
    await this.prisma.session.updateMany({
      where: { id: sessionId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async revokeAllForUser(userId: string, exceptSessionId?: string) {
    await this.prisma.session.updateMany({
      where: {
        userId,
        revokedAt: null,
        ...(exceptSessionId ? { id: { not: exceptSessionId } } : {}),
      },
      data: { revokedAt: new Date() },
    });
  }
}