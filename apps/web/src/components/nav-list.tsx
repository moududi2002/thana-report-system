// apps/web/src/components/nav-list.tsx
"use client";

import { cn } from "@repo/ui";
import { motion } from "motion/react";
import Link from "next/link";
import { isActive, NAV_GROUP_LABEL, type NavGroup, type NavItem } from "@/lib/nav";

export function NavList({
  items,
  pathname,
  layoutId,
  onNavigate,
}: {
  items: NavItem[];
  pathname: string;
  layoutId: string;
  onNavigate?: () => void;
}) {
  // ক্রম বজায় রেখে গ্রুপে ভাগ
  const groups = items.reduce<{ group: NavGroup; items: NavItem[] }[]>((acc, item) => {
    const last = acc[acc.length - 1];
    if (last && last.group === item.group) last.items.push(item);
    else acc.push({ group: item.group, items: [item] });
    return acc;
  }, []);

  return (
    <nav className="space-y-5">
      {groups.map(({ group, items: groupItems }) => (
        <div key={group}>
          <p className="mb-1.5 px-3.5 text-[11px] font-semibold uppercase tracking-wider text-brand-200/60">
            {NAV_GROUP_LABEL[group]}
          </p>
          <div className="space-y-1">
            {groupItems.map((item) => {
              const active = isActive(pathname, item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[15px] font-medium transition-colors",
                    active ? "text-white" : "text-brand-100/80 hover:bg-white/[0.07] hover:text-white",
                  )}
                >
                  {active ? (
                    <motion.span
                      layoutId={layoutId}
                      className="absolute inset-0 rounded-xl bg-white/[0.12] ring-1 ring-white/15"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    >
                      <span className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-gold-500" />
                    </motion.span>
                  ) : null}
                  <Icon className={cn("relative size-5 shrink-0", active && "text-gold-400")} />
                  <span className="relative">{item.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}
