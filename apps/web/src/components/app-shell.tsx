// apps/web/src/components/app-shell.tsx
"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { LuMenu, LuX } from "react-icons/lu";
import { useMe } from "@/lib/queries";
import { isActive, navItemsFor } from "@/lib/nav";
import { BrandLogo } from "./brand-logo";
import { MobileNav } from "./mobile-nav";
import { SidebarContent } from "./sidebar-content";
import { UserMenu } from "./user-menu";

function Splash() {
  return (
    <div className="bg-navy grid min-h-dvh place-items-center">
      <motion.div
        className="grid size-24 place-items-center rounded-3xl bg-white shadow-2xl"
        animate={{ scale: [1, 1.06, 1] }}
        transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
      >
        <BrandLogo className="size-16" priority />
      </motion.div>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { data: me, isPending } = useMe();
  const pathname = usePathname();
  const [drawer, setDrawer] = useState(false);

  // পেজ বদলালে ড্রয়ার বন্ধ
  useEffect(() => setDrawer(false), [pathname]);

  if (isPending || !me) return <Splash />;

  const current = navItemsFor(me.role).find((i) => isActive(pathname, i.href));

  return (
    <div className="min-h-dvh lg:pl-72">
      {/* ডেস্কটপ সাইডবার */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 lg:block">
        <SidebarContent me={me} pathname={pathname} layoutId="nav-desktop" />
      </aside>

      {/* মোবাইল ড্রয়ার */}
      <AnimatePresence>
        {drawer ? (
          <>
            <motion.div
              key="overlay"
              className="fixed inset-0 z-40 bg-brand-950/55 backdrop-blur-sm lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawer(false)}
            />
            <motion.aside
              key="drawer"
              className="fixed inset-y-0 left-0 z-50 w-[84%] max-w-72 lg:hidden"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 340, damping: 34 }}
            >
              <SidebarContent me={me} pathname={pathname} layoutId="nav-mobile" onNavigate={() => setDrawer(false)} />
              <button
                onClick={() => setDrawer(false)}
                className="absolute right-3 top-5 rounded-lg p-2 text-brand-100 hover:bg-white/10"
                aria-label="মেনু বন্ধ করুন"
              >
                <LuX className="size-5" />
              </button>
            </motion.aside>
          </>
        ) : null}
      </AnimatePresence>

      {/* টপবার */}
      <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-brand-100/80 bg-white/85 px-4 backdrop-blur-md sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <button
            onClick={() => setDrawer(true)}
            className="hidden rounded-xl border border-brand-100 bg-white p-2.5 text-brand-800 shadow-sm sm:block lg:hidden"
            aria-label="মেনু খুলুন"
          >
            <LuMenu className="size-5" />
          </button>
          <Link href="/dashboard" className="flex min-w-0 items-center gap-2.5 lg:hidden" aria-label="ড্যাশবোর্ড">
            <BrandLogo className="size-9" />
            <span className="truncate font-bold text-brand-900">থানা রিপোর্ট</span>
          </Link>
          {current ? (
            <div className="hidden min-w-0 items-center gap-2 text-sm lg:flex">
              <span className="text-brand-900/50">{me.branch.name}</span>
              <span className="text-brand-900/30">/</span>
              <span className="truncate font-semibold text-brand-900">{current.label}</span>
            </div>
          ) : null}
        </div>
        <UserMenu me={me} />
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 pb-28 pt-6 sm:px-6 sm:pt-8 lg:pb-10">
        <motion.div key={pathname} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
          {children}
        </motion.div>
      </main>

      <MobileNav me={me} pathname={pathname} onMenu={() => setDrawer(true)} />
    </div>
  );
}
