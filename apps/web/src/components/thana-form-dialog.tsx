// apps/web/src/components/thana-form-dialog.tsx
"use client";

import type { ThanaDto } from "@repo/contracts";
import { Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, Field, Input } from "@repo/ui";
import { createThanaSchema } from "@repo/validation";
import { useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { toEn } from "@/lib/bn";
import { toFieldErrors } from "@/lib/forms";

export function ThanaFormDialog({
  open,
  onOpenChange,
  thana,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  thana?: ThanaDto | undefined;
}) {
  const queryClient = useQueryClient();
  const [code, setCode] = useState(thana ? String(thana.code) : "");
  const [name, setName] = useState(thana?.name ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const parsed = createThanaSchema.safeParse({ code: Number(toEn(code.trim())), name });
    if (!parsed.success) {
      setErrors(toFieldErrors(parsed.error.issues));
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      if (thana) await api(`/thanas/${thana.id}`, { method: "PATCH", body: parsed.data });
      else await api("/thanas", { method: "POST", body: parsed.data });
      await queryClient.invalidateQueries({ queryKey: ["thanas"] });
      toast.success(thana ? "থানা হালনাগাদ হয়েছে" : "নতুন থানা যোগ হয়েছে");
      onOpenChange(false);
    } catch (err) {
      if (err instanceof ApiError && err.issues) setErrors(toFieldErrors(err.issues));
      toast.error(err instanceof ApiError ? err.message : "সংরক্ষণ করা যায়নি");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{thana ? "থানা সম্পাদনা" : "নতুন থানা"}</DialogTitle>
          <DialogDescription>থানা কোড কর্মী তালিকা ও রিপোর্টে ব্যবহার হবে।</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4" noValidate>
          <Field label="থানা কোড" error={errors.code} hint="বাংলা বা ইংরেজি অঙ্ক চলবে">
            <Input inputMode="numeric" value={code} onChange={(e) => setCode(e.target.value)} placeholder="যেমন: ৫" />
          </Field>
          <Field label="থানার নাম" error={errors.name}>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="থানার নাম" />
          </Field>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>বাতিল</Button>
            <Button type="submit" loading={busy}>{thana ? "হালনাগাদ" : "যোগ করুন"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}