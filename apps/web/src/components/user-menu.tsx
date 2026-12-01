// apps/web/src/components/user-menu.tsx
"use client";

import { roleLabelBn, type MeDto } from "@repo/contracts";
import { cn } from "@repo/ui";
import { useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LuChevronDown, LuKeyRound, LuLogOut } from "react-icons/lu";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { ChangePasswordDialog } from "./change-password-dialog";

export function UserMenu({ me }: { me: MeDto }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [pwOpen, setPwOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  async function logout() {
    try {
      await api("/auth/logout", { method: "POST" });
    } catch {
      toast.error("লগআউট করা যায়নি");
      return;
    }
    queryClient.clear();
    router.replace("/login");
  }

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2.5 rounded-xl border border-brand-100 bg-white px-2.5 py-1.5 shadow-sm transition hover:border-gold-500/50"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <span className="grid size-8 place-items-center rounded-lg bg-brand-700 text-sm font-bold text-white">
          {me.name.trim().charAt(0)}
        </span>
        <span className="hidden text-left sm:block">
          <span className="block max-w-36 truncate text-sm font-semibold leading-tight text-brand-900">{me.name}</span>
          <span className="block text-xs leading-tight text-brand-900/55">{roleLabelBn[me.role]}</span>
        </span>
        <LuChevronDown className={cn("size-4 text-brand-700 transition", open && "rotate-180")} />
      </button>

      <AnimatePresence>
        {open ? (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 z-40 mt-2 w-60 overflow-hidden rounded-2xl border border-gold-500/30 bg-white p-1.5 shadow-xl"
          >
            <div className="px-3 py-2.5">
              <p className="truncate text-sm font-semibold text-brand-900">{me.name}</p>
              <p className="truncate text-xs text-brand-900/55">@{me.username}</p>
            </div>
            <div className="my-1 h-px bg-brand-100" />
            <button
              role="menuitem"
              onClick={() => {
                setOpen(false);
                setPwOpen(true);
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-brand-900 hover:bg-brand-50"
            >
              <LuKeyRound className="size-4" /> পাসওয়ার্ড পরিবর্তন
            </button>
            <button
              role="menuitem"
              onClick={logout}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-rose-600 hover:bg-rose-50"
            >
              <LuLogOut className="size-4" /> লগআউট
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <ChangePasswordDialog open={pwOpen} onOpenChange={setPwOpen} />
    </div>
  );
}