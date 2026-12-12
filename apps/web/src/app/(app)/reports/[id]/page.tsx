// apps/web/src/app/(app)/reports/[id]/page.tsx
"use client";

import { monthNameBn, reportStatusLabelBn } from "@repo/contracts";
import { Badge, Button, Card, cn, IslamicStar, Spinner } from "@repo/ui";
import { SECTIONS } from "@repo/validation";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { LuArrowLeft, LuCheck, LuCircleAlert, LuLock, LuSave } from "react-icons/lu";
import { ExpenseItemsCard } from "@/components/report/expense-items-card";
import { GridBlockView, type BlockContext } from "@/components/report/grid-block";
import { ListFieldCard } from "@/components/report/list-field-card";
import { StaffEntriesCard } from "@/components/report/staff-entries-card";
import { TripEntriesCard } from "@/components/report/trip-entries-card";
import { useReportEditor, type SaveState } from "@/components/report/use-report-editor";
import { toBn } from "@/lib/bn";
import { useMe, useReport } from "@/lib/queries";
import { ExportButtons } from "@/components/export-buttons";
import { WorkflowBar } from "@/components/report/workflow-bar";
import { fmtDateTime } from "@/lib/datetime";

const SAVE_LABEL: Record<SaveState, string> = {
  saved: "সংরক্ষিত",
  dirty: "পরিবর্তন আছে…",
  saving: "সংরক্ষণ হচ্ছে…",
  error: "সংরক্ষণ হয়নি",
};

export default function ReportEditorPage() {
  const { id } = useParams<{ id: string }>();
  const { data: report, isPending, error } = useReport(id);
  const { data: me } = useMe();
  const editor = useReportEditor(report);
  const [sectionId, setSectionId] = useState(SECTIONS[0]!.id);

  if (isPending) {
    return (
      <div className="grid place-items-center py-24 text-brand-700">
        <Spinner className="size-8" />
      </div>
    );
  }
  if (error || !report) {
    return (
      <Card className="mx-auto mt-10 max-w-md p-8 text-center">
        <h2 className="text-lg font-bold text-brand-900">রিপোর্ট পাওয়া যায়নি</h2>
        <Button asChild className="mt-4"><Link href="/reports">তালিকায় ফিরুন</Link></Button>
      </Card>
    );
  }

  const readOnly = !report.editable;
  const section = SECTIONS.find((s) => s.id === sectionId) ?? SECTIONS[0]!;
  const ctx: BlockContext = {
    values: editor.values,
    formulaKeys: editor.formulaKeys,
    overriddenKeys: editor.overriddenKeys,
    invalidKeys: editor.invalidKeys,
    readOnly,
    onChange: editor.setValue,
    onOverride: editor.setOverride,
  };

  return (
    <>
      <div className="sticky top-16 z-10 -mx-4 mb-6 border-b border-brand-100/80 bg-ivory-50/90 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <Button asChild variant="outline" size="icon" aria-label="ফিরে যান">
              <Link href="/reports"><LuArrowLeft className="size-5" /></Link>
            </Button>
            <div className="min-w-0">
              <h1 className="truncate text-lg font-bold text-brand-900 sm:text-xl">
                {report.thana.name} · {monthNameBn[report.month - 1]} {toBn(report.year)}
              </h1>
              <div className="mt-0.5 flex items-center gap-2 text-xs">
                <Badge tone={report.editable ? "gray" : "green"}>{reportStatusLabelBn[report.status]}</Badge>
                {readOnly ? (
                  <span className="flex items-center gap-1 text-brand-900/60"><LuLock className="size-3" /> শুধু দেখা যাবে</span>
                ) : null}
              </div>
            </div>
          </div>

          {report.editable ? (
            <div className="flex items-center gap-3">
              <span
                className={cn(
                  "flex items-center gap-1.5 text-sm",
                  editor.state === "error" ? "text-rose-600" : "text-brand-900/60",
                )}
              >
                {editor.state === "saving" ? (
                  <Spinner />
                ) : editor.state === "saved" ? (
                  <LuCheck className="size-4 text-brand-600" />
                ) : (
                  <LuCircleAlert className="size-4" />
                )}
                {SAVE_LABEL[editor.state]}
              </span>
              <Button size="sm" onClick={editor.saveNow} disabled={editor.state === "saved" || editor.state === "saving"}>
                <LuSave className="size-4" /> সংরক্ষণ
              </Button>
            </div>
          ) : null}
          <div className="flex flex-wrap items-center gap-2">
            <ExportButtons path={`/reports/${report.id}/export`} />
            <WorkflowBar report={report} saveAndWait={editor.saveAndWait} />
          </div>
        </div>

        {report.lastReview &&
        (report.status === "REVISION_REQUESTED" || report.status === "REJECTED") ? (
          <div className="mt-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm">
            <p className="font-semibold text-amber-800">
              {report.status === "REJECTED" ? "রিপোর্ট বাতিল করা হয়েছে" : "সংশোধনের অনুরোধ"} — {report.lastReview.by}
              <span className="ml-2 text-xs font-normal">{fmtDateTime(report.lastReview.createdAt)}</span>
            </p>
            {report.lastReview.note ? (
              <p className="mt-1 whitespace-pre-wrap text-brand-900">{report.lastReview.note}</p>
            ) : null}
          </div>
        ) : null}

        {readOnly ? (
          <p className="mt-3 flex items-start gap-2 rounded-xl border border-brand-100 bg-brand-50 px-4 py-2.5 text-sm text-brand-900/75">
            <LuLock className="mt-0.5 size-4 shrink-0 text-brand-700" />
            {me && me.role !== "THANA_ADMIN"
              ? "শাখা থানার রিপোর্টে লিখতে বা জমা দিতে পারে না; শুধু দেখে ও পর্যালোচনা করে।"
              : report.status === "SUBMITTED"
                ? "রিপোর্ট জমা দেওয়া হয়েছে। শাখার পর্যালোচনা শেষ না হওয়া পর্যন্ত সম্পাদনা বন্ধ।"
                : report.status === "APPROVED"
                  ? "রিপোর্ট অনুমোদিত হয়েছে, তাই আর সম্পাদনা করা যাবে না।"
                  : "এই রিপোর্ট এখন সম্পাদনা করা যাবে না।"}
          </p>
        ) : null}

        {(() => {
          const due =
            report.status === "DRAFT" ? report.deadline?.submissionDeadline : report.deadline?.correctionDeadline;
          if (!due || !report.editable) return null;
          const overdue = new Date(due).getTime() < Date.now();
          return (
            <p className={cn("mt-2 text-xs", overdue ? "font-semibold text-rose-600" : "text-brand-900/60")}>
              {report.status === "DRAFT" ? "জমার শেষ সময়" : "সংশোধনের শেষ সময়"}: {fmtDateTime(due)}
              {overdue ? " (সময় পেরিয়ে গেছে)" : ""}
            </p>
          );
        })()}

        {/* সেকশন নেভিগেশন */}
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              onClick={() => setSectionId(s.id)}
              className={cn(
                "flex shrink-0 items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-medium transition",
                s.id === section.id
                  ? "border-gold-500 bg-gold-300/30 text-brand-950"
                  : "border-brand-100 bg-white text-brand-800 hover:border-gold-500/50",
              )}
            >
              <IslamicStar className="size-3.5 text-gold-500" />
              {toBn(s.page)}. {s.title}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-6">
        {section.blocks.map((block) => (
          <GridBlockView key={block.id} block={block} ctx={ctx} />
        ))}

        {section.features?.includes("expenseItems") ? (
          <ExpenseItemsCard
            items={editor.expenseItems}
            total={editor.expenseTotal}
            readOnly={readOnly}
            onChange={editor.setExpenseItems}
          />
        ) : null}

        {section.features?.includes("staff") ? (
          <StaffEntriesCard
            items={editor.staff}
            thanaCode={report.thana.code}
            readOnly={readOnly}
            onChange={editor.setStaff}
          />
        ) : null}

        {section.features?.includes("trips") ? (
          <TripEntriesCard items={editor.trips} readOnly={readOnly} onChange={editor.setTrips} />
        ) : null}

        {section.features?.includes("lists")
          ? (section.lists ?? []).map((l) => (
              <ListFieldCard
                key={`${report.id}:${l.key}`}
                label={l.label}
                hint={l.hint}
                value={editor.values[l.key] ?? ""}
                readOnly={readOnly}
                onChange={(v) => editor.setValue(l.key, v)}
              />
            ))
          : null}
      </div>
    </>
  );
}
