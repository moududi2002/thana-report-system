// apps/web/src/app/(app)/thanas/page.tsx
"use client";

import { Role, type ThanaDto } from "@repo/contracts";
import { Badge, Button, Card, Input } from "@repo/ui";
import { useQueryClient } from "@tanstack/react-query";
import { motion } from "motion/react";
import { useMemo, useState } from "react";
import { LuPencil, LuPlus, LuPower, LuSearch } from "react-icons/lu";
import { toast } from "sonner";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { RoleGate } from "@/components/role-gate";
import { ThanaFormDialog } from "@/components/thana-form-dialog";
import { api, ApiError } from "@/lib/api";
import { toBn, toEn } from "@/lib/bn";
import { useThanas } from "@/lib/queries";

export default function ThanasPage() {
  const queryClient = useQueryClient();
  const [showInactive, setShowInactive] = useState(false);
  const [search, setSearch] = useState("");
  const [dialog, setDialog] = useState<{ open: boolean; thana?: ThanaDto }>({ open: false });
  const { data, isPending } = useThanas(showInactive);

  const filtered = useMemo(() => {
    const q = toEn(search.trim().toLowerCase());
    return (data ?? []).filter((t) => !q || t.name.toLowerCase().includes(q) || String(t.code).includes(q));
  }, [data, search]);

  async function toggle(t: ThanaDto) {
    if (t.isActive && !window.confirm(`"${t.name}" নিষ্ক্রিয় করবেন?`)) return;
    try {
      await api(`/thanas/${t.id}`, { method: "PATCH", body: { isActive: !t.isActive } });
      await queryClient.invalidateQueries({ queryKey: ["thanas"] });
      toast.success(t.isActive ? "থানা নিষ্ক্রিয় করা হয়েছে" : "থানা সক্রিয় করা হয়েছে");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "পরিবর্তন করা যায়নি");
    }
  }

  return (
    <RoleGate roles={[Role.SUPER_ADMIN, Role.BRANCH_ADMIN]}>
      <PageHeader
        title="থানা সমূহ"
        description="শাখার অধীন সকল থানা পরিচালনা করুন"
        actions={
          <Button onClick={() => setDialog({ open: true })}>
            <LuPlus className="size-4" /> নতুন থানা
          </Button>
        }
      />

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1 sm:max-w-sm">
          <LuSearch className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-brand-700/60" />
          <Input className="pl-10" placeholder="নাম বা কোড দিয়ে খুঁজুন" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-brand-900">
          <input type="checkbox" className="size-4 accent-brand-700" checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)} />
          নিষ্ক্রিয় থানাও দেখান
        </label>
      </div>

      {isPending ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-32 animate-pulse rounded-2xl bg-brand-100/60" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          title="কোনো থানা পাওয়া যায়নি"
          description="নতুন থানা যোগ করে শুরু করুন।"
          action={<Button onClick={() => setDialog({ open: true })}><LuPlus className="size-4" /> নতুন থানা</Button>}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((t, i) => (
            <motion.div key={t.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 8) * 0.04 }}>
              <Card className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-600 to-brand-800 text-lg font-bold text-gold-300">
                      {toBn(t.code)}
                    </span>
                    <div className="min-w-0">
                      <h3 className="truncate font-semibold text-brand-900">{t.name}</h3>
                      <p className="text-xs text-brand-900/55">থানা কোড {toBn(t.code)}</p>
                    </div>
                  </div>
                  <Badge tone={t.isActive ? "green" : "gray"}>{t.isActive ? "সক্রিয়" : "নিষ্ক্রিয়"}</Badge>
                </div>
                <div className="mt-4 flex gap-2">
                  <Button size="sm" variant="outline" className="flex-1" onClick={() => setDialog({ open: true, thana: t })}>
                    <LuPencil className="size-4" /> সম্পাদনা
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => toggle(t)} aria-label={t.isActive ? "নিষ্ক্রিয় করুন" : "সক্রিয় করুন"}>
                    <LuPower className="size-4" />
                  </Button>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      {dialog.open ? (
        <ThanaFormDialog
          key={dialog.thana?.id ?? "new"}
          open
          onOpenChange={(v) => setDialog((d) => ({ ...d, open: v }))}
          thana={dialog.thana}
        />
      ) : null}
    </RoleGate>
  );
}