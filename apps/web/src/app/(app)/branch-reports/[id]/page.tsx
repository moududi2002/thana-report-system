// apps/web/src/app/(app)/branch-reports/[id]/page.tsx
"use client";

import { monthNameBn, periodTypeLabelBn, type BranchReportDto } from "@repo/contracts";
import { Badge, Button, Card, cn, IslamicStar, Spinner } from "@repo/ui";
import { customExpenseTotal, SECTIONS } from "@repo/validation";
import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMemo, useState } from "react";
import { LuArrowLeft, LuLayers, LuSave, LuTriangleAlert } from "react-icons/lu";
import { toast } from "sonner";
import { ExportButtons } from "@/components/export-buttons";
import { ExpenseItemsCard } from "@/components/report/expense-items-card";
import { GridBlockView, type BlockContext } from "@/components/report/grid-block";
import { ListFieldCard } from "@/components/report/list-field-card";
import { StaffEntriesCard } from "@/components/report/staff-entries-card";
import { TripEntriesCard } from "@/components/report/trip-entries-card";
import type { TripForm } from "@/components/report/use-report-editor";
import { api, ApiError } from "@/lib/api";
import { toBn } from "@/lib/bn";
import { periodTitle } from "@/lib/period";
import { useBranchReport } from "@/lib/queries";

const EMPTY = new Set<string>();
const noop = () => undefined;

function Inner({ report }: { report: BranchReportDto }) {
  const queryClient = useQueryClient();
  const [sectionId, setSectionId] = useState(SECTIONS[0]!.id);
  const [busy, setBusy] = useState(false);
  const [trips, setTrips] = useState<TripForm[]>(report.extras?.tripEntries ?? []);
  const [lists, setLists] = useState<Record<string, string>>(report.extras?.lists ?? {});
  const [dirty, setDirty] = useState(false);

  const section = SECTIONS.find((s) => s.id === sectionId) ?? SECTIONS[0]!;
  const ctx: BlockContext = {
    values: report.values,
    formulaKeys: EMPTY,
    overriddenKeys: EMPTY,
    invalidKeys: EMPTY,
    readOnly: true,
    onChange: noop,
    onOverride: noop,
  };
  const expenseTotal = useMemo(() => customExpenseTotal(report.expenseItems), [report.expenseItems]);

  async function regenerate() {
    setBusy(true);
    try {
      await api("/branch-reports/generate", {
        method: "POST",
        body: { periodType: report.periodType, year: report.year, periodIndex: report.periodIndex },
      });
      await queryClient.invalidateQueries({ queryKey: ["branch-report", report.id] });
      toast.success("সর্বশেষ অনুমোদিত তথ্য থেকে হালনাগাদ হয়েছে");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "হালনাগাদ করা যায়নি");
    } finally {
      setBusy(false);
    }
  }

  async function saveExtras() {
    setBusy(true);
    try {
      await api(`/branch-reports/${report.id}/extras`, {
        method: "PATCH",
        body: {
          tripEntries: trips.filter((t) => t.roleId && t.purposeId),
          lists,
        },
      });
      await queryClient.invalidateQueries({ queryKey: ["branch-report", report.id] });
      setDirty(false);
      toast.success("শাখার লেখা সংরক্ষিত হয়েছে");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "সংরক্ষণ করা যায়নি");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="sticky top-16 z-10 -mx-4 mb-6 border-b border-brand-100/80 bg-ivory-50/90 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <Button asChild variant="outline" size="icon" aria-label="ফিরে যান">
              <Link href="/branch-reports"><LuArrowLeft className="size-5" /></Link>
            </Button>
            <div className="min-w-0">
              <h1 className="truncate text-lg font-bold text-brand-900 sm:text-xl">
                {periodTypeLabelBn[report.periodType]} রিপোর্ট — {periodTitle(report.periodType, report.year, report.periodIndex)}
              </h1>
              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs">
                <Badge tone={report.thanasIncluded === report.thanasTotal ? "green" : "gold"}>
                  মোট থানা {toBn(report.thanasTotal)}টি · রিপোর্ট জমা {toBn(report.thanasIncluded)}টি
                </Badge>
                <span className="text-brand-900/55">
                  মাস: {report.months.map((m) => monthNameBn[m - 1]).join(", ")}
                </span>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <ExportButtons path={`/branch-reports/${report.id}/export`} />
            {dirty ? (
              <Button size="sm" onClick={saveExtras} loading={busy}>
                <LuSave className="size-4" /> শাখার লেখা সংরক্ষণ
              </Button>
            ) : null}
            <Button size="sm" variant="outline" onClick={regenerate} loading={busy}>
              <LuLayers className="size-4" /> হালনাগাদ করুন
            </Button>
          </div>
        </div>

        {report.missingThanas.length > 0 ? (
          <div className="mt-3 flex gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm text-amber-800">
            <LuTriangleAlert className="mt-0.5 size-4 shrink-0" />
            <p>
              অনুমোদিত রিপোর্ট নেই (হিসাবে ধরা হয়নি):{" "}
              {report.missingThanas.map((t) => `${toBn(t.code)} ${t.name}`).join(", ")}
            </p>
          </div>
        ) : null}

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
          <ExpenseItemsCard items={report.expenseItems} total={expenseTotal} readOnly onChange={noop} />
        ) : null}

        {section.features?.includes("staff") ? (
          <StaffEntriesCard items={report.staffEntries} thanaCode={0} readOnly onChange={noop} />
        ) : null}

        {section.features?.includes("trips") ? (
          <>
            <Card className="px-4 py-3 text-sm text-brand-900/70">
              এই পেজ শাখা নিজে লেখে; থানাগুলোর সফর এখানে যোগ হয় না।
            </Card>
            <TripEntriesCard
              items={trips}
              readOnly={false}
              onChange={(next) => {
                setTrips(next);
                setDirty(true);
              }}
            />
          </>
        ) : null}

        {section.features?.includes("lists")
          ? (section.lists ?? []).map((l) => (
              <ListFieldCard
                key={`${report.id}:${l.key}`}
                label={l.label}
                hint={l.hint}
                value={lists[l.key] ?? ""}
                readOnly={false}
                onChange={(v) => {
                  setLists((p) => ({ ...p, [l.key]: v }));
                  setDirty(true);
                }}
              />
            ))
          : null}
      </div>
    </>
  );
}

export default function BranchReportPage() {
  const { id } = useParams<{ id: string }>();
  const { data, isPending, error } = useBranchReport(id);

  if (isPending) {
    return (
      <div className="grid place-items-center py-24 text-brand-700">
        <Spinner className="size-8" />
      </div>
    );
  }
  if (error || !data) {
    return (
      <Card className="mx-auto mt-10 max-w-md p-8 text-center">
        <h2 className="text-lg font-bold text-brand-900">রিপোর্ট পাওয়া যায়নি</h2>
        <Button asChild className="mt-4"><Link href="/branch-reports">তালিকায় ফিরুন</Link></Button>
      </Card>
    );
  }
  // কী বদলালে (হালনাগাদের পর) স্থানীয় অবস্থা নতুন করে বসে
  return <Inner key={`${data.id}:${data.generatedAt}`} report={data} />;
}
