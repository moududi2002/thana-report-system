// apps/web/src/app/(auth)/login/login-view.tsx
"use client";

import type { MeDto } from "@repo/contracts";
import { Button, Field, Input, IslamicStar } from "@repo/ui";
import { loginSchema } from "@repo/validation";
import { useQueryClient } from "@tanstack/react-query";
import { motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { LuEye, LuEyeOff, LuFileText, LuLock, LuShieldCheck, LuUser, LuUsers } from "react-icons/lu";
import { toast } from "sonner";
import { BrandLogo } from "@/components/brand-logo";
import { Wave } from "@/components/wave";
import { api, ApiError } from "@/lib/api";
import { toFieldErrors } from "@/lib/forms";

const FEATURES = [
  { icon: LuFileText, text: "মাসিক রিপোর্ট তৈরি, সংরক্ষণ ও জমা" },
  { icon: LuShieldCheck, text: "শাখার অনুমোদন ও সংশোধন প্রক্রিয়া" },
  { icon: LuUsers, text: "থানা ভিত্তিক নিরাপদ অ্যাক্সেস" },
];

export function LoginView() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // আগে থেকে লগইন থাকলে সরাসরি ড্যাশবোর্ডে
  useEffect(() => {
    api<MeDto>("/auth/me")
      .then(() => router.replace("/dashboard"))
      .catch(() => undefined);
  }, [router]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const parsed = loginSchema.safeParse({ username, password });
    if (!parsed.success) {
      setErrors(toFieldErrors(parsed.error.issues));
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      const me = await api<MeDto>("/auth/login", { method: "POST", body: parsed.data });
      queryClient.setQueryData(["me"], me);
      router.replace("/dashboard");
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "লগইন করা যায়নি";
      toast.error(message);
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      {/* বাম প্যানেল (বড় স্ক্রিন) / উপরের ব্যানার (মোবাইল) */}
      <section className="bg-navy relative overflow-hidden text-ivory-50">
        <div className="bg-islamic absolute inset-0 opacity-[0.06]" />
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-gold-500 via-gold-400 to-crimson-500" />
        <motion.div
          className="absolute -right-40 -top-40 hidden text-gold-400/10 lg:block"
          animate={{ rotate: 360 }}
          transition={{ duration: 160, repeat: Infinity, ease: "linear" }}
        >
          <IslamicStar className="size-[34rem]" />
        </motion.div>

        {/* মোবাইল ব্যানার */}
        <div className="relative px-6 pb-16 pt-10 text-center lg:hidden">
          <motion.span
            className="mx-auto grid size-20 place-items-center rounded-3xl bg-white shadow-xl"
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 260, damping: 20 }}
          >
            <BrandLogo className="size-14" priority />
          </motion.span>
          <h1 className="mt-4 text-2xl font-bold">থানা রিপোর্ট ব্যবস্থাপনা</h1>
          <p className="mt-1 text-sm text-gold-300">শাখা ও থানার মাসিক রিপোর্ট</p>
        </div>
        <Wave className="absolute inset-x-0 bottom-0 text-ivory-50 lg:hidden" />

        {/* ডেস্কটপ প্যানেল */}
        <div className="relative hidden h-full flex-col justify-between p-12 lg:flex">
          <div className="flex items-center gap-3">
            <span className="grid size-14 place-items-center rounded-2xl bg-white shadow-lg shadow-black/20">
              <BrandLogo className="size-10" priority />
            </span>
            <span className="text-lg font-semibold tracking-wide">থানা রিপোর্ট ব্যবস্থাপনা</span>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: "easeOut" }}
          >
            <p className="font-arabic text-4xl leading-relaxed text-gold-300" dir="rtl">
              بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
            </p>
            <div className="my-6 flex max-w-xs items-center gap-3" aria-hidden="true">
              <span className="h-px flex-1 bg-gradient-to-r from-transparent to-gold-400/70" />
              <IslamicStar className="size-4 text-gold-400" />
              <span className="h-px flex-1 bg-gradient-to-l from-transparent to-gold-400/70" />
            </div>
            <h1 className="text-4xl font-bold leading-tight xl:text-5xl">
              শাখা ও থানার রিপোর্ট,
              <br />
              <span className="text-gold-400">এক জায়গায় গোছানো</span>
            </h1>
            <ul className="mt-9 space-y-4">
              {FEATURES.map(({ icon: Icon, text }, i) => (
                <motion.li
                  key={text}
                  className="flex items-center gap-3 text-brand-100"
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.35 + i * 0.12 }}
                >
                  <span className="grid size-10 place-items-center rounded-xl bg-white/10 text-gold-400 ring-1 ring-white/10">
                    <Icon className="size-5" />
                  </span>
                  {text}
                </motion.li>
              ))}
            </ul>
          </motion.div>

          <p className="text-sm text-brand-200/70">© থানা রিপোর্ট ব্যবস্থাপনা সিস্টেম</p>
        </div>
      </section>

      {/* ডান প্যানেল: ফর্ম */}
      <section className="relative -mt-6 flex items-start justify-center px-4 pb-10 lg:mt-0 lg:items-center lg:py-10">
        <motion.div
          className="relative w-full max-w-md"
          initial={{ opacity: 0, y: 20, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
        >
          <div className="rounded-3xl border border-brand-100 bg-white p-6 shadow-[0_24px_60px_-24px_rgba(8,47,84,.4)] sm:p-8">
            <h2 className="text-2xl font-bold text-brand-900">আসসালামু আলাইকুম</h2>
            <p className="mt-1 text-sm text-brand-900/60">চালিয়ে যেতে আপনার অ্যাকাউন্টে লগইন করুন</p>
            <div className="my-5 h-1 w-14 rounded-full bg-gradient-to-r from-gold-500 to-brand-700" />

            <form onSubmit={onSubmit} className="space-y-4" noValidate>
              <Field label="ইউজারনেম" error={errors.username}>
                <div className="relative">
                  <LuUser className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-brand-700/60" />
                  <Input
                    className="pl-10"
                    autoComplete="username"
                    autoCapitalize="none"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    aria-invalid={Boolean(errors.username)}
                    placeholder="আপনার ইউজারনেম"
                  />
                </div>
              </Field>

              <Field label="পাসওয়ার্ড" error={errors.password}>
                <div className="relative">
                  <LuLock className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-brand-700/60" />
                  <Input
                    className="pl-10 pr-11"
                    type={show ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    aria-invalid={Boolean(errors.password)}
                    placeholder="আপনার পাসওয়ার্ড"
                  />
                  <button
                    type="button"
                    onClick={() => setShow((s) => !s)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-brand-700/70 hover:bg-brand-50"
                    aria-label={show ? "পাসওয়ার্ড লুকান" : "পাসওয়ার্ড দেখান"}
                  >
                    {show ? <LuEyeOff className="size-4" /> : <LuEye className="size-4" />}
                  </button>
                </div>
              </Field>

              <Button type="submit" size="lg" className="w-full" loading={busy}>
                লগইন করুন
              </Button>
            </form>
          </div>
          <p className="mt-5 text-center text-xs text-brand-900/45 lg:hidden">© থানা রিপোর্ট ব্যবস্থাপনা সিস্টেম</p>
        </motion.div>
      </section>
    </main>
  );
}
