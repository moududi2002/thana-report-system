// apps/web/src/components/report/new-report-dialog.tsx
"use client";

import { monthNameBn } from "@repo/contracts";
import { Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, Field, Input, Select } from "@repo/ui";
import { createReportSchema } from "@repo/validation";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { toBn, toEn } from "@/lib/bn";
import { toFieldErrors } from "@/lib/forms";
import { useMe, useThanas } from "@/lib/queries";
import type { ReportDto } from "@repo/contracts";

export function NewReportDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: me } = useMe();
  const thanas = useThanas(false);
  const now = new Date();
  const [thanaId, setThanaId] = useState("");
  const [year, setYear] = useState(String(now.getFullYear()));
  const [month, setMonth] = useState(String(now.getMonth() + 1));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const fixedThana = Boolean(me?.thanaId);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const parsed = createReportSchema.safeParse({
      thanaId: fixedThana ? undefined : thanaId || undefined,
      year: Number(toEn(year)),
      month: Number(month),
    });
    const next: Record<string, string> = parsed.success ? {} : toFieldErrors(parsed.error.issues);
    if (!fixedThana && !thanaId) next.thanaId = "থানা বাছুন";
    setErrors(next);
    if (!parsed.success || Object.keys(next).length) return;

    setBusy(true);
    try {
      const created = await api<ReportDto>("/reports", { method: "POST", body: parsed.data });
      await queryClient.invalidateQueries({ queryKey: ["reports"] });
      toast.success("নতুন খসড়া রিপোর্ট তৈরি হয়েছে");
      onOpenChange(false);
      router.push(`/reports/${created.id}`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "রিপোর্ট তৈরি করা যায়নি");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>নতুন মাসিক রিপোর্ট</DialogTitle>
          <DialogDescription>আগের অনুমোদিত রিপোর্ট থাকলে "পূর্বের সংখ্যা" স্বয়ংক্রিয়ভাবে বসে যাবে।</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4" noValidate>
          {!fixedThana ? (
            <Field label="থানা" error={errors.thanaId}>
              <Select value={thanaId} onChange={(e) => setThanaId(e.target.value)}>
                <option value="">থানা বাছুন</option>
                {(thanas.data ?? []).map((t) => (
                  <option key={t.id} value={t.id}>{toBn(t.code)} — {t.name}</option>
                ))}
              </Select>
            </Field>
          ) : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="মাস" error={errors.month}>
              <Select value={month} onChange={(e) => setMonth(e.target.value)}>
                {monthNameBn.map((m, i) => (
                  <option key={m} value={i + 1}>{m}</option>
                ))}
              </Select>
            </Field>
            <Field label="সাল" error={errors.year}>
              <Input inputMode="numeric" value={toBn(year)} onChange={(e) => setYear(toEn(e.target.value))} />
            </Field>
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>বাতিল</Button>
            <Button type="submit" loading={busy}>তৈরি করুন</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}