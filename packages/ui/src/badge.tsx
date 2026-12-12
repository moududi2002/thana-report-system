// packages/ui/src/badge.tsx
import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "./lib/cn";

const badge = cva("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium", {
  variants: {
    tone: {
      green: "bg-emerald-100 text-emerald-800",
      gold: "bg-gold-300/35 text-gold-700",
      blue: "bg-brand-100 text-brand-800",
      amber: "bg-amber-100 text-amber-800",
      gray: "bg-stone-200/70 text-stone-600",
      red: "bg-rose-100 text-rose-700",
    },
  },
  defaultVariants: { tone: "green" },
});

export function Badge({
  className,
  tone,
  ...props
}: ComponentProps<"span"> & VariantProps<typeof badge>) {
  return <span className={cn(badge({ tone }), className)} {...props} />;
}