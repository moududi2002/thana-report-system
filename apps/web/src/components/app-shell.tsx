// apps/web/src/components/app-shell.tsx
"use client";

import { IslamicStar } from "@repo/ui";
import { AnimatePresence, motion } from "motion/react";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { LuMenu, LuX } from "react-icons/lu";
import { useMe } from "@/lib/queries";
import { SidebarContent } from "./sidebar-content";
import { UserMenu } from "./user-menu";

function Splash() {
  return (
    <div className="grid min-h-dvh place-items-center bg-ivory-50">
      <motion.div animate={{ rotate: 360 }} transition={{ duration: 6, repeat: Infinity, ease: "linear" }}>
        <IslamicStar className="size-14 text-gold-500" />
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
              className="fixed inset-0 z-40 bg-brand-950/50 backdrop-blur-sm lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawer(false)}
            />
            <motion.aside
              key="drawer"
              className="fixed inset-y-0 left-0 z-50 w-[82%] max-w-72 lg:hidden"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 340, damping: 34 }}
            >
              <SidebarContent me={me} pathname={pathname} layoutId="nav-mobile" onNavigate={() => setDrawer(false)} />
              <button
                onClick={() => setDrawer(false)}
                className="absolute right-3 top-4 rounded-lg p-2 text-brand-100 hover:bg-white/10"
                aria-label="মেনু বন্ধ করুন"
              >
                <LuX className="size-5" />
              </button>
            </motion.aside>
          </>
        ) : null}
      </AnimatePresence>

      {/* টপবার */}
      <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-brand-100/80 bg-ivory-50/85 px-4 backdrop-blur sm:px-6">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setDrawer(true)}
            className="rounded-xl border border-brand-100 bg-white p-2.5 text-brand-800 shadow-sm lg:hidden"
            aria-label="মেনু খুলুন"
          >
            <LuMenu className="size-5" />
          </button>
          <span className="font-semibold text-brand-900 lg:hidden">থানা রিপোর্ট</span>
        </div>
        <UserMenu me={me} />
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        <motion.div key={pathname} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
          {children}
        </motion.div>
      </main>
    </div>
  );
}