// apps/web/src/app/(app)/users/page.tsx
"use client";

import { Role, roleLabelBn, type UserDto } from "@repo/contracts";
import { Badge, Button, Card, Select } from "@repo/ui";
import { motion } from "motion/react";
import { useMemo, useState } from "react";
import { LuKeyRound, LuPencil, LuPlus } from "react-icons/lu";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { RoleGate } from "@/components/role-gate";
import { ResetPasswordDialog, UserFormDialog } from "@/components/user-dialogs";
import { toBn } from "@/lib/bn";
import { useMe, useThanas, useUsers } from "@/lib/queries";

type DialogState =
  | { kind: "none" }
  | { kind: "form"; user?: UserDto }
  | { kind: "reset"; user: UserDto };

const roleTone = { SUPER_ADMIN: "gold", BRANCH_ADMIN: "gold", THANA_ADMIN: "green", VIEWER: "gray" } as const;

export default function UsersPage() {
  const { data: me } = useMe();
  const users = useUsers(true);
  const thanas = useThanas(true);
  const [roleFilter, setRoleFilter] = useState<"" | Role>("");
  const [dialog, setDialog] = useState<DialogState>({ kind: "none" });

  const thanaById = useMemo(() => new Map((thanas.data ?? []).map((t) => [t.id, t])), [thanas.data]);
  const list = (users.data ?? []).filter((u) => !roleFilter || u.role === roleFilter);

  return (
    <RoleGate roles={[Role.SUPER_ADMIN, Role.BRANCH_ADMIN]}>
      <PageHeader
        title="ইউজার ব্যবস্থাপনা"
        description="ইউজার তৈরি, ভূমিকা নির্ধারণ ও পাসওয়ার্ড রিসেট"
        actions={
          <Button onClick={() => setDialog({ kind: "form" })}>
            <LuPlus className="size-4" /> নতুন ইউজার
          </Button>
        }
      />

      <div className="mb-5 max-w-xs">
        <Select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value as "" | Role)}>
          <option value="">সব ভূমিকা</option>
          {Object.values(Role).map((r) => (
            <option key={r} value={r}>{roleLabelBn[r]}</option>
          ))}
        </Select>
      </div>

      {users.isPending ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-2xl bg-brand-100/60" />
          ))}
        </div>
      ) : list.length === 0 ? (
        <EmptyState title="কোনো ইউজার নেই" description="নতুন ইউজার তৈরি করুন।" />
      ) : (
        <div className="space-y-3">
          {list.map((u, i) => {
            const thana = u.thanaId ? thanaById.get(u.thanaId) : undefined;
            return (
              <motion.div key={u.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 8) * 0.03 }}>
                <Card className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-700 font-bold text-white">
                      {u.name.trim().charAt(0)}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-brand-900">{u.name}</p>
                      <p className="truncate text-xs text-brand-900/55">
                        @{u.username}
                        {thana ? ` · ${toBn(thana.code)} ${thana.name}` : ""}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={roleTone[u.role]}>{roleLabelBn[u.role]}</Badge>
                    <Badge tone={u.isActive ? "green" : "red"}>{u.isActive ? "সক্রিয়" : "নিষ্ক্রিয়"}</Badge>
                    <Button size="sm" variant="outline" onClick={() => setDialog({ kind: "form", user: u })}>
                      <LuPencil className="size-4" /> সম্পাদনা
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setDialog({ kind: "reset", user: u })} aria-label="পাসওয়ার্ড রিসেট">
                      <LuKeyRound className="size-4" />
                    </Button>
                  </div>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}

      {dialog.kind === "form" && me ? (
        <UserFormDialog
          key={dialog.user?.id ?? "new"}
          open
          onOpenChange={(v) => !v && setDialog({ kind: "none" })}
          user={dialog.user}
          me={me}
          thanas={(thanas.data ?? []).filter((t) => t.isActive)}
        />
      ) : null}
      {dialog.kind === "reset" ? (
        <ResetPasswordDialog key={dialog.user.id} open onOpenChange={(v) => !v && setDialog({ kind: "none" })} user={dialog.user} />
      ) : null}
    </RoleGate>
  );
}