// apps/web/src/components/change-password-dialog.tsx
"use client";

import { Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, Field, Input } from "@repo/ui";
import { changePasswordSchema } from "@repo/validation";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { toFieldErrors } from "@/lib/forms";

export function ChangePasswordDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const [currentPassword, setCurrent] = useState("");
  const [newPassword, setNew] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const parsed = changePasswordSchema.safeParse({ currentPassword, newPassword });
    const next: Record<string, string> = parsed.success ? {} : toFieldErrors(parsed.error.issues);
    if (newPassword !== confirm) next.confirm = "নতুন পাসওয়ার্ড মিলছে না";
    setErrors(next);
    if (!parsed.success || next.confirm) return;

    setBusy(true);
    try {
      await api("/auth/change-password", { method: "POST", body: parsed.data });
      toast.success("পাসওয়ার্ড পরিবর্তন হয়েছে");
      setCurrent("");
      setNew("");
      setConfirm("");
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "পরিবর্তন করা যায়নি");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>পাসওয়ার্ড পরিবর্তন</DialogTitle>
          <DialogDescription>পরিবর্তনের পর অন্য ডিভাইস থেকে লগআউট হয়ে যাবে।</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4" noValidate>
          <Field label="বর্তমান পাসওয়ার্ড" error={errors.currentPassword}>
            <Input type="password" autoComplete="current-password" value={currentPassword} onChange={(e) => setCurrent(e.target.value)} />
          </Field>
          <Field label="নতুন পাসওয়ার্ড" error={errors.newPassword} hint="কমপক্ষে ১০ অক্ষর; অক্ষর ও সংখ্যা দুটোই থাকতে হবে">
            <Input type="password" autoComplete="new-password" value={newPassword} onChange={(e) => setNew(e.target.value)} />
          </Field>
          <Field label="নতুন পাসওয়ার্ড আবার" error={errors.confirm}>
            <Input type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          </Field>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>বাতিল</Button>
            <Button type="submit" loading={busy}>সংরক্ষণ</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}