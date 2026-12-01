// apps/web/src/app/(app)/dashboard/page.tsx
"use client";

import { Role, roleLabelBn } from "@repo/contracts";
import { Badge, Card } from "@repo/ui";
import { motion } from "motion/react";
import type { IconType } from "react-icons";
import { LuBuilding2, LuFileText, LuMapPin, LuUsers } from "react-icons/lu";
import { CountUp } from "@/components/count-up";
import { PageHeader } from "@/components/page-header";
import { toBn } from "@/lib/bn";
import { useMe, useThanas, useUsers } from "@/lib/queries";

function StatCard({ icon: Icon, label, children, delay }: { icon: IconType; label: string; children: React.ReactNode; delay: number }) {
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay, duration: 0.4 }}>
      <Card className="relative overflow-hidden p-5">
        <div className="bg-islamic pointer-events-none absolute -right-6 -top-6 size-28 rotate-12 opacity-[0.12] [filter:invert(.4)]" />
        <span className="grid size-11 place-items-center rounded-xl bg-gradient-to-br from-brand-600 to-brand-800 text-gold-300 shadow">
          <Icon className="size-5" />
        </span>
        <p className="mt-4 text-sm text-brand-900/60">{label}</p>
        <p className="mt-1 text-3xl font-bold text-brand-900">{children}</p>
      </Card>
    </motion.div>
  );
}

export default function DashboardPage() {
  const { data: me } = useMe();
  const isAdmin = me?.role === Role.SUPER_ADMIN || me?.role === Role.BRANCH_ADMIN;
  const thanas = useThanas(false);
  const users = useUsers(isAdmin);

  if (!me) return null;

  return (
    <>
      <PageHeader
        title={`আসসালামু আলাইকুম, ${me.name}`}
        description={me.thana ? `${me.thana.name} (কোড ${toBn(me.thana.code)})` : me.branch.name}
        actions={<Badge tone="gold">{roleLabelBn[me.role]}</Badge>}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {me.thana ? (
          <StatCard icon={LuMapPin} label="আপনার থানা" delay={0}>
            <span className="text-2xl">{me.thana.name}</span>
          </StatCard>
        ) : (
          <StatCard icon={LuBuilding2} label="সক্রিয় থানা" delay={0}>
            {thanas.data ? <CountUp value={thanas.data.length} /> : "…"}
          </StatCard>
        )}
        {isAdmin ? (
          <StatCard icon={LuUsers} label="মোট ইউজার" delay={0.08}>
            {users.data ? <CountUp value={users.data.length} /> : "…"}
          </StatCard>
        ) : null}
        <StatCard icon={LuFileText} label="এ মাসের রিপোর্ট" delay={0.16}>
          <span className="text-lg font-medium text-brand-900/50">শীঘ্রই আসছে</span>
        </StatCard>
      </div>
    </>
  );
}