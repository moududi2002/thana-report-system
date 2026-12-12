// apps/web/src/components/report/workflow-bar.tsx
"use client";

import {
  workflowActionLabelBn,
  type WorkflowAction,
  type ReportDto,
} from "@repo/contracts";
import {
  Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, Field,
} from "@repo/ui";
import { noteRequired } from "@repo/validation";
import { useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { LuCheck, LuHistory, LuRotateCcw, LuSend, LuUndo2, LuX } from "react-icons/lu";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { fmtDateTime } from "@/lib/datetime";
import { ReportHistoryDialog } from "./report-history-dialog";

const BUTTON: Record<
  WorkflowAction,
  { variant: "gold" | "primary" | "danger" | "outline"; Icon: typeof LuSend }
> = {
  SUBMIT: { variant: "gold", Icon: LuSend },
  APPROVE: { variant: "primary", Icon: LuCheck },
  REJECT: { variant: "danger", Icon: LuX },
  REQUEST_REVISION: { variant: "outline", Icon: LuUndo2 },
  REOPEN: { variant: "outline", Icon: LuRotateCcw },
};

const DESCRIPTION: Record<WorkflowAction, string> = {
  SUBMIT:
    "জমা দেওয়ার পর শাখা অনুমোদন বা সংশোধনের অনুরোধ না করা পর্যন্ত আর সম্পাদনা করা যাবে না। জমার আগে সব তথ্য ভালো করে দেখে নিন।",
  APPROVE: "অনুমোদনের পর রিপোর্ট লক হবে এবং পরের মাসের \"পূর্বের সংখ্যা\" এখান থেকে আসবে।",
  REJECT: "বাতিলের কারণ লিখুন। থানা কারণ দেখে রিপোর্ট ঠিক করে আবার জমা দিতে পারবে।",
  REQUEST_REVISION: "কী সংশোধন করতে হবে লিখুন। থানা মন্তব্য দেখে ঠিক করে আবার জমা দেবে।",
  REOPEN: "রিপোর্ট আবার সংশোধনের জন্য খোলা হবে। কারণ লিখুন; এটি ইতিহাসে থেকে যাবে।",
};

export function WorkflowBar({
  report,
  saveAndWait,
}: {
  report: ReportDto;
  saveAndWait: () => Promise<boolean>;
}) {
  const queryClient = useQueryClient();
  const [active, setActive] = useState<WorkflowAction | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [noteError, setNoteError] = useState<string>();

  const due =
    report.status === "DRAFT" ? report.deadline?.submissionDeadline : report.deadline?.correctionDeadline;

  function open(a: WorkflowAction) {
    setNote("");
    setNoteError(undefined);
    setActive(a);
  }

  async function confirm(e: FormEvent) {
    e.preventDefault();
    if (!active) return;
    if (noteRequired(active) && note.trim().length < (active === "REOPEN" ? 3 : 1)) {
      setNoteError("কারণ/মন্তব্য লিখুন");
      return;
    }
    setBusy(true);
    try {
      if (active === "SUBMIT") {
        const saved = await saveAndWait();
        if (!saved) {
          toast.error("সব পরিবর্তন সংরক্ষণ করা যায়নি; আগে সংরক্ষণ সম্পন্ন করুন");
          return;
        }
      }
      const path = active === "SUBMIT" ? "submit" : active === "REOPEN" ? "reopen" : "review";
      const body =
        active === "SUBMIT" ? {} : active === "REOPEN" ? { note } : { action: active, note: note.trim() || undefined };
      await api(`/reports/${report.id}/${path}`, { method: "POST", body });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["report", report.id] }),
        queryClient.invalidateQueries({ queryKey: ["reports"] }),
        queryClient.invalidateQueries({ queryKey: ["report-history", report.id] }),
      ]);
      toast.success(`${workflowActionLabelBn[active]}: সম্পন্ন হয়েছে`);
      setActive(null);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "কাজটি সম্পন্ন করা যায়নি");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {report.actions.map((a) => {
        const { variant, Icon } = BUTTON[a];
        return (
          <Button key={a} size="sm" variant={variant} onClick={() => open(a)}>
            <Icon className="size-4" /> {workflowActionLabelBn[a]}
          </Button>
        );
      })}
      <Button size="sm" variant="ghost" onClick={() => setHistoryOpen(true)}>
        <LuHistory className="size-4" /> ইতিহাস
      </Button>

      {active ? (
        <Dialog open onOpenChange={(v) => !v && !busy && setActive(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{workflowActionLabelBn[active]}</DialogTitle>
              <DialogDescription>{DESCRIPTION[active]}</DialogDescription>
            </DialogHeader>
            <form onSubmit={confirm} className="space-y-4" noValidate>
              {active === "SUBMIT" && due ? (
                <p className="rounded-xl bg-gold-300/25 px-3 py-2 text-sm text-gold-700">
                  শেষ সময়: {fmtDateTime(due)}
                </p>
              ) : null}
              {active !== "SUBMIT" ? (
                <Field
                  label={noteRequired(active) ? "কারণ / মন্তব্য (বাধ্যতামূলক)" : "মন্তব্য (ঐচ্ছিক)"}
                  error={noteError}
                >
                  <textarea
                    autoFocus
                    rows={4}
                    maxLength={1000}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    className="w-full rounded-xl border border-brand-200 bg-white px-4 py-3 text-sm outline-none focus:border-gold-500 focus:ring-2 focus:ring-gold-500/30"
                  />
                </Field>
              ) : null}
              <DialogFooter>
                <Button type="button" variant="ghost" onClick={() => setActive(null)} disabled={busy}>
                  বাতিল
                </Button>
                <Button type="submit" variant={BUTTON[active].variant === "outline" ? "primary" : BUTTON[active].variant} loading={busy}>
                  নিশ্চিত করুন
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      ) : null}

      {historyOpen ? <ReportHistoryDialog reportId={report.id} onClose={() => setHistoryOpen(false)} /> : null}
    </div>
  );
}
