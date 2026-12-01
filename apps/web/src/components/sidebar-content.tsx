// apps/web/src/components/sidebar-content.tsx
"use client";

import { IslamicStar, Ornament } from "@repo/ui";
import { NavList } from "./nav-list";
import type { MeDto } from "@repo/contracts";
import { NAV_ITEMS } from "@/lib/nav";

export function SidebarContent({
  me,
  pathname,
  layoutId,
  onNavigate,
}: {
  me: MeDto;
  pathname: string;
  layoutId: string;
  onNavigate?: () => void;
}) {
  const items = NAV_ITEMS.filter((i) => !i.roles || i.roles.includes(me.role));

  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-gradient-to-b from-brand-900 to-brand-950 text-ivory-50">
      <div className="bg-islamic pointer-events-none absolute inset-0 opacity-[0.05]" />
      <div className="relative px-5 pb-4 pt-6">
        <div className="flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-xl bg-white/10">
            <IslamicStar className="size-7 text-gold-400" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-base font-bold">থানা রিপোর্ট</p>
            <p className="truncate text-xs text-brand-200/80">{me.thana?.name ?? me.branch.name}</p>
          </div>
        </div>
        <Ornament className="mt-5" />
      </div>

      <div className="relative flex-1 overflow-y-auto px-3 pb-4">
        <NavList items={items} pathname={pathname} layoutId={layoutId} onNavigate={onNavigate} />
      </div>

      <div className="relative px-5 pb-5 text-center">
        <p className="font-arabic text-lg text-gold-300/90" dir="rtl">
          بِسْمِ اللَّهِ
        </p>
      </div>
    </div>
  );
} 