// apps/api/src/reports/report-workflow.service.ts
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
} from "@nestjs/common";
import { ReportStatus, Role, WorkflowAction, type ReportDto } from "@repo/contracts";
import { canDo, eventOf, nextStatus, noteRequired } from "@repo/validation";
import { AuditService } from "../audit/audit.service";
import type { AuthUser } from "../common/types/auth-user";
import { DeadlinesService } from "../deadlines/deadlines.service";
import { PrismaService } from "../prisma/prisma.service";
import { reportInclude, ReportsService, type ReportRow } from "./reports.service";

const fmt = (iso: string) =>
  new Date(iso).toLocaleString("bn-BD", { timeZone: "Asia/Dhaka", dateStyle: "medium", timeStyle: "short" });

@Injectable()
export class ReportWorkflowService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly reports: ReportsService,
    private readonly deadlines: DeadlinesService,
    private readonly audit: AuditService,
  ) {}

  /** খালি রিপোর্ট জমা নয় */
  private assertNotEmpty(r: ReportRow) {
    const data = (r.data ?? {}) as Record<string, string>;
    if (
      Object.keys(data).length === 0 &&
      r.expenseItems.length === 0 &&
      r.staffEntries.length === 0 &&
      r.tripEntries.length === 0
    ) {
      throw new BadRequestException("খালি রিপোর্ট জমা দেওয়া যাবে না");
    }
  }

  /** জমার সময়সীমা (জমা শুধু থানা অ্যাডমিন দেয়; সময় বাড়াতে শাখা সময়সীমা পাতা থেকে বদলায়) */
  private async assertDeadline(actor: AuthUser, r: ReportRow) {
    if (actor.role !== Role.THANA_ADMIN) return;
    const dl = await this.deadlines.get(actor.branchId, r.year, r.month);
    if (!dl) return;
    const now = Date.now();
    if (r.status === ReportStatus.DRAFT && now > new Date(dl.submissionDeadline).getTime()) {
      throw new ForbiddenException(
        `জমা দেওয়ার সময়সীমা (${fmt(dl.submissionDeadline)}) শেষ হয়েছে। সময় বাড়াতে শাখার সাথে যোগাযোগ করুন।`,
      );
    }
    if (r.status !== ReportStatus.DRAFT && dl.correctionDeadline && now > new Date(dl.correctionDeadline).getTime()) {
      throw new ForbiddenException(
        `সংশোধনের সময়সীমা (${fmt(dl.correctionDeadline)}) শেষ হয়েছে। সময় বাড়াতে শাখার সাথে যোগাযোগ করুন।`,
      );
    }
  }

  async perform(
    actor: AuthUser,
    id: string,
    action: WorkflowAction,
    note: string | undefined,
    ip: string | null,
  ): Promise<ReportDto> {
    const report = await this.reports.loadRow(actor, id);
    const from = report.status as ReportStatus;
    const to = nextStatus(from, action);
    if (!to) throw new ConflictException("এই অবস্থায় এই কাজ করা যায় না");
    if (!canDo(actor.role as Role, action, from)) throw new ForbiddenException("এই কাজের অনুমতি আপনার নেই");

    const cleanNote = note?.trim() || null;
    if (noteRequired(action) && !cleanNote) {
      throw new BadRequestException({
        message: "কারণ/মন্তব্য লিখুন",
        issues: [{ path: "note", message: "কারণ/মন্তব্য লিখুন" }],
      });
    }
    if (action === WorkflowAction.SUBMIT) {
      this.assertNotEmpty(report);
      await this.assertDeadline(actor, report);
    }

    const event = eventOf(action);
    const revision = action === WorkflowAction.SUBMIT ? report.revision + 1 : report.revision;
    const now = new Date();

    await this.prisma.$transaction(async (tx) => {
      // "আমি যে অবস্থা দেখেছি সেটাই আছে" শর্তে বদল: দুজন একসাথে চাপলে একজনই সফল
      const res = await tx.report.updateMany({
        where: { id, status: from },
        data: {
          status: to,
          revision,
          ...(action === WorkflowAction.SUBMIT ? { submittedAt: now } : {}),
          approvedAt: action === WorkflowAction.APPROVE ? now : null,
          approvedById: action === WorkflowAction.APPROVE ? actor.id : null,
        },
      });
      if (res.count !== 1) throw new ConflictException("রিপোর্টের অবস্থা ইতিমধ্যে বদলেছে; পাতা রিফ্রেশ করুন");

      // লেনদেনের ভেতরের সর্বশেষ অবস্থা থেকে snapshot (অপরিবর্তনীয়)
      const fresh = await tx.report.findUniqueOrThrow({ where: { id }, include: reportInclude });
      await tx.reportReview.create({ data: { reportId: id, byUserId: actor.id, event, note: cleanNote } });
      await tx.reportSnapshot.create({
        data: {
          reportId: id,
          revision,
          event,
          byUserId: actor.id,
          content: this.reports.snapshotContent(fresh, to, revision, cleanNote),
        },
      });
    });

    await this.audit.log({
      userId: actor.id,
      action: `REPORT_${action}`,
      entity: "report",
      entityId: id,
      meta: { from, to, revision, ...(cleanNote ? { note: cleanNote } : {}) },
      ip,
    });

    return this.reports.get(actor, id);
  }
}
