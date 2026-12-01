// apps/web/src/components/user-dialogs.tsx
"use client";

import { Role, roleLabelBn, type MeDto, type ThanaDto, type UserDto } from "@repo/contracts";
import { Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, Field, Input, Select } from "@repo/ui";
import { createUserSchema, resetPasswordSchema, updateUserSchema } from "@repo/validation";
import { useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { toBn } from "@/lib/bn";
import { toFieldErrors } from "@/lib/forms";

interface FormProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}

export function UserFormDialog({
  open,
  onOpenChange,
  user,
  me,
  thanas,
}: FormProps & { user?: UserDto | undefined; me: MeDto; thanas: ThanaDto[] }) {
  const queryClient = useQueryClient();
  const editing = Boolean(user);
  const roleOptions: Role[] =
    me.role === Role.SUPER_ADMIN
      ? [Role.SUPER_ADMIN, Role.BRANCH_ADMIN, Role.THANA_ADMIN, Role.VIEWER]
      : [Role.THANA_ADMIN, Role.VIEWER];

  const [name, setName] = useState(user?.name ?? "");
  const [username, setUsername] = useState(user?.username ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [role, setRole] = useState<Role>(user?.role ?? Role.THANA_ADMIN);
  const [thanaId, setThanaId] = useState(user?.thanaId ?? "");
  const [isActive, setIsActive] = useState(user?.isActive ?? true);
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const usesThana = role === Role.THANA_ADMIN || role === Role.VIEWER;
  const isSelf = user?.id === me.id;

  async function submit(e: FormEvent) {
    e.preventDefault();
    const resolvedThana = usesThana ? thanaId || null : null;
    const parsed = editing
      ? updateUserSchema.safeParse({
          name,
          email: email.trim() ? email.trim() : null,
          role,
          thanaId: resolvedThana,
          isActive,
        })
      : createUserSchema.safeParse({
          name,
          username,
          email: email.trim() ? email.trim() : undefined,
          role,
          thanaId: resolvedThana,
          password,
        });

    const next: Record<string, string> = parsed.success ? {} : toFieldErrors(parsed.error.issues);
    if (role === Role.THANA_ADMIN && !resolvedThana) next.thanaId = "থানা বাছুন";
    setErrors(next);
    if (!parsed.success || Object.keys(next).length) return;

    setBusy(true);
    try {
      if (user) await api(`/users/${user.id}`, { method: "PATCH", body: parsed.data });
      else await api("/users", { method: "POST", body: parsed.data });
      await queryClient.invalidateQueries({ queryKey: ["users"] });
      toast.success(editing ? "ইউজার হালনাগাদ হয়েছে" : "নতুন ইউজার তৈরি হয়েছে");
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
          <DialogTitle>{editing ? "ইউজার সম্পাদনা" : "নতুন ইউজার"}</DialogTitle>
          <DialogDescription>ভূমিকা অনুযায়ী ইউজারের ডেটা-অ্যাক্সেস নির্ধারিত হয়।</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4" noValidate>
          <Field label="পূর্ণ নাম" error={errors.name}>
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          {!editing ? (
            <Field label="ইউজারনেম" error={errors.username} hint="ইংরেজি অক্ষর, সংখ্যা, . _ -">
              <Input autoCapitalize="none" value={username} onChange={(e) => setUsername(e.target.value)} />
            </Field>
          ) : null}
          <Field label="ইমেইল (ঐচ্ছিক)" error={errors.email}>
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="ভূমিকা" error={errors.role}>
              <Select value={role} disabled={isSelf} onChange={(e) => setRole(e.target.value as Role)}>
                {roleOptions.map((r) => (
                  <option key={r} value={r}>{roleLabelBn[r]}</option>
                ))}
              </Select>
            </Field>
            {usesThana ? (
              <Field label="থানা" error={errors.thanaId}>
                <Select value={thanaId} onChange={(e) => setThanaId(e.target.value)}>
                  <option value="">{role === Role.VIEWER ? "সব থানা" : "থানা বাছুন"}</option>
                  {thanas.map((t) => (
                    <option key={t.id} value={t.id}>{toBn(t.code)} — {t.name}</option>
                  ))}
                </Select>
              </Field>
            ) : null}
          </div>
          {!editing ? (
            <Field label="পাসওয়ার্ড" error={errors.password} hint="কমপক্ষে ১০ অক্ষর; অক্ষর ও সংখ্যা দুটোই থাকতে হবে">
              <Input type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
            </Field>
          ) : (
            <label className="flex items-center gap-2 text-sm text-brand-900">
              <input type="checkbox" className="size-4 accent-brand-700" checked={isActive} disabled={isSelf} onChange={(e) => setIsActive(e.target.checked)} />
              অ্যাকাউন্ট সক্রিয়
            </label>
          )}
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>বাতিল</Button>
            <Button type="submit" loading={busy}>{editing ? "হালনাগাদ" : "তৈরি করুন"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function ResetPasswordDialog({ open, onOpenChange, user }: FormProps & { user: UserDto }) {
  const [newPassword, setNewPassword] = useState("");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const parsed = resetPasswordSchema.safeParse({ newPassword });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message);
      return;
    }
    setError(undefined);
    setBusy(true);
    try {
      await api(`/users/${user.id}/reset-password`, { method: "POST", body: parsed.data });
      toast.success("পাসওয়ার্ড রিসেট হয়েছে; ইউজার সব ডিভাইস থেকে লগআউট হয়েছে");
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "রিসেট করা যায়নি");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>পাসওয়ার্ড রিসেট</DialogTitle>
          <DialogDescription>{user.name} (@{user.username})-এর জন্য নতুন পাসওয়ার্ড দিন।</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4" noValidate>
          <Field label="নতুন পাসওয়ার্ড" error={error}>
            <Input type="password" autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
          </Field>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>বাতিল</Button>
            <Button type="submit" loading={busy}>রিসেট করুন</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}