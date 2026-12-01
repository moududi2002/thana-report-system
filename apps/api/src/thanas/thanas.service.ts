// apps/api/src/thanas/thanas.service.ts
import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import type { CreateThanaInput, UpdateThanaInput } from "@repo/validation";
import { AccessScopeService } from "../common/access-scope.service";
import type { AuthUser } from "../common/types/auth-user";
import { PrismaService } from "../prisma/prisma.service";

const isUniqueViolation = (e: unknown) => (e as { code?: string }).code === "P2002";

@Injectable()
export class ThanasService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly scope: AccessScopeService,
  ) {}

  list(actor: AuthUser, includeInactive: boolean) {
    return this.prisma.thana.findMany({
      where: { ...this.scope.thanaWhere(actor), ...(includeInactive ? {} : { isActive: true }) },
      orderBy: { code: "asc" },
    });
  }

  async get(actor: AuthUser, id: string) {
    this.scope.assertThanaAccess(actor, id);
    const thana = await this.prisma.thana.findFirst({ where: { id, branchId: actor.branchId } });
    if (!thana) throw new NotFoundException("থানা পাওয়া যায়নি");
    return thana;
  }

  async create(actor: AuthUser, input: CreateThanaInput) {
    try {
      return await this.prisma.thana.create({
        data: { branchId: actor.branchId, code: input.code, name: input.name },
      });
    } catch (e) {
      if (isUniqueViolation(e)) throw new ConflictException("এই কোড বা নামে থানা আগে থেকেই আছে");
      throw e;
    }
  }

  async update(actor: AuthUser, id: string, input: UpdateThanaInput) {
    await this.get(actor, id);
    try {
      return await this.prisma.thana.update({ where: { id }, data: input });
    } catch (e) {
      if (isUniqueViolation(e)) throw new ConflictException("এই কোড বা নামে থানা আগে থেকেই আছে");
      throw e;
    }
  }

  async assertInBranch(branchId: string, thanaId: string) {
    const t = await this.prisma.thana.findFirst({ where: { id: thanaId, branchId } });
    if (!t) throw new NotFoundException("থানা পাওয়া যায়নি");
  }
}