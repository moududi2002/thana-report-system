// apps/api/src/reports/reports.service.ts
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from "@nestjs/common";
import {
  ReportStatus,
  Role,
  type ExpenseItemDto,
  type ReportDto,
  type ReportSummaryDto,
} from "@repo/contracts";
import {
  applyCarry,
  expenseExtraValues,
  formatNum,
  parseNum,
  REPORT_CARRY,
  type CreateReportInput,
  type ListReportsQuery,
  type ReportValues,
  type SaveReportInput,
} from "@repo/validation";
import { AccessScopeService } from "../common/access-scope.service";
import type { AuthUser } from "../common/types/auth-user";
import type { Prisma } from "../generated/prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { ReportEngineService } from "./report-engine.service";

const reportInclude = {
  thana: { select: { id: true, code: true, name: true } },
  expenseItems: { orderBy: { sortOrder: "asc" } },
} as const;
type ReportRow = Prisma.ReportGetPayload<{ include: typeof reportInclude }>;

const EDITABLE: string[] = [ReportStatus.DRAFT, ReportStatus.REVISION_REQUESTED];

const toItems = (rows: { label: string; amount: { toString(): string } }[]): ExpenseItemDto[] =>
  rows.map((i) => ({ label: i.label, amount: i.amount.toString() }));

@Injectable()
export class ReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly scope: AccessScopeService,
    private readonly engine: ReportEngineService,
  ) {}

  private canEdit(actor: AuthUser, status: string): boolean {
    return actor.role !== Role.VIEWER && EDITABLE.includes(status);
  }

  private summary(r: ReportRow): ReportSummaryDto {
    return {
      id: r.id,
      thanaId: r.thanaId,
      thana: r.thana,
      year: r.year,
      month: r.month,
      sessionLabel: r.sessionLabel,
      status: r.status,
      revision: r.revision,
      updatedAt: r.updatedAt.toISOString(),
      submittedAt: r.submittedAt?.toISOString() ?? null,
      approvedAt: r.approvedAt?.toISOString() ?? null,
    };
  }

  private toDto(r: ReportRow, actor: AuthUser): ReportDto {
    const inputs = (r.data ?? {}) as ReportValues;
    const overrides = (r.overrides ?? {}) as ReportValues;
    const expenseItems = toItems(r.expenseItems);
    const calc = this.engine.finalize(inputs, overrides, expenseExtraValues(expenseItems));
    return {
      ...this.summary(r),
      inputs,
      values: calc.values,
      overrides,
      expenseItems,
      previousReportId: r.previousReportId,
      editable: this.canEdit(actor, r.status),
    };
  }

  private async load(actor: AuthUser, id: string): Promise<ReportRow> {
    const r = await this.prisma.report.findUnique({ where: { id }, include: reportInclude });
    if (!r) throw new NotFoundException("রিপোর্ট পাওয়া যায়নি");
    this.scope.assertThanaAccess(actor, r.thanaId);
    const thana = await this.prisma.thana.findUnique({ where: { id: r.thanaId } });
    if (!thana || thana.branchId !== actor.branchId) throw new NotFoundException("রিপোর্ট পাওয়া যায়নি");
    return r;
  }

  async list(actor: AuthUser, q: ListReportsQuery): Promise<ReportSummaryDto[]> {
    const rows = await this.prisma.report.findMany({
      where: {
        thana: this.scope.thanaWhere(actor),
        ...(q.thanaId ? { thanaId: q.thanaId } : {}),
        ...(q.year ? { year: q.year } : {}),
        ...(q.month ? { month: q.month } : {}),
        ...(q.status ? { status: q.status } : {}),
      },
      include: reportInclude,
      orderBy: [{ year: "desc" }, { month: "desc" }, { thana: { code: "asc" } }],
      take: 300,
    });
    return rows.map((r) => this.summary(r));
  }

  async get(actor: AuthUser, id: string): Promise<ReportDto> {
    return this.toDto(await this.load(actor, id), actor);
  }

  async create(actor: AuthUser, input: CreateReportInput): Promise<ReportDto> {
    const thanaId = actor.thanaId ?? input.thanaId;
    if (!thanaId) throw new BadRequestException("থানা বাছুন");
    this.scope.assertThanaAccess(actor, thanaId);

    const thana = await this.prisma.thana.findFirst({
      where: { id: thanaId, branchId: actor.branchId, isActive: true },
    });
    if (!thana) throw new NotFoundException("থানা পাওয়া যায়নি");

    const exists = await this.prisma.report.findUnique({
      where: { thanaId_year_month: { thanaId, year: input.year, month: input.month } },
    });
    if (exists) throw new ConflictException("এই থানার এই মাসের রিপোর্ট আগেই তৈরি হয়েছে");

    const template = await this.prisma.reportTemplate.findFirst({
      where: { key: "monthly-report", isActive: true },
      orderBy: { version: "desc" },
    });
    if (!template) throw new InternalServerErrorException("রিপোর্ট template নিবন্ধিত নেই (seed চালান)");

    // সবচেয়ে সাম্প্রতিক আগের অনুমোদিত রিপোর্ট থেকে "পূর্বের সংখ্যা", গত মাসের উদ্বৃত্ত ইত্যাদি লোড
    const previous = await this.prisma.report.findFirst({
      where: {
        thanaId,
        status: ReportStatus.APPROVED,
        OR: [{ year: { lt: input.year } }, { year: input.year, month: { lt: input.month } }],
      },
      orderBy: [{ year: "desc" }, { month: "desc" }],
      include: { expenseItems: true },
    });
    let carried: ReportValues = {};
    if (previous) {
      const prevFinal = this.engine.finalize(
        (previous.data ?? {}) as ReportValues,
        (previous.overrides ?? {}) as ReportValues,
        expenseExtraValues(toItems(previous.expenseItems)),
      ).values;
      carried = applyCarry(prevFinal, REPORT_CARRY);
    }

    const created = await this.prisma.report.create({
      data: {
        thanaId,
        templateId: template.id,
        year: input.year,
        month: input.month,
        sessionLabel: input.sessionLabel ?? String(input.year),
        data: carried,
        overrides: {},
        previousReportId: previous?.id ?? null,
        createdById: actor.id,
      },
      include: reportInclude,
    });
    return this.toDto(created, actor);
  }

  async save(actor: AuthUser, id: string, input: SaveReportInput): Promise<ReportDto> {
    const report = await this.load(actor, id);
    if (!this.canEdit(actor, report.status)) {
      throw new ForbiddenException("এই রিপোর্ট এখন সম্পাদনা করা যাবে না");
    }
    if (input.baseUpdatedAt && new Date(input.baseUpdatedAt).getTime() !== report.updatedAt.getTime()) {
      throw new ConflictException("রিপোর্টটি অন্য জায়গা থেকে পরিবর্তিত হয়েছে; পাতাটি রিফ্রেশ করুন");
    }

    const data = { ...((report.data ?? {}) as ReportValues) };
    const overrides = { ...((report.overrides ?? {}) as ReportValues) };
    const issues: { path: string; message: string }[] = [];

    for (const [key, raw] of Object.entries(input.values ?? {})) {
      if (!this.engine.isInput(key)) {
        issues.push({ path: key, message: "অজানা ঘর" });
      } else if (this.engine.isFormula(key)) {
        issues.push({ path: key, message: "এটি স্বয়ংক্রিয় ঘর; হাতে বদলাতে override ব্যবহার করুন" });
      } else {
        const r = this.engine.normalize(key, raw);
        if (!r.ok) issues.push({ path: key, message: r.error ?? "মান সঠিক নয়" });
        else if (r.value === "") delete data[key];
        else data[key] = r.value;
      }
    }

    for (const [key, raw] of Object.entries(input.overrides ?? {})) {
      if (!this.engine.isFormula(key)) {
        issues.push({ path: key, message: "এই ঘর স্বয়ংক্রিয় নয়, override চলবে না" });
      } else if (raw === null || raw.trim() === "") {
        delete overrides[key];
      } else {
        const r = this.engine.normalize(key, raw);
        if (!r.ok) issues.push({ path: key, message: r.error ?? "মান সঠিক নয়" });
        else overrides[key] = r.value;
      }
    }

    // থানা-যোগ করা ব্যয়ের সারি (তালিকা দিলে পুরোটা বদলে যায়)
    let items: { label: string; amount: string }[] | undefined;
    if (input.expenseItems) {
      items = [];
      input.expenseItems.forEach((it, i) => {
        const n = parseNum(it.amount);
        if (n === null || n < 0 || n > 1e12) {
          issues.push({ path: `expenseItems.${i}.amount`, message: "টাকার পরিমাণ সঠিক নয়" });
        } else {
          items!.push({ label: it.label, amount: formatNum(n, 2) });
        }
      });
    }

    if (issues.length) throw new BadRequestException({ message: "কিছু মান সঠিক নয়", issues });

    const updated = items
      ? (
          await this.prisma.$transaction([
            this.prisma.expenseCustomItem.deleteMany({ where: { reportId: id } }),
            this.prisma.expenseCustomItem.createMany({
              data: items.map((it, i) => ({ reportId: id, label: it.label, amount: it.amount, sortOrder: i })),
            }),
            this.prisma.report.update({ where: { id }, data: { data, overrides }, include: reportInclude }),
          ])
        )[2]
      : await this.prisma.report.update({ where: { id }, data: { data, overrides }, include: reportInclude });

    return this.toDto(updated, actor);
  }

  async remove(actor: AuthUser, id: string): Promise<{ ok: true }> {
    const report = await this.load(actor, id);
    if (report.status !== ReportStatus.DRAFT) {
      throw new ForbiddenException("শুধু খসড়া রিপোর্ট মোছা যায়");
    }
    await this.prisma.report.delete({ where: { id } });
    return { ok: true };
  }
}