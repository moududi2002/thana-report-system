// apps/web/src/app/(app)/approvals/page.tsx
"use client";

import { monthNameBn, ReportStatus, Role } from "@repo/contracts";
import { Badge, Card, cn } from "@repo/ui";
import { motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { LuChevronRight } from "react-icons/lu";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { RoleGate } from "@/components/role-gate";
import { toBn } from "@/lib/bn";
import { fmtDateTime } from "@/lib/datetime";
import { useReports } from "@/lib/queries";

const TABS = [
  { status: ReportStatus.SUBMITTED, label: "অনুমোদনের অপেক্ষায়" },
  { status: ReportStatus.REVISION_REQUESTED, label: "সংশোধনের অপেক্ষায়" },
  { status: ReportStatus.APPROVED, label: "অনুমোদিত" },
  { status: ReportStatus.REJECTED, label: "বাতিল" },
] as const;

export default function ApprovalsPage() {
  const [status, setStatus] = useState<(typeof TABS)[number]["status"]>(ReportStatus.SUBMITTED);
  const { data, isPending } = useReports({ status });

  return (
    <RoleGate roles={[Role.SUPER_ADMIN, Role.BRANCH_ADMIN]}>
      <PageHeader title="অনুমোদন" description="থানার জমা দেওয়া রিপোর্ট পর্যালোচনা করুন" />

      <div className="mb-5 flex gap-2 overflow-x-auto pb-1">
        {TABS.map((t) => (
          <button
            key={t.status}
            onClick={() => setStatus(t.status)}
            className={cn(
              "shrink-0 rounded-xl border px-4 py-2 text-sm font-medium transition",
              t.status === status
                ? "border-gold-500 bg-gold-300/30 text-brand-950"
                : "border-brand-100 bg-white text-brand-800 hover:border-gold-500/50",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {isPending ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-2xl bg-brand-100/60" />
          ))}
        </div>
      ) : !data || data.length === 0 ? (
        <EmptyState title="কোনো রিপোর্ট নেই" description="এই অবস্থায় এখন কোনো রিপোর্ট নেই।" />
      ) : (
        <div className="space-y-3">
          {data.map((r, i) => (
            <motion.div key={r.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 8) * 0.03 }}>
              <Link href={`/reports/${r.id}`} className="block">
                <Card className="flex items-center justify-between gap-3 p-4 transition hover:border-gold-500/60 hover:shadow-md">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-600 to-brand-800 font-bold text-gold-300">
                      {toBn(r.thana.code)}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-brand-900">{r.thana.name}</p>
                      <p className="text-sm text-brand-900/60">
                        {monthNameBn[r.month - 1]} {toBn(r.year)}
                        {r.submittedAt ? ` · জমা ${fmtDateTime(r.submittedAt)}` : ""}
                        {r.revision > 0 ? ` · জমা #${toBn(r.revision)}` : ""}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Badge tone={r.status === "APPROVED" ? "green" : r.status === "SUBMITTED" ? "gold" : "red"}>
                      পর্যালোচনা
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
