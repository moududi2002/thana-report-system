// apps/web/src/app/(app)/deadlines/page.tsx
"use client";

import { monthNameBn, Role, type ReportDeadlineDto } from "@repo/contracts";
import { Button, Card, Field, Input, Select } from "@repo/ui";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/page-header";
import { RoleGate } from "@/components/role-gate";
import { api, ApiError } from "@/lib/api";
import { toBn } from "@/lib/bn";
import { fromLocalInput, toLocalInput } from "@/lib/datetime";
import { useDeadlines } from "@/lib/queries";

function MonthRow({ year, month, existing }: { year: number; month: number; existing?: ReportDeadlineDto | undefined }) {
  const queryClient = useQueryClient();
  const [submission, setSubmission] = useState(toLocalInput(existing?.submissionDeadline));
  const [correction, setCorrection] = useState(toLocalInput(existing?.correctionDeadline));
  const [busy, setBusy] = useState(false);

  async function save() {
    if (!submission) {
      toast.error("জমার শেষ সময় দিন");
      return;
    }
    setBusy(true);
    try {
      await api("/deadlines", {
        method: "PUT",
        body: {
          year,
          month,
          submissionDeadline: fromLocalInput(submission),
          correctionDeadline: fromLocalInput(correction),
        },
      });
      await queryClient.invalidateQueries({ queryKey: ["deadlines", year] });
      toast.success(`${monthNameBn[month - 1]}-এর সময়সীমা সংরক্ষিত হয়েছে`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "সংরক্ষণ করা যায়নি");
    } finally {
      setBusy(false);
    }
  }

  async function clear() {
    if (!existing || !window.confirm("এই মাসের সময়সীমা মুছে ফেলবেন?")) return;
    setBusy(true);
    try {
      await api(`/deadlines?year=${year}&month=${month}`, { method: "DELETE" });
      setSubmission("");
      setCorrection("");
      await queryClient.invalidateQueries({ queryKey: ["deadlines", year] });
      toast.success("সময়সীমা মুছে ফেলা হয়েছে");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "মুছে ফেলা যায়নি");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="p-4">
      <div className="grid gap-3 md:grid-cols-[8rem_1fr_1fr_auto] md:items-end">
        <p className="text-lg font-bold text-brand-900">{monthNameBn[month - 1]}</p>
        <Field label="জমার শেষ সময়">
          <Input type="datetime-local" value={submission} onChange={(e) => setSubmission(e.target.value)} />
        </Field>
        <Field label="সংশোধনের শেষ সময় (ঐচ্ছিক)">
          <Input type="datetime-local" value={correction} onChange={(e) => setCorrection(e.target.value)} />
        </Field>
        <div className="flex gap-2">
          <Button size="sm" onClick={save} loading={busy}>সংরক্ষণ</Button>
          {existing ? (
            <Button size="sm" variant="ghost" onClick={clear} disabled={busy}>মুছুন</Button>
          ) : null}
        </div>
      </div>
    </Card>
  );
}

export default function DeadlinesPage() {
  const thisYear = new Date().getFullYear();
  const [year, setYear] = useState(thisYear);
  const { data, isPending } = useDeadlines(year);

  return (
    <RoleGate roles={[Role.SUPER_ADMIN, Role.BRANCH_ADMIN]}>
      <PageHeader
        title="জমা ও সংশোধনের সময়সীমা"
        description="থানা অ্যাডমিন সময়ের পরে জমা দিতে পারবে না; শাখা অ্যাডমিন তাদের পক্ষে দিতে পারবে"
      />

      <div className="mb-5 max-w-40">
        <Select value={year} onChange={(e) => setYear(Number(e.target.value))}>
          {[thisYear + 1, thisYear, thisYear - 1].map((y) => (
            <option key={y} value={y}>{toBn(y)}</option>
          ))}
        </Select>
      </div>

      {isPending ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl bg-brand-100/60" />
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
            <MonthRow
              key={`${year}-${m}-${data?.find((d) => d.month === m)?.submissionDeadline ?? "none"}`}
              year={year}
              month={m}
              existing={data?.find((d) => d.month === m)}
            />
          ))}
        </div>
      )}
    </RoleGate>
  );
}
