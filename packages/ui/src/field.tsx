// packages/ui/src/field.tsx
import type { ComponentProps, ReactNode } from "react";
import { LuChevronDown } from "react-icons/lu";
import { cn } from "./lib/cn";

const control =
  "h-11 w-full rounded-xl border border-brand-200 bg-white px-4 text-sm text-brand-950 outline-none transition placeholder:text-brand-900/40 focus:border-gold-500 focus:ring-2 focus:ring-gold-500/30 disabled:bg-brand-50 disabled:opacity-70 aria-[invalid=true]:border-rose-400 aria-[invalid=true]:ring-rose-200";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(control, className)} {...props} />;
}

export function Select({ className, children, ...props }: ComponentProps<"select">) {
  return (
    <div className="relative">
      <select className={cn(control, "appearance-none pr-10", className)} {...props}>
        {children}
      </select>
      <LuChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-brand-700" />
    </div>
  );
}

export function Field({
  label,
  error,
  hint,
  children,
  className,
}: {
  label: string;
  error?: string | undefined;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("block space-y-1.5", className)}>
      <span className="text-sm font-medium text-brand-900">{label}</span>
      {children}
      {error ? (
        <span className="block text-xs text-rose-600">{error}</span>
      ) : hint ? (
        <span className="block text-xs text-brand-900/55">{hint}</span>
      ) : null}
    </label>
  );
}