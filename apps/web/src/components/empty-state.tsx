// apps/web/src/components/empty-state.tsx
import { IslamicStar } from "@repo/ui";
import type { ReactNode } from "react";

export function EmptyState({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-gold-500/40 bg-white/60 px-6 py-14 text-center">
      <IslamicStar className="size-10 text-gold-400" />
      <h3 className="mt-4 text-lg font-semibold text-brand-900">{title}</h3>
      {description ? <p className="mt-1 max-w-sm text-sm text-brand-900/60">{description}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}