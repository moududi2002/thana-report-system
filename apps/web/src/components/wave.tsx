// apps/web/src/components/wave.tsx
import { cn } from "@repo/ui";

/** নেভি প্যানেলের নিচের ঢেউ (shibir.org.bd-এর হিরোর মতো) */
export function Wave({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 1440 120"
      preserveAspectRatio="none"
      className={cn("block h-10 w-full sm:h-14", className)}
      aria-hidden="true"
    >
      <path
        fill="currentColor"
        opacity=".35"
        d="M0 64c120 22 240 33 360 26 160-9 260-52 420-52s280 46 420 52c96 4 168-8 240-22v52H0Z"
      />
      <path
        fill="currentColor"
        d="M0 88c140 18 260 20 380 10 150-13 250-48 400-48s270 40 410 46c100 4 180-4 250-14v38H0Z"
      />
    </svg>
  );
}
