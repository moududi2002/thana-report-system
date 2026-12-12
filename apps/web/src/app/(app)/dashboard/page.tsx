// apps/web/src/app/(app)/dashboard/page.tsx
"use client";

import { monthNameBn, Role, roleLabelBn, type ReportStatus } from "@repo/contracts";
import { Card, cn } from "@repo/ui";
import { motion } from "motion/react";
import Link from "next/link";
import type { ReactNode } from "react";
import type { IconType } from "react-icons";
import {
  LuArrowRight,
  LuBuilding2,
  LuCircleCheck,
  LuClipboardCheck,
  LuFilePen,
  LuFileText,
  LuLayers,
  LuSend,
  LuUsers,
} from "react-icons/lu";
import { CountUp } from "@/components/count-up";
import { Wave } from "@/components/wave";
import { toBn } from "@/lib/bn";
import { useMe, useReports, useThanas, useUsers } from "@/lib/queries";

function StatCard({
  icon: Icon,
  label,
  children,
  delay,
  tone = "navy",
}: {
  icon: IconType;
  label: string;
  children: ReactNode;
  delay: number;
  tone?: "navy" | "sky" | "green" | "amber";
}) {
  const tones = {
    navy: "bg-brand-700 text-white",
    sky: "bg-gold-500 text-white",
    green: "bg-emerald-600 text-white",
    amber: "bg-amber-500 text-white",
  } as const;
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay, duration: 0.4 }}>
      <Card className="relative h-full overflow-hidden p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm text-brand-900/60">{label}</p>
            <p className="mt-2 text-3xl font-bold text-brand-900">{children}</p>
          </div>
          <span className={cn("grid size-11 shrink-0 place-items-center rounded-xl shadow-sm", tones[tone])}>
            <Icon className="size-5" />
          </span>
        </div>
      </Card>
    </motion.div>
  );
}

function QuickLink({ href, icon: Icon, title, text }: { href: string; icon: IconType; title: string; text: string }) {
  return (
    <Link href={href} className="group block">
      <Card className="flex h-full items-center gap-4 p-4 transition group-hover:-translate-y-0.5 group-hover:border-gold-500/60">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-700 transition group-hover:bg-gold-500 group-hover:text-white">
          <Icon className="size-6" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-brand-900">{title}</p>
          <p className="truncate text-sm text-brand-900/55">{text}</p>
        </div>
        <LuArrowRight className="size-5 shrink-0 text-brand-700/50 transition group-hover:translate-x-1 group-hover:text-gold-600" />
      </Card>
    </Link>
  );
}

export default function DashboardPage() {
  const { data: me } = useMe();
  const isAdmin = me?.role === Role.SUPER_ADMIN || me?.role === Role.BRANCH_ADMIN;
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const thanas = useThanas(false);
  const users = useUsers(isAdmin);
  const reports = useReports({ year });

  if (!me) return null;

  const thisMonth = (reports.data ?? []).filter((r) => r.month === month);
  const count = (...s: ReportStatus[]) => thisMonth.filter((r) => s.includes(r.status)).length;
  const loading = reports.isPending;

  return (
    <>
      {/* স্বাগত ব্যানার */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="bg-navy relative mb-6 overflow-hidden rounded-3xl text-white shadow-[0_20px_50px_-24px_rgba(8,47,84,.6)]"
      >
        <div className="bg-islamic absolute inset-0 opacity-[0.06]" />
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-gold-500 via-gold-400 to-crimson-500" />
        <div className="relative px-6 pb-12 pt-7 sm:px-8 sm:pb-16 sm:pt-9">
          <p className="text-sm text-gold-300">আসসালামু আলাইকুম</p>
          <h1 className="mt-1 text-2xl font-bold sm:text-3xl">{me.name}</h1>
          <p className="mt-2 text-sm text-brand-100/80">
            {roleLabelBn[me.role]} · {me.thana ? `${me.thana.name} (কোড ${toBn(me.thana.code)})` : me.branch.name}
          </p>
          <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs ring-1 ring-white/15">
            চলতি মাস: {monthNameBn[month - 1]} {toBn(year)}
          </p>
        </div>
        <Wave className="absolute inset-x-0 bottom-0 text-ivory-50" />
      </motion.section>

      {/* পরিসংখ্যান */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {isAdmin ? (
          <>
            <StatCard icon={LuBuilding2} label="সক্রিয় থানা" delay={0}>
              {thanas.data ? <CountUp value={thanas.data.length} /> : "…"}
            </StatCard>
            <StatCard icon={LuSend} label="এ মাসে জমা" delay={0.06} tone="sky">
              {loading ? "…" : <CountUp value={count("SUBMITTED", "APPROVED")} />}
            </StatCard>
            <StatCard icon={LuClipboardCheck} label="অনুমোদনের অপেক্ষায়" delay={0.12} tone="amber">
              {loading ? "…" : <CountUp value={count("SUBMITTED")} />}
            </StatCard>
            <StatCard icon={LuCircleCheck} label="এ মাসে অনুমোদিত" delay={0.18} tone="green">
              {loading ? "…" : <CountUp value={count("APPROVED")} />}
            </StatCard>
          </>
        ) : (
          <>
            <StatCard icon={LuFilePen} label="খসড়া" delay={0}>
              {loading ? "…" : <CountUp value={count("DRAFT", "REVISION_REQUESTED", "REJECTED")} />}
            </StatCard>
            <StatCard icon={LuSend} label="জমা দেওয়া" delay={0.06} tone="sky">
              {loading ? "…" : <CountUp value={count("SUBMITTED")} />}
            </StatCard>
            <StatCard icon={LuCircleCheck} label="অনুমোদিত (এ বছর)" delay={0.12} tone="green">
              {loading ? "…" : <CountUp value={(reports.data ?? []).filter((r) => r.status === "APPROVED").length} />}
            </StatCard>
            <StatCard icon={LuFileText} label="মোট রিপোর্ট (এ বছর)" delay={0.18} tone="amber">
              {loading ? "…" : <CountUp value={reports.data?.length ?? 0} />}
            </StatCard>
          </>
        )}
      </div>

      {/* দ্রুত কাজ */}
      <h2 className="mb-3 mt-8 text-lg font-bold text-brand-900">দ্রুত কাজ</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <QuickLink href="/reports" icon={LuFileText} title="মাসিক রিপোর্ট" text="রিপোর্ট তৈরি, পূরণ ও জমা" />
        {isAdmin ? (
          <>
            <QuickLink href="/approvals" icon={LuClipboardCheck} title="অনুমোদন" text="জমা পড়া রিপোর্ট দেখুন" />
            <QuickLink href="/branch-reports" icon={LuLayers} title="শাখার রিপোর্ট" text="মাসিক, ষাণ্মাসিক ও বার্ষিক সমষ্টি" />
            <QuickLink
              href="/users"
              icon={LuUsers}
              title="ইউজার"
              text={users.data ? `মোট ${toBn(users.data.length)} জন` : "ইউজার ব্যবস্থাপনা"}
            />
          </>
        ) : null}
      </div>
    </>
  );
}
