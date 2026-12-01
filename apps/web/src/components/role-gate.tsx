// apps/web/src/components/role-gate.tsx
"use client";

import type { Role } from "@repo/contracts";
import { Card } from "@repo/ui";
import { LuShieldAlert } from "react-icons/lu";
import { useMe } from "@/lib/queries";
import type { ReactNode } from "react";

export function RoleGate({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const { data: me } = useMe();
  if (!me) return null;
  if (!roles.includes(me.role)) {
    return (
      <Card className="mx-auto mt-10 flex max-w-md flex-col items-center p-8 text-center">
        <LuShieldAlert className="size-10 text-gold-600" />
        <h2 className="mt-3 text-lg font-bold text-brand-900">অনুমতি নেই</h2>
        <p className="mt-1 text-sm text-brand-900/60">এই পাতা দেখার অনুমতি আপনার ভূমিকায় নেই।</p>
      </Card>
    );
  }
  return <>{children}</>;
}