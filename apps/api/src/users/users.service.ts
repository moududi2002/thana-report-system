// apps/api/src/users/users.service.ts
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import * as argon2 from "argon2";
import { Role } from "@repo/contracts";
import type { CreateUserInput, UpdateUserInput } from "@repo/validation";
import { SessionService } from "../auth/session.service";
import type { AuthUser } from "../common/types/auth-user";
import { PrismaService } from "../prisma/prisma.service";
import { ThanasService } from "../thanas/thanas.service";

const userSelect = {
  id: true,
  username: true,
  email: true,
  name: true,
  role: true,
  thanaId: true,
  isActive: true,
  lastLoginAt: true,
  createdAt: true,
} as const;

const isUniqueViolation = (e: unknown) => (e as { code?: string }).code === "P2002";

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly thanas: ThanasService,
    private readonly sessions: SessionService,
  ) {}

  /** সুপার অ্যাডমিন সবাইকে; শাখা অ্যাডমিন শুধু থানা অ্যাডমিন ও ভিউয়ারকে পরিচালনা করতে পারবে */
  private assertCanManage(actor: AuthUser, targetRole: Role) {
    if (actor.role === Role.SUPER_ADMIN) return;
    if (
      actor.role === Role.BRANCH_ADMIN &&
      (targetRole === Role.THANA_ADMIN || targetRole === Role.VIEWER)
    ) {
      return;
    }
    throw new ForbiddenException("এই ভূমিকার ইউজার পরিচালনার অনুমতি নেই");
  }

  list(actor: AuthUser) {
    return this.prisma.user.findMany({
      where: { branchId: actor.branchId },
      select: userSelect,
      orderBy: [{ role: "asc" }, { name: "asc" }],
    });
  }

  async create(actor: AuthUser, input: CreateUserInput) {
    this.assertCanManage(actor, input.role);

    const needsThana = input.role === Role.THANA_ADMIN;
    if (needsThana && !input.thanaId) throw new BadRequestException("থানা অ্যাডমিনের জন্য থানা বাছুন");
    const thanaId = input.role === Role.SUPER_ADMIN || input.role === Role.BRANCH_ADMIN ? null : (input.thanaId ?? null);
    if (thanaId) await this.thanas.assertInBranch(actor.branchId, thanaId);

    try {
      return await this.prisma.user.create({
        data: {
          branchId: actor.branchId,
          thanaId,
          username: input.username,
          email: input.email ?? null,
          name: input.name,
          role: input.role,
          passwordHash: await argon2.hash(input.password),
        },
        select: userSelect,
      });
    } catch (e) {
      if (isUniqueViolation(e)) throw new ConflictException("ইউজারনেম বা ইমেইল আগে থেকেই আছে");
      throw e;
    }
  }

  private async findTarget(actor: AuthUser, id: string) {
    const target = await this.prisma.user.findFirst({ where: { id, branchId: actor.branchId } });
    if (!target) throw new NotFoundException("ইউজার পাওয়া যায়নি");
    this.assertCanManage(actor, target.role as Role);
    return target;
  }

  async update(actor: AuthUser, id: string, input: UpdateUserInput) {
    const target = await this.findTarget(actor, id);
    if (input.role) this.assertCanManage(actor, input.role);

    if (target.id === actor.id && (input.isActive === false || (input.role && input.role !== actor.role))) {
      throw new ForbiddenException("নিজের ভূমিকা বা সক্রিয় অবস্থা বদলানো যাবে না");
    }

    const role = (input.role ?? target.role) as Role;
    let thanaId = input.thanaId !== undefined ? input.thanaId : target.thanaId;
    if (role === Role.SUPER_ADMIN || role === Role.BRANCH_ADMIN) thanaId = null;
    if (role === Role.THANA_ADMIN && !thanaId) throw new BadRequestException("থানা অ্যাডমিনের জন্য থানা বাছুন");
    if (thanaId) await this.thanas.assertInBranch(actor.branchId, thanaId);

    try {
      const updated = await this.prisma.user.update({
        where: { id },
        data: {
          name: input.name,
          email: input.email,
          role,
          thanaId,
          isActive: input.isActive,
        },
        select: userSelect,
      });
      if (input.isActive === false || input.role) await this.sessions.revokeAllForUser(id);
      return updated;
    } catch (e) {
      if (isUniqueViolation(e)) throw new ConflictException("ইমেইল আগে থেকেই আছে");
      throw e;
    }
  }

  async resetPassword(actor: AuthUser, id: string, newPassword: string) {
    await this.findTarget(actor, id);
    await this.prisma.user.update({
      where: { id },
      data: { passwordHash: await argon2.hash(newPassword) },
    });
    await this.sessions.revokeAllForUser(id);
    return { ok: true };
  }
}