// apps/web/src/components/sidebar-content.tsx
"use client";

import { roleLabelBn, type MeDto } from "@repo/contracts";
import { NavList } from "./nav-list";
import { BrandLogo } from "./brand-logo";
import { navItemsFor } from "@/lib/nav";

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
  const items = navItemsFor(me.role);

  return (
    <div className="bg-navy relative flex h-full flex-col overflow-hidden text-ivory-50">
      <div className="bg-islamic pointer-events-none absolute inset-0 opacity-[0.05]" />
      {/* উপরের আকাশি রেখা */}
      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-gold-500 via-gold-400 to-crimson-500" />

      <div className="relative px-5 pb-5 pt-7">
        <div className="flex items-center gap-3">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white shadow-lg shadow-black/20">
            <BrandLogo className="size-9" priority />
          </span>
          <div className="min-w-0">
            <p className="truncate text-base font-bold leading-tight">থানা রিপোর্ট</p>
            <p className="truncate text-xs text-gold-300">{me.branch.name}</p>
          </div>
        </div>
      </div>

      <div className="relative mx-5 mb-4 h-px bg-gradient-to-r from-white/0 via-white/20 to-white/0" />

      <div className="relative flex-1 overflow-y-auto px-3 pb-4">
        <NavList items={items} pathname={pathname} layoutId={layoutId} onNavigate={onNavigate} />
      </div>

      {/* নিচে ইউজারের পরিচয় */}
      <div className="relative m-3 rounded-2xl bg-white/[0.07] p-3 ring-1 ring-white/10">
        <div className="flex items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-gold-500 text-sm font-bold text-brand-950">
            {me.name.trim().charAt(0)}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{me.name}</p>
            <p className="truncate text-xs text-brand-100/70">
              {roleLabelBn[me.role]}
              {me.thana ? ` · ${me.thana.name}` : ""}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
