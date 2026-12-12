// apps/api/src/deadlines/deadlines.service.ts
import { Injectable } from "@nestjs/common";
import type { ReportDeadlineDto } from "@repo/contracts";
import type { UpsertDeadlineInput } from "@repo/validation";
import type { AuthUser } from "../common/types/auth-user";
import { PrismaService } from "../prisma/prisma.service";

const toDto = (d: {
  year: number;
  month: number;
  submissionDeadline: Date;
  correctionDeadline: Date | null;
}): ReportDeadlineDto => ({
  year: d.year,
  month: d.month,
  submissionDeadline: d.submissionDeadline.toISOString(),
  correctionDeadline: d.correctionDeadline?.toISOString() ?? null,
});

@Injectable()
export class DeadlinesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(actor: AuthUser, year: number): Promise<ReportDeadlineDto[]> {
    const rows = await this.prisma.reportDeadline.findMany({
      where: { branchId: actor.branchId, year },
      orderBy: { month: "asc" },
    });
    return rows.map(toDto);
  }

  async get(branchId: string, year: number, month: number): Promise<ReportDeadlineDto | null> {
    const row = await this.prisma.reportDeadline.findUnique({
      where: { branchId_year_month: { branchId, year, month } },
    });
    return row ? toDto(row) : null;
  }

  async upsert(actor: AuthUser, input: UpsertDeadlineInput): Promise<ReportDeadlineDto> {
    const submissionDeadline = new Date(input.submissionDeadline);
    const correctionDeadline = input.correctionDeadline ? new Date(input.correctionDeadline) : null;
    const row = await this.prisma.reportDeadline.upsert({
      where: { branchId_year_month: { branchId: actor.branchId, year: input.year, month: input.month } },
      update: { submissionDeadline, correctionDeadline },
      create: {
        branchId: actor.branchId,
        year: input.year,
        month: input.month,
        submissionDeadline,
        correctionDeadline,
      },
    });
    return toDto(row);
  }

  async remove(actor: AuthUser, year: number, month: number): Promise<{ ok: true }> {
    await this.prisma.reportDeadline.deleteMany({ where: { branchId: actor.branchId, year, month } });
    return { ok: true };
  }
}
