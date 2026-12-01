// packages/ui/src/card.tsx
import type { ComponentProps } from "react";
import { cn } from "./lib/cn";

export function Card({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-brand-100 bg-white/90 shadow-[0_1px_2px_rgba(15,76,57,.06),0_8px_24px_-12px_rgba(15,76,57,.18)] backdrop-blur",
        className,
      )}
      {...props}
    />
  );
}