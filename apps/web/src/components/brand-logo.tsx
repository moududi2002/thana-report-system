// apps/web/src/components/brand-logo.tsx
import { cn } from "@repo/ui";

/** সংগঠনের লোগো (public/logo.svg) */
export function BrandLogo({ className, priority }: { className?: string; priority?: boolean }) {
  return (
    // SVG ছোট ও স্থির, তাই next/image-এর অপ্টিমাইজেশন দরকার নেই
    <img
      src="/logo.svg"
      alt="লোগো"
      width={75}
      height={75}
      className={cn("size-11 shrink-0 object-contain", className)}
      fetchPriority={priority ? "high" : undefined}
      draggable={false}
    />
  );
}

/** লোগো + অ্যাপের নাম */
export function BrandMark({
  subtitle,
  light,
  className,
}: {
  subtitle?: string;
  light?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("flex min-w-0 items-center gap-3", className)}>
      <span className={cn("grid size-12 shrink-0 place-items-center rounded-2xl", light ? "bg-white shadow-md" : "bg-white ring-1 ring-brand-100")}>
        <BrandLogo className="size-9" priority />
      </span>
      <div className="min-w-0">
        <p className={cn("truncate text-base font-bold leading-tight", light ? "text-white" : "text-brand-900")}>
          থানা রিপোর্ট ব্যবস্থাপনা
        </p>
        {subtitle ? (
          <p className={cn("truncate text-xs", light ? "text-gold-300" : "text-brand-900/60")}>{subtitle}</p>
        ) : null}
      </div>
    </div>
  );
}
