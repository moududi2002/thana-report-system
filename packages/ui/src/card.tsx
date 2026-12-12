// packages/ui/src/card.tsx
import type { ComponentProps } from "react";
import { cn } from "./lib/cn";

export function Card({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-brand-100 bg-white/90 shadow-[0_1px_2px_rgba(8,47,84,.05),0_10px_28px_-14px_rgba(8,47,84,.22)] backdrop-blur",
        className,
      )}
      {...props}
    />
  );
}