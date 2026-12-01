// apps/web/src/components/nav-list.tsx
"use client";

import { cn } from "@repo/ui";
import { motion } from "motion/react";
import Link from "next/link";
import type { NavItem } from "@/lib/nav";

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
  return (
    <nav className="space-y-1">
      {items.map((item) => {
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "relative flex items-center gap-3 rounded-xl px-3.5 py-3 text-[15px] font-medium transition-colors",
              active ? "text-brand-950" : "text-brand-100/85 hover:bg-white/10 hover:text-white",
            )}
          >
            {active ? (
              <motion.span
                layoutId={layoutId}
                className="absolute inset-0 rounded-xl bg-gradient-to-r from-gold-400 to-gold-300 shadow-md"
                transition={{ type: "spring", stiffness: 380, damping: 32 }}
              />
            ) : null}
            <Icon className="relative size-5 shrink-0" />
            <span className="relative">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}