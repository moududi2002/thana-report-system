// apps/web/src/app/(auth)/login/login-view.tsx
"use client";

import type { MeDto } from "@repo/contracts";
import { Button, Field, Input, IslamicStar, Ornament } from "@repo/ui";
import { loginSchema } from "@repo/validation";
import { useQueryClient } from "@tanstack/react-query";
import { motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { LuEye, LuEyeOff, LuFileText, LuLock, LuShieldCheck, LuUser, LuUsers } from "react-icons/lu";
import { toast } from "sonner";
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
    <main className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      {/* বাম প্যানেল: শুধু বড় স্ক্রিনে */}
      <section className="relative hidden overflow-hidden bg-gradient-to-br from-brand-900 via-brand-800 to-brand-950 text-ivory-50 lg:block">
        <div className="bg-islamic absolute inset-0 opacity-[0.07]" />
        <motion.div
          className="absolute -right-40 -top-40 text-gold-400/15"
          animate={{ rotate: 360 }}
          transition={{ duration: 160, repeat: Infinity, ease: "linear" }}
        >
          <IslamicStar className="size-[34rem]" />
        </motion.div>
        <div className="relative flex h-full flex-col justify-between p-12">
          <div className="flex items-center gap-3">
            <IslamicStar className="size-8 text-gold-400" />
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
            <Ornament className="my-6 max-w-xs" />
            <h1 className="text-4xl font-bold leading-tight">
              শাখা ও থানার রিপোর্ট,
              <br />
              এক জায়গায় গোছানো
            </h1>
            <ul className="mt-8 space-y-4">
              {FEATURES.map(({ icon: Icon, text }, i) => (
                <motion.li
                  key={text}
                  className="flex items-center gap-3 text-brand-100"
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.35 + i * 0.12 }}
                >
                  <span className="grid size-9 place-items-center rounded-xl bg-white/10 text-gold-300">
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
      <section className="relative flex items-center justify-center px-4 py-10">
        <div className="bg-islamic pointer-events-none absolute inset-0 opacity-[0.05] lg:hidden" />
        <motion.div
          className="relative w-full max-w-md"
          initial={{ opacity: 0, y: 20, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
        >
          <div className="mb-6 text-center lg:hidden">
            <IslamicStar className="mx-auto size-10 text-gold-500" />
            <p className="font-arabic mt-2 text-2xl text-brand-800" dir="rtl">
              بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
            </p>
          </div>

          <div className="rounded-3xl border border-gold-500/30 bg-white/90 p-6 shadow-[0_20px_60px_-20px_rgba(15,76,57,.35)] backdrop-blur sm:p-8">
            <h2 className="text-2xl font-bold text-brand-900">স্বাগতম</h2>
            <p className="mt-1 text-sm text-brand-900/60">চালিয়ে যেতে আপনার অ্যাকাউন্টে লগইন করুন</p>
            <Ornament className="my-5" />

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
        </motion.div>
      </section>
    </main>
  );
}