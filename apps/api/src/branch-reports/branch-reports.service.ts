// apps/api/src/branch-reports/branch-reports.service.ts
import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import {
  PeriodType,
  type BranchExtrasDto,
  type BranchReportDto,
  type BranchReportSummaryDto,
  type ExpenseItemDto,
  type ReportSnapshotContent,
  type StaffEntryDto,
} from "@repo/contracts";
import {
  aggModeOf,
  aggregatePeriod,
  aggregateThanas,
  expenseExtraValues,
  mergeExpenseItems,
  periodMonths,
  sessionOf,
  REPORT_FORMULAS,
  SECTIONS,
  type AggOutput,
  type GenerateBranchReportInput,
  type ListBranchReportsQuery,
  type SaveBranchExtrasInput,
  type ThanaAggInput,
  type YearMonth,
  ymKey,
} from "@repo/validation";
import type { ExportData } from "@repo/report-export";
import type { AuthUser } from "../common/types/auth-user";
import type { Prisma } from "../generated/prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { ReportEngineService } from "../reports/report-engine.service";

/** BranchReport.data (Json) এর গঠন */
interface BranchData {
  inputs: Record<string, string>;
  overrides: Record<string, string>;
  values: Record<string, string>;
  expenseItems: ExpenseItemDto[];
  staffEntries: StaffEntryDto[];
  months: number[];
  missingThanas: { id: string; code: number; name: string }[];
}

const rowInclude = { generatedBy: { select: { name: true } } } as const;
type Row = Prisma.BranchReportGetPayload<{ include: typeof rowInclude }>;

const PAGE9_KEYS = new Set((SECTIONS.find((s) => s.page === 9)?.lists ?? []).map((l) => l.key));

@Injectable()
export class BranchReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly engine: ReportEngineService,
  ) {}

  /** থানা-সীমাবদ্ধ ইউজার শাখার সমষ্টিগত রিপোর্ট দেখতে পারে না */
  private assertBranchLevel(actor: AuthUser) {
    if (actor.thanaId) throw new ForbiddenException("শাখার রিপোর্ট শুধু শাখা-স্তরের ইউজার দেখতে পারে");
  }

  private summary(r: Row): BranchReportSummaryDto {
    return {
      id: r.id,
      periodType: r.periodType as PeriodType,
      year: r.year,
      periodIndex: r.periodIndex,
      thanasTotal: r.thanasTotal,
      thanasIncluded: r.thanasIncluded,
      generatedAt: r.generatedAt.toISOString(),
    };
  }

  private toDto(r: Row): BranchReportDto {
    const d = (r.data ?? {}) as unknown as BranchData;
    return {
      ...this.summary(r),
      months: d.months ?? [],
      missingThanas: d.missingThanas ?? [],
      inputs: d.inputs ?? {},
      overrides: d.overrides ?? {},
      values: d.values ?? {},
      expenseItems: d.expenseItems ?? [],
      staffEntries: d.staffEntries ?? [],
      extras: (r.extras ?? null) as unknown as BranchExtrasDto | null,
      generatedBy: r.generatedBy.name,
    };
  }

  async list(actor: AuthUser, q: ListBranchReportsQuery): Promise<BranchReportSummaryDto[]> {
    this.assertBranchLevel(actor);
    const rows = await this.prisma.branchReport.findMany({
      where: {
        branchId: actor.branchId,
        ...(q.year ? { year: q.year } : {}),
        ...(q.periodType ? { periodType: q.periodType } : {}),
      },
      include: rowInclude,
      orderBy: [{ year: "desc" }, { periodType: "asc" }, { periodIndex: "desc" }],
      take: 200,
    });
    return rows.map((r) => this.summary(r));
  }

  private async load(actor: AuthUser, id: string): Promise<Row> {
    this.assertBranchLevel(actor);
    const r = await this.prisma.branchReport.findFirst({
      where: { id, branchId: actor.branchId },
      include: rowInclude,
    });
    if (!r) throw new NotFoundException("রিপোর্ট পাওয়া যায়নি");
    return r;
  }

  /** PDF/Excel-এর জন্য: সমষ্টির সংখ্যা + শাখার নিজের লেখা পেজ ৮ ও ৯ */
  async exportData(actor: AuthUser, id: string): Promise<ExportData> {
    const r = this.toDto(await this.load(actor, id));
    const branch = await this.prisma.branch.findUniqueOrThrow({ where: { id: actor.branchId } });
    const extras = r.extras ?? { tripEntries: [], lists: {} };
    const ids = [...new Set(extras.tripEntries.flatMap((t) => [t.roleId, t.purposeId]))];
    const options = ids.length ? await this.prisma.tripOption.findMany({ where: { id: { in: ids } } }) : [];
    const label = new Map<string, string>(options.map((o) => [o.id, o.label]));
    const session =
      r.periodType === PeriodType.MONTHLY ? sessionOf(r.year, r.periodIndex) : r.year;
    return {
      unitName: branch.name,
      isBranch: true,
      periodType: r.periodType,
      year: r.year,
      periodIndex: r.periodIndex,
      sessionLabel: String(session),
      values: { ...r.inputs, ...r.values, ...extras.lists },
      expenseItems: r.expenseItems,
      staffEntries: r.staffEntries,
      tripEntries: extras.tripEntries.map((t) => ({
        role: label.get(t.roleId) ?? "",
        purpose: label.get(t.purposeId) ?? "",
        days: t.days,
        times: t.times,
      })),
      thanaCount: { total: r.thanasTotal, included: r.thanasIncluded },
    };
  }

  async get(actor: AuthUser, id: string): Promise<BranchReportDto> {
    return this.toDto(await this.load(actor, id));
  }

  /** প্রতিটি রিপোর্টের সর্বশেষ APPROVED snapshot (বর্তমানে অনুমোদিত অবস্থায় থাকা রিপোর্টের) */
  private async approvedContents(branchId: string, months: YearMonth[]) {
    // সেশনের সময়কাল দুই ক্যালেন্ডার বছর ছুঁতে পারে (ডিসেম্বর আগের বছরের), তাই সাল-মাস জোড়া ধরে খোঁজা
    const byYear = new Map<number, number[]>();
    for (const m of months) byYear.set(m.year, [...(byYear.get(m.year) ?? []), m.month]);
    const snaps = await this.prisma.reportSnapshot.findMany({
      where: {
        event: "APPROVED",
        report: {
          status: "APPROVED",
          thana: { branchId },
          OR: [...byYear].map(([year, ms]) => ({ year, month: { in: ms } })),
        },
      },
      orderBy: [{ createdAt: "desc" }],
      select: {
        reportId: true,
        content: true,
        report: { select: { year: true, month: true, thanaId: true, thana: { select: { code: true } } } },
      },
    });
    const seen = new Set<string>();
    const out: {
      reportId: string;
      year: number;
      month: number;
      thanaId: string;
      thanaCode: number;
      content: ReportSnapshotContent;
    }[] = [];
    for (const s of snaps) {
      if (seen.has(s.reportId)) continue;
      seen.add(s.reportId);
      out.push({
        reportId: s.reportId,
        year: s.report.year,
        month: s.report.month,
        thanaId: s.report.thanaId,
        thanaCode: s.report.thana.code,
        content: s.content as unknown as ReportSnapshotContent,
      });
    }
    return out.sort((a, b) => ymKey(a) - ymKey(b) || a.thanaCode - b.thanaCode);
  }

  async generate(actor: AuthUser, input: GenerateBranchReportInput): Promise<BranchReportDto> {
    this.assertBranchLevel(actor);
    const months = periodMonths(input.periodType, input.year, input.periodIndex);
    if (!months) throw new BadRequestException("সময়কাল সঠিক নয়");

    const items = await this.approvedContents(actor.branchId, months);
    if (items.length === 0) throw new BadRequestException("এই সময়ে কোনো অনুমোদিত রিপোর্ট নেই");

    const numericKeys = this.engine.numericInputKeys();
    const toAgg = (c: ReportSnapshotContent): ThanaAggInput => ({
      inputs: c.inputs ?? {},
      overrides: c.overrides ?? {},
      values: c.values ?? {},
      extra: expenseExtraValues(c.expenseItems ?? []),
    });

    // মাসওয়ারি থানা-যোগ (ক্রম অনুযায়ী: সেশনে ডিসেম্বর প্রথমে)
    const sameMonth = (a: YearMonth, b: YearMonth) => a.year === b.year && a.month === b.month;
    const monthsWithData = months.filter((m) => items.some((i) => sameMonth(i, m)));
    const monthly = monthsWithData.map((m) =>
      aggregateThanas(
        items.filter((i) => sameMonth(i, m)).map((i) => toAgg(i.content)),
        numericKeys,
        REPORT_FORMULAS,
      ),
    );

    const result: AggOutput =
      input.periodType === PeriodType.MONTHLY
        ? monthly[0]!
        : aggregatePeriod(
            monthly.map((m) => ({ inputs: m.inputs, extra: m.extra })),
            numericKeys,
            REPORT_FORMULAS,
            aggModeOf,
          );

    // থানার কভারেজ
    const thanas = await this.prisma.thana.findMany({ where: { branchId: actor.branchId } });
    const includedIds = new Set(items.map((i) => i.thanaId));
    const counted = thanas.filter((t) => t.isActive || includedIds.has(t.id));
    const missingThanas = counted
      .filter((t) => !includedIds.has(t.id))
      .sort((a, b) => a.code - b.code)
      .map((t) => ({ id: t.id, code: t.code, name: t.name }));

    const data: BranchData = {
      inputs: result.inputs,
      overrides: result.overrides,
      values: result.values,
      expenseItems: mergeExpenseItems(items.map((i) => i.content.expenseItems ?? [])),
      staffEntries: items.flatMap((i) => i.content.staffEntries ?? []),
      months: monthsWithData.map((m) => m.month),
      missingThanas,
    };

    const common = {
      data: data as unknown as Prisma.InputJsonObject,
      thanasIncluded: includedIds.size,
      thanasTotal: counted.length,
      sourceReportIds: items.map((i) => i.reportId),
      generatedById: actor.id,
      generatedAt: new Date(),
    };
    const row = await this.prisma.branchReport.upsert({
      where: {
        branchId_periodType_year_periodIndex: {
          branchId: actor.branchId,
          periodType: input.periodType,
          year: input.year,
          periodIndex: input.periodIndex,
        },
      },
      // হালনাগাদে শাখার নিজের লেখা (extras) অক্ষুণ্ণ থাকে
      update: common,
      create: {
        ...common,
        branchId: actor.branchId,
        periodType: input.periodType,
        year: input.year,
        periodIndex: input.periodIndex,
      },
      include: rowInclude,
    });
    return this.toDto(row);
  }

  /** শাখার নিজের লেখা: পেজ ৮ (সফর) ও পেজ ৯ (মন্তব্য তালিকা) */
  async saveExtras(actor: AuthUser, id: string, input: SaveBranchExtrasInput): Promise<BranchReportDto> {
    const row = await this.load(actor, id);
    const issues: { path: string; message: string }[] = [];

    for (const key of Object.keys(input.lists ?? {})) {
      if (!PAGE9_KEYS.has(key)) issues.push({ path: `lists.${key}`, message: "অজানা তালিকা" });
    }

    if (input.tripEntries?.length) {
      const ids = [...new Set(input.tripEntries.flatMap((t) => [t.roleId, t.purposeId]))];
      const options = await this.prisma.tripOption.findMany({ where: { id: { in: ids }, branchId: actor.branchId } });
      const kindOf = new Map(options.map((o) => [o.id, o.kind as string]));
      input.tripEntries.forEach((t, i) => {
        if (kindOf.get(t.roleId) !== "ROLE") issues.push({ path: `tripEntries.${i}.roleId`, message: "দায়িত্ব সঠিক নয়" });
        if (kindOf.get(t.purposeId) !== "PURPOSE") {
          issues.push({ path: `tripEntries.${i}.purposeId`, message: "উপলক্ষ্য সঠিক নয়" });
        }
      });
    }
    if (issues.length) throw new BadRequestException({ message: "কিছু মান সঠিক নয়", issues });

    const current = (row.extras ?? { tripEntries: [], lists: {} }) as unknown as BranchExtrasDto;
    const lists = { ...current.lists, ...(input.lists ?? {}) };
    for (const [k, v] of Object.entries(lists)) if (!v.trim()) delete lists[k];
    const extras: BranchExtrasDto = {
      tripEntries: input.tripEntries ?? current.tripEntries ?? [],
      lists,
    };

    const updated = await this.prisma.branchReport.update({
      where: { id },
      data: { extras: extras as unknown as Prisma.InputJsonObject },
      include: rowInclude,
    });
    return this.toDto(updated);
  }
}
