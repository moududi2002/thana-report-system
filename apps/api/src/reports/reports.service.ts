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
  type CreateReportsResultDto,
  type ExpenseItemDto,
  type ReportDto,
  type ReportHistoryItemDto,
  type ReportSummaryDto,
  type StaffEntryDto,
  type TripEntryDto,
} from "@repo/contracts";
import {
  applyCarry,
  availableActions,
  canEditReport,
  expenseExtraValues,
  formatNum,
  normalizeInput,
  parseNum,
  REPORT_CARRY,
  sessionOf,
  type CreateReportInput,
  type CreateReportsBulkInput,
  type ListReportsQuery,
  type ReportValues,
  type SaveReportInput,
} from "@repo/validation";
import type { ExportData } from "@repo/report-export";
import { AccessScopeService } from "../common/access-scope.service";
import type { AuthUser } from "../common/types/auth-user";
import { DeadlinesService } from "../deadlines/deadlines.service";
import type { Prisma } from "../generated/prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { ReportEngineService } from "./report-engine.service";

export const reportInclude = {
  thana: { select: { id: true, code: true, name: true } },
  expenseItems: { orderBy: { sortOrder: "asc" } },
  staffEntries: { orderBy: { serial: "asc" } },
  tripEntries: { orderBy: { sortOrder: "asc" }, include: { role: true, purpose: true } },
  reviews: { orderBy: { createdAt: "desc" }, take: 1, include: { byUser: { select: { name: true } } } },
} as const;
export type ReportRow = Prisma.ReportGetPayload<{ include: typeof reportInclude }>;

const toItems = (rows: { label: string; amount: { toString(): string } }[]): ExpenseItemDto[] =>
  rows.map((i) => ({ label: i.label, amount: i.amount.toString() }));

@Injectable()
export class ReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly scope: AccessScopeService,
    private readonly engine: ReportEngineService,
    private readonly deadlines: DeadlinesService,
  ) {}

  /** লেখা শুধু থানা অ্যাডমিনের, জমা/অনুমোদনের আগে; শাখা ও সুপার অ্যাডমিন শুধু দেখে */
  private canEdit(actor: AuthUser, status: string): boolean {
    return canEditReport(actor.role as Role, status as ReportStatus);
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

  /** রিপোর্টের বিষয়বস্তু (সংখ্যা, তালিকা) — DTO ও snapshot দুটোতেই একই */
  private content(r: ReportRow) {
    const inputs = (r.data ?? {}) as ReportValues;
    const overrides = (r.overrides ?? {}) as ReportValues;
    const expenseItems = toItems(r.expenseItems);
    const calc = this.engine.finalize(inputs, overrides, expenseExtraValues(expenseItems));
    const staffEntries: StaffEntryDto[] = r.staffEntries.map((s) => ({
      name: s.name,
      thanaCode: s.thanaCode,
      instCategory: s.instCategory ?? "",
      instSubCategory: s.instSubCategory ?? "",
      classYear: s.classYear ?? "",
      subject: s.subject ?? "",
      responsibility: s.responsibility ?? "",
      workerSince: s.workerSince ?? "",
      sector: s.sector ?? "",
      subSector: s.subSector ?? "",
      bloodGroup: s.bloodGroup ?? "",
      district: s.district ?? "",
      upazila: s.upazila ?? "",
    }));
    const tripEntries: TripEntryDto[] = r.tripEntries.map((t) => ({
      roleId: t.roleId,
      purposeId: t.purposeId,
      role: t.role.label,
      purpose: t.purpose.label,
      days: t.days,
      times: t.times,
    }));
    return { inputs, overrides, values: calc.values, expenseItems, staffEntries, tripEntries };
  }

  private toDto(r: ReportRow, actor: AuthUser): ReportDto {
    const review = r.reviews[0];
    return {
      ...this.summary(r),
      ...this.content(r),
      previousReportId: r.previousReportId,
      lastReview: review
        ? { event: review.event, note: review.note, by: review.byUser.name, createdAt: review.createdAt.toISOString() }
        : null,
      deadline: null,
      actions: availableActions(actor.role as Role, r.status),
      editable: this.canEdit(actor, r.status),
    };
  }

  /** DTO + শাখার সময়সীমা */
  private async full(r: ReportRow, actor: AuthUser): Promise<ReportDto> {
    const dto = this.toDto(r, actor);
    dto.deadline = await this.deadlines.get(actor.branchId, r.year, r.month);
    return dto;
  }

  /** অনুমোদনের snapshot-এ যা সংরক্ষিত হয় (অপরিবর্তনীয়) */
  snapshotContent(r: ReportRow, status: string, revision: number, note: string | null): Prisma.InputJsonObject {
    return {
      schema: 1,
      status,
      revision,
      note,
      report: {
        thanaId: r.thanaId,
        thanaCode: r.thana.code,
        thanaName: r.thana.name,
        year: r.year,
        month: r.month,
        sessionLabel: r.sessionLabel,
      },
      ...this.content(r),
    } as unknown as Prisma.InputJsonObject;
  }

  /** অ্যাক্সেস যাচাইসহ রিপোর্ট লোড */
  async loadRow(actor: AuthUser, id: string): Promise<ReportRow> {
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

  /** PDF/Excel-এর জন্য (দেখার অনুমতি থাকলেই) */
  async exportData(actor: AuthUser, id: string): Promise<ExportData> {
    const r = await this.loadRow(actor, id);
    const c = this.content(r);
    return {
      unitName: r.thana.name,
      isBranch: false,
      periodType: "MONTHLY",
      year: r.year,
      periodIndex: r.month,
      sessionLabel: r.sessionLabel,
      values: { ...c.inputs, ...c.values },
      expenseItems: c.expenseItems,
      staffEntries: c.staffEntries,
      tripEntries: c.tripEntries.map(({ role, purpose, days, times }) => ({ role, purpose, days, times })),
    };
  }

  async get(actor: AuthUser, id: string): Promise<ReportDto> {
    return this.full(await this.loadRow(actor, id), actor);
  }

  /** ইতিহাস: প্রতিটি জমা/পর্যালোচনার ধাপ, মন্তব্যসহ */
  async history(actor: AuthUser, id: string): Promise<ReportHistoryItemDto[]> {
    await this.loadRow(actor, id);
    const [reviews, snapshots] = await Promise.all([
      this.prisma.reportReview.findMany({
        where: { reportId: id },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        include: { byUser: { select: { name: true } } },
      }),
      this.prisma.reportSnapshot.findMany({
        where: { reportId: id },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        select: { id: true, revision: true },
      }),
    ]);
    // প্রতিটি ধাপে review ও snapshot একই লেনদেনে তৈরি হয়, তাই ক্রম একই
    return reviews.map((rv, i) => ({
      id: snapshots[i]?.id ?? rv.id,
      event: rv.event,
      revision: snapshots[i]?.revision ?? 0,
      note: rv.note,
      by: rv.byUser.name,
      createdAt: rv.createdAt.toISOString(),
    }));
  }

  /** রিপোর্ট তৈরি শুধু শাখা/সুপার অ্যাডমিন করে; থানা শুধু তথ্য দেয় ও জমা দেয় */
  private assertCanCreate(actor: AuthUser) {
    if (actor.role !== Role.SUPER_ADMIN && actor.role !== Role.BRANCH_ADMIN) {
      throw new ForbiddenException("রিপোর্ট তৈরি করে শাখা; থানা শুধু তথ্য দেয় ও জমা দেয়");
    }
  }

  private async activeTemplateId(): Promise<string> {
    const template = await this.prisma.reportTemplate.findFirst({
      where: { key: "monthly-report", isActive: true },
      orderBy: { version: "desc" },
    });
    if (!template) throw new InternalServerErrorException("রিপোর্ট template নিবন্ধিত নেই (seed চালান)");
    return template.id;
  }

  /** একটি থানার একটি মাসের খসড়া; আগের অনুমোদিত রিপোর্ট থেকে "পূর্বের সংখ্যা" ইত্যাদি লোড */
  private async createOne(actor: AuthUser, thanaId: string, year: number, month: number, templateId: string) {
    const previous = await this.prisma.report.findFirst({
      where: {
        thanaId,
        status: ReportStatus.APPROVED,
        OR: [{ year: { lt: year } }, { year, month: { lt: month } }],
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

    return this.prisma.report.create({
      data: {
        thanaId,
        templateId,
        year,
        month,
        // সেশন ডিসেম্বর–নভেম্বর: ডিসেম্বর ২০২৩-এর রিপোর্ট "সেশন ২০২৪"-এ পড়ে
        sessionLabel: String(sessionOf(year, month)),
        data: carried,
        overrides: {},
        previousReportId: previous?.id ?? null,
        createdById: actor.id,
      },
      include: reportInclude,
    });
  }

  async create(actor: AuthUser, input: CreateReportInput): Promise<ReportDto> {
    this.assertCanCreate(actor);
    const thana = await this.prisma.thana.findFirst({
      where: { id: input.thanaId, branchId: actor.branchId, isActive: true },
    });
    if (!thana) throw new NotFoundException("থানা পাওয়া যায়নি");

    const exists = await this.prisma.report.findUnique({
      where: { thanaId_year_month: { thanaId: thana.id, year: input.year, month: input.month } },
    });
    if (exists) throw new ConflictException("এই থানার এই মাসের রিপোর্ট আগেই তৈরি হয়েছে");

    const created = await this.createOne(actor, thana.id, input.year, input.month, await this.activeTemplateId());
    return this.full(created, actor);
  }

  /** শাখার সব সক্রিয় থানার জন্য একসাথে; যেগুলোর রিপোর্ট আগে থেকে আছে সেগুলো বাদ */
  async createForAll(actor: AuthUser, input: CreateReportsBulkInput): Promise<CreateReportsResultDto> {
    this.assertCanCreate(actor);
    const thanas = await this.prisma.thana.findMany({
      where: { branchId: actor.branchId, isActive: true },
      orderBy: { code: "asc" },
    });
    const existing = await this.prisma.report.findMany({
      where: { year: input.year, month: input.month, thanaId: { in: thanas.map((t) => t.id) } },
      select: { thanaId: true },
    });
    const has = new Set(existing.map((r) => r.thanaId));
    const templateId = await this.activeTemplateId();

    const created: ReportSummaryDto[] = [];
    const skipped: CreateReportsResultDto["skipped"] = [];
    for (const t of thanas) {
      if (has.has(t.id)) {
        skipped.push({ id: t.id, code: t.code, name: t.name });
        continue;
      }
      try {
        created.push(this.summary(await this.createOne(actor, t.id, input.year, input.month, templateId)));
      } catch (e) {
        // একই সময়ে অন্য কেউ তৈরি করে ফেললে (unique) বাদ দিয়ে এগোই
        if ((e as { code?: string }).code === "P2002") skipped.push({ id: t.id, code: t.code, name: t.name });
        else throw e;
      }
    }
    return { created, skipped };
  }

  async save(actor: AuthUser, id: string, input: SaveReportInput): Promise<ReportDto> {
    const report = await this.loadRow(actor, id);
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

    // পেজ ৬: থানা-যোগ করা ব্যয়ের সারি
    let expense: { label: string; amount: string }[] | undefined;
    if (input.expenseItems) {
      expense = [];
      input.expenseItems.forEach((it, i) => {
        const n = parseNum(it.amount);
        if (n === null || n < 0 || n > 1e12) {
          issues.push({ path: `expenseItems.${i}.amount`, message: "টাকার পরিমাণ সঠিক নয়" });
        } else {
          expense!.push({ label: it.label, amount: formatNum(n, 2) });
        }
      });
    }

    // পেজ ৭: কর্মী তালিকা (তারিখ স্বাভাবিক করা)
    const staff = input.staffEntries?.map((s, i) => {
      const d = normalizeInput("date", s.workerSince);
      if (!d.ok) issues.push({ path: `staffEntries.${i}.workerSince`, message: d.error ?? "তারিখ সঠিক নয়" });
      return { ...s, workerSince: d.value };
    });

    // পেজ ৮: সফর — দায়িত্ব/উপলক্ষ্য এই শাখার সঠিক ধরনের অপশন হতে হবে
    const trips = input.tripEntries;
    if (trips) {
      const ids = [...new Set(trips.flatMap((t) => [t.roleId, t.purposeId]))];
      const options = await this.prisma.tripOption.findMany({
        where: { id: { in: ids }, branchId: actor.branchId },
      });
      const kindOf = new Map(options.map((o) => [o.id, o.kind as string]));
      trips.forEach((t, i) => {
        if (kindOf.get(t.roleId) !== "ROLE") issues.push({ path: `tripEntries.${i}.roleId`, message: "দায়িত্ব সঠিক নয়" });
        if (kindOf.get(t.purposeId) !== "PURPOSE") {
          issues.push({ path: `tripEntries.${i}.purposeId`, message: "উপলক্ষ্য সঠিক নয়" });
        }
      });
    }

    if (issues.length) throw new BadRequestException({ message: "কিছু মান সঠিক নয়", issues });

    // সব পরিবর্তন একটি লেনদেনে: হয় সব সংরক্ষিত, নয় কিছুই নয়
    const ops: Prisma.PrismaPromise<unknown>[] = [];
    if (expense) {
      ops.push(
        this.prisma.expenseCustomItem.deleteMany({ where: { reportId: id } }),
        this.prisma.expenseCustomItem.createMany({
          data: expense.map((it, i) => ({ reportId: id, label: it.label, amount: it.amount, sortOrder: i })),
        }),
      );
    }
    if (staff) {
      ops.push(
        this.prisma.staffEntry.deleteMany({ where: { reportId: id } }),
        this.prisma.staffEntry.createMany({
          data: staff.map((s, i) => ({
            reportId: id,
            serial: i + 1,
            thanaCode: report.thana.code,
            name: s.name,
            instCategory: s.instCategory || null,
            instSubCategory: s.instSubCategory || null,
            classYear: s.classYear || null,
            subject: s.subject || null,
            responsibility: s.responsibility || null,
            workerSince: s.workerSince || null,
            sector: s.sector || null,
            subSector: s.subSector || null,
            bloodGroup: s.bloodGroup || null,
            district: s.district || null,
            upazila: s.upazila || null,
          })),
        }),
      );
    }
    if (trips) {
      ops.push(
        this.prisma.tripEntry.deleteMany({ where: { reportId: id } }),
        this.prisma.tripEntry.createMany({
          data: trips.map((t, i) => ({
            reportId: id,
            roleId: t.roleId,
            purposeId: t.purposeId,
            days: t.days,
            times: t.times,
            sortOrder: i,
          })),
        }),
      );
    }
    ops.push(this.prisma.report.update({ where: { id }, data: { data, overrides }, include: reportInclude }));

    const results = await this.prisma.$transaction(ops);
    return this.full(results[results.length - 1] as ReportRow, actor);
  }

  async remove(actor: AuthUser, id: string): Promise<{ ok: true }> {
    const report = await this.loadRow(actor, id);
    if (actor.role !== Role.SUPER_ADMIN && actor.role !== Role.BRANCH_ADMIN) {
      throw new ForbiddenException("রিপোর্ট মুছতে পারে শুধু শাখা");
    }
    if (report.status !== ReportStatus.DRAFT) {
      throw new ForbiddenException("শুধু খসড়া রিপোর্ট মোছা যায়");
    }
    await this.prisma.report.delete({ where: { id } });
    return { ok: true };
  }
}
