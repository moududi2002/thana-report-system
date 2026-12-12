// apps/web/src/components/mobile-nav.tsx
"use client";

import type { MeDto } from "@repo/contracts";
import { cn } from "@repo/ui";
import { motion } from "motion/react";
import Link from "next/link";
import { LuMenu } from "react-icons/lu";
import { isActive, navItemsFor } from "@/lib/nav";

/** মোবাইলে নিচের নেভিগেশন বার: প্রধান পাতাগুলো + পুরো মেনু */
export function MobileNav({ me, pathname, onMenu }: { me: MeDto; pathname: string; onMenu: () => void }) {
  const items = navItemsFor(me.role).filter((i) => i.mobile);

  return (
    <nav
      className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-brand-100 bg-white/95 shadow-[0_-8px_24px_-12px_rgba(8,47,84,.25)] backdrop-blur lg:hidden"
      aria-label="প্রধান নেভিগেশন"
    >
      <div className="mx-auto flex max-w-lg items-stretch justify-around px-1">
        {items.map((item) => {
          const active = isActive(pathname, item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex min-w-0 flex-1 flex-col items-center gap-1 px-1 pb-2 pt-2.5 text-[11px] font-medium",
                active ? "text-brand-700" : "text-brand-900/55",
              )}
            >
              {active ? (
                <motion.span
                  layoutId="mobile-nav-indicator"
                  className="absolute inset-x-4 top-0 h-[3px] rounded-b-full bg-gold-500"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                />
              ) : null}
              <Icon className={cn("size-[22px]", active && "text-gold-600")} />
              <span className="max-w-full truncate">{item.short ?? item.label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={onMenu}
          className="flex min-w-0 flex-1 flex-col items-center gap-1 px-1 pb-2 pt-2.5 text-[11px] font-medium text-brand-900/55"
        >
          <LuMenu className="size-[22px]" />
          <span>মেনু</span>
        </button>
      </div>
    </nav>
  );
}
