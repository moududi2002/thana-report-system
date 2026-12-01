// packages/ui/src/islamic.tsx
import { cn } from "./lib/cn";

/** ৮-কোণা ইসলামি তারা */
export function IslamicStar({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={cn("size-6", className)} fill="currentColor" aria-hidden="true">
      <path d="M50 2 61 25 85 15 75 39 98 50 75 61 85 85 61 75 50 98 39 75 15 85 25 61 2 50 25 39 15 15 39 25Z" />
    </svg>
  );
}

/** সোনালি বিভাজক অলংকরণ */
export function Ornament({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-3 text-gold-500", className)} aria-hidden="true">
      <span className="h-px flex-1 bg-gradient-to-r from-transparent to-gold-500/60" />
      <IslamicStar className="size-4" />
      <span className="h-px flex-1 bg-gradient-to-l from-transparent to-gold-500/60" />
    </div>
  );
}