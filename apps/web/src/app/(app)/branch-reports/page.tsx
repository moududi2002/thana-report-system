// apps/web/src/app/(app)/branch-reports/page.tsx
"use client";

import { monthNameBn, PeriodType, periodTypeLabelBn, Role, type BranchReportDto } from "@repo/contracts";
import { Badge, Button, Card, Field, Input, Select } from "@repo/ui";
import { useQueryClient } from "@tanstack/react-query";
import { motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LuChevronRight, LuLayers } from "react-icons/lu";
import { toast } from "sonner";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { RoleGate } from "@/components/role-gate";
import { api, ApiError } from "@/lib/api";
import { toBn, toEn } from "@/lib/bn";
import { fmtDateTime } from "@/lib/datetime";
import { HALF_LABELS, periodTitle, sessionOfDate } from "@/lib/period";
import { useBranchReports } from "@/lib/queries";

export default function BranchReportsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const now = new Date();
  const [type, setType] = useState<PeriodType>(PeriodType.MONTHLY);
  // মাসিকে সাল, ষাণ্মাসিক/বার্ষিকে সেশন (সেশন ২০২৪ = ডিসেম্বর ২০২৩–নভেম্বর ২০২৪)
  const [year, setYear] = useState(String(now.getFullYear()));
  const [index, setIndex] = useState(String(Math.max(1, now.getMonth())) /* আগের মাস */);
  const [busy, setBusy] = useState(false);
  const [filterYear, setFilterYear] = useState("");
  const { data, isPending } = useBranchReports({ year: filterYear ? Number(filterYear) : undefined });

  const periodIndex = type === "YEARLY" ? 0 : type === "HALF_YEARLY" ? Math.min(2, Math.max(1, Number(index))) : Number(index);

  async function generate() {
    setBusy(true);
    try {
      const dto = await api<BranchReportDto>("/branch-reports/generate", {
        method: "POST",
        body: { periodType: type, year: Number(toEn(year)), periodIndex },
      });
      await queryClient.invalidateQueries({ queryKey: ["branch-reports"] });
      toast.success("শাখার রিপোর্ট তৈরি হয়েছে");
      router.push(`/branch-reports/${dto.id}`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "রিপোর্ট তৈরি করা যায়নি");
    } finally {
      setBusy(false);
    }
  }

  const thisYear = now.getFullYear();

  return (
    <RoleGate roles={[Role.SUPER_ADMIN, Role.BRANCH_ADMIN]}>
      <PageHeader
        title="শাখার সমষ্টিগত রিপোর্ট"
        description="অনুমোদিত থানা-রিপোর্ট থেকে মাসিক, ষাণ্মাসিক ও বার্ষিক রিপোর্ট তৈরি করুন"
      />

      <Card className="mb-6 p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto] lg:items-end">
          <Field label="ধরন">
            <Select
              value={type}
              onChange={(e) => {
                const t = e.target.value as PeriodType;
                setType(t);
                setIndex(t === "HALF_YEARLY" ? "1" : String(Math.max(1, now.getMonth())));
                setYear(String(t === "MONTHLY" ? now.getFullYear() : sessionOfDate(now)));
              }}
            >
              {Object.values(PeriodType).map((p) => (
                <option key={p} value={p}>{periodTypeLabelBn[p]}</option>
              ))}
            </Select>
          </Field>
          <Field
            label={type === "MONTHLY" ? "সাল" : "সেশন"}
            hint={type === "MONTHLY" ? undefined : `ডিসেম্বর ${toBn(Number(year) - 1)} – নভেম্বর ${toBn(year)}`}
          >
            <Input inputMode="numeric" value={toBn(year)} onChange={(e) => setYear(toEn(e.target.value))} />
          </Field>
          {type === "MONTHLY" ? (
            <Field label="মাস">
              <Select value={index} onChange={(e) => setIndex(e.target.value)}>
                {monthNameBn.map((m, i) => (
                  <option key={m} value={i + 1}>{m}</option>
                ))}
              </Select>
            </Field>
          ) : type === "HALF_YEARLY" ? (
            <Field label="ষাণ্মাসিক">
              <Select value={index} onChange={(e) => setIndex(e.target.value)}>
                <option value="1">{HALF_LABELS[1]}</option>
                <option value="2">{HALF_LABELS[2]}</option>
              </Select>
            </Field>
          ) : (
            <div />
          )}
          <Button onClick={generate} loading={busy}>
            <LuLayers className="size-4" /> তৈরি / হালনাগাদ করুন
          </Button>
        </div>
      </Card>

      <div className="mb-4 max-w-40">
        <Select value={filterYear} onChange={(e) => setFilterYear(e.target.value)}>
          <option value="">সব সাল</option>
          {[0, 1, 2, 3].map((i) => (
            <option key={i} value={thisYear - i}>{toBn(thisYear - i)}</option>
          ))}
        </Select>
      </div>

      {isPending ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-2xl bg-brand-100/60" />
          ))}
        </div>
      ) : !data || data.length === 0 ? (
        <EmptyState title="এখনও কোনো শাখার রিপোর্ট নেই" description="উপরের ফর্ম থেকে প্রথম রিপোর্ট তৈরি করুন।" />
      ) : (
        <div className="space-y-3">
          {data.map((r, i) => (
            <motion.div key={r.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 8) * 0.03 }}>
              <Link href={`/branch-reports/${r.id}`} className="block">
                <Card className="flex items-center justify-between gap-3 p-4 transition hover:border-gold-500/60 hover:shadow-md">
                  <div className="min-w-0">
                    <p className="font-semibold text-brand-900">
                      {periodTypeLabelBn[r.periodType]} রিপোর্ট — {periodTitle(r.periodType, r.year, r.periodIndex)}
                    </p>
                    <p className="text-sm text-brand-900/60">হালনাগাদ {fmtDateTime(r.generatedAt)}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Badge tone={r.thanasIncluded === r.thanasTotal ? "green" : "gold"}>
                      থানা {toBn(r.thanasIncluded)}/{toBn(r.thanasTotal)}
                    </Badge>
                    <LuChevronRight className="size-5 text-brand-700" />
                  </div>
                </Card>
              </Link>
            </motion.div>
          ))}
        </div>
      )}
    </RoleGate>
  );
}
