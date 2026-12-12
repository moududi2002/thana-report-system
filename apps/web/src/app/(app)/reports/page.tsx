// apps/web/src/app/(app)/reports/page.tsx
"use client";

import { monthNameBn, ReportStatus, reportStatusLabelBn, Role } from "@repo/contracts";
import { Badge, Button, Card, Select } from "@repo/ui";
import { motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { LuChevronRight, LuPlus } from "react-icons/lu";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { NewReportDialog } from "@/components/report/new-report-dialog";
import { toBn } from "@/lib/bn";
import { useMe, useReports } from "@/lib/queries";

const statusTone = {
  DRAFT: "gray",
  SUBMITTED: "gold",
  REVISION_REQUESTED: "amber",
  REJECTED: "red",
  APPROVED: "green",
} as const;

export default function ReportsPage() {
  const { data: me } = useMe();
  const [year, setYear] = useState<string>("");
  const [status, setStatus] = useState<string>("");
  const [open, setOpen] = useState(false);
  const { data, isPending } = useReports({ year: year ? Number(year) : undefined, status: status || undefined });

  const thisYear = new Date().getFullYear();
  // রিপোর্ট তৈরি শুধু থানা অ্যাডমিন করে; শাখা শুধু দেখে ও পর্যালোচনা করে
  const canCreate = me?.role === Role.THANA_ADMIN;

  return (
    <>
      <PageHeader
        title="মাসিক রিপোর্ট"
        description={canCreate ? "থানার মাসিক রিপোর্ট তৈরি, সম্পাদনা ও জমা দিন" : "থানাগুলোর মাসিক রিপোর্ট দেখুন; জমা পড়া রিপোর্ট অনুমোদন পাতা থেকে পর্যালোচনা করুন"}
        actions={
          canCreate ? (
            <Button onClick={() => setOpen(true)}>
              <LuPlus className="size-4" /> নতুন রিপোর্ট
            </Button>
          ) : null
        }
      />

      <div className="mb-5 grid max-w-md grid-cols-2 gap-3">
        <Select value={year} onChange={(e) => setYear(e.target.value)}>
          <option value="">সব সাল</option>
          {[0, 1, 2, 3, 4].map((i) => (
            <option key={i} value={thisYear - i}>{toBn(thisYear - i)}</option>
          ))}
        </Select>
        <Select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">সব অবস্থা</option>
          {Object.values(ReportStatus).map((s) => (
            <option key={s} value={s}>{reportStatusLabelBn[s]}</option>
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
        <EmptyState
          title="কোনো রিপোর্ট নেই"
          description={canCreate ? "নতুন রিপোর্ট তৈরি করে শুরু করুন।" : "থানা রিপোর্ট তৈরি করলে এখানে দেখা যাবে।"}
          action={canCreate ? <Button onClick={() => setOpen(true)}><LuPlus className="size-4" /> নতুন রিপোর্ট</Button> : undefined}
        />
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
                        {" · "}
                        সর্বশেষ পরিবর্তন {new Date(r.updatedAt).toLocaleDateString("bn-BD")}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Badge tone={statusTone[r.status]}>{reportStatusLabelBn[r.status]}</Badge>
                    <LuChevronRight className="size-5 text-brand-700" />
                  </div>
                </Card>
              </Link>
            </motion.div>
          ))}
        </div>
      )}

      {open ? <NewReportDialog open onOpenChange={setOpen} /> : null}
    </>
  );
}