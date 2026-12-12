// apps/web/src/components/report/new-report-dialog.tsx
"use client";

import { monthNameBn, type CreateReportsResultDto, type ReportDto } from "@repo/contracts";
import { Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, Field, Input, Select } from "@repo/ui";
import { createReportSchema, createReportsBulkSchema } from "@repo/validation";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { toBn, toEn } from "@/lib/bn";
import { toFieldErrors } from "@/lib/forms";
import { sessionOfDate } from "@/lib/period";
import { useThanas } from "@/lib/queries";

const ALL = "__all__";

/** শাখা থানার জন্য রিপোর্ট তৈরি করে: মাস ও সাল শাখা ঠিক করে, থানা শুধু তথ্য দেয় */
export function NewReportDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const thanas = useThanas(false);
  const now = new Date();
  const [thanaId, setThanaId] = useState(ALL);
  const [year, setYear] = useState(String(now.getFullYear()));
  const [month, setMonth] = useState(String(now.getMonth() + 1));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const y = Number(toEn(year));
  const m = Number(month);
  const session = Number.isFinite(y) ? sessionOfDate(new Date(y, m - 1, 1)) : null;

  async function submit(e: FormEvent) {
    e.preventDefault();
    const all = thanaId === ALL;
    const parsed = all
      ? createReportsBulkSchema.safeParse({ year: y, month: m })
      : createReportSchema.safeParse({ thanaId: thanaId || undefined, year: y, month: m });
    if (!parsed.success) {
      setErrors(toFieldErrors(parsed.error.issues));
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      if (all) {
        const res = await api<CreateReportsResultDto>("/reports/bulk", { method: "POST", body: parsed.data });
        await queryClient.invalidateQueries({ queryKey: ["reports"] });
        if (res.created.length === 0) {
          toast.info("সব থানার এই মাসের রিপোর্ট আগেই তৈরি হয়েছে");
        } else {
          toast.success(
            `${toBn(res.created.length)}টি থানার রিপোর্ট তৈরি হয়েছে` +
              (res.skipped.length ? `; ${toBn(res.skipped.length)}টির আগেই ছিল` : ""),
          );
        }
        onOpenChange(false);
      } else {
        const created = await api<ReportDto>("/reports", { method: "POST", body: parsed.data });
        await queryClient.invalidateQueries({ queryKey: ["reports"] });
        toast.success("থানার জন্য খসড়া রিপোর্ট তৈরি হয়েছে");
        onOpenChange(false);
        router.push(`/reports/${created.id}`);
      }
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
          <DialogTitle>থানার মাসিক রিপোর্ট তৈরি</DialogTitle>
          <DialogDescription>
            মাস ও সাল শাখা ঠিক করে; থানা শুধু তথ্য দিয়ে জমা দেবে। আগের অনুমোদিত রিপোর্ট থাকলে "পূর্বের সংখ্যা" নিজে বসবে।
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4" noValidate>
          <Field label="থানা" error={errors.thanaId}>
            <Select value={thanaId} onChange={(e) => setThanaId(e.target.value)}>
              <option value={ALL}>সব সক্রিয় থানা ({toBn(thanas.data?.length ?? 0)}টি)</option>
              {(thanas.data ?? []).map((t) => (
                <option key={t.id} value={t.id}>{toBn(t.code)} — {t.name}</option>
              ))}
            </Select>
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="মাস" error={errors.month}>
              <Select value={month} onChange={(e) => setMonth(e.target.value)}>
                {monthNameBn.map((mn, i) => (
                  <option key={mn} value={i + 1}>{mn}</option>
                ))}
              </Select>
            </Field>
            <Field label="সাল" error={errors.year} hint={session ? `সেশন ${toBn(session)}` : undefined}>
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
