// apps/web/src/components/report/report-history-dialog.tsx
"use client";

import { reportEventLabelBn } from "@repo/contracts";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, Spinner } from "@repo/ui";
import { toBn } from "@/lib/bn";
import { fmtDateTime } from "@/lib/datetime";
import { useReportHistory } from "@/lib/queries";

export function ReportHistoryDialog({ reportId, onClose }: { reportId: string; onClose: () => void }) {
  const { data, isPending } = useReportHistory(reportId, true);

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>রিপোর্টের ইতিহাস</DialogTitle>
          <DialogDescription>প্রতিটি জমা ও পর্যালোচনা অপরিবর্তনীয়ভাবে সংরক্ষিত থাকে।</DialogDescription>
        </DialogHeader>

        {isPending ? (
          <div className="grid place-items-center py-8 text-brand-700"><Spinner className="size-6" /></div>
        ) : !data || data.length === 0 ? (
          <p className="py-6 text-center text-sm text-brand-900/55">এখনও কোনো জমা বা পর্যালোচনা হয়নি।</p>
        ) : (
          <ol className="relative space-y-4 border-l-2 border-gold-500/40 pl-5">
            {[...data].reverse().map((h) => (
              <li key={h.id} className="relative">
                <span className="absolute -left-[1.72rem] top-1 size-3 rounded-full border-2 border-gold-500 bg-ivory-50" />
                <p className="font-semibold text-brand-900">
                  {reportEventLabelBn[h.event]}
                  {h.revision > 0 ? <span className="ml-2 text-xs font-normal text-brand-900/55">জমা #{toBn(h.revision)}</span> : null}
                </p>
                <p className="text-xs text-brand-900/55">{h.by} · {fmtDateTime(h.createdAt)}</p>
                {h.note ? (
                  <p className="mt-1.5 whitespace-pre-wrap rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-900">{h.note}</p>
                ) : null}
              </li>
            ))}
          </ol>
        )}
      </DialogContent>
    </Dialog>
  );
}
