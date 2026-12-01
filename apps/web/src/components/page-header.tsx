// apps/web/src/components/page-header.tsx
import { IslamicStar } from "@repo/ui";
import type { ReactNode } from "react";

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <div className="flex items-center gap-2">
          <IslamicStar className="size-5 text-gold-500" />
          <h1 className="text-2xl font-bold text-brand-900 sm:text-3xl">{title}</h1>
        </div>
        {description ? <p className="mt-1.5 text-sm text-brand-900/60">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}