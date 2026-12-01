// apps/web/src/components/count-up.tsx
"use client";

import { animate } from "motion/react";
import { useEffect, useState } from "react";
import { toBn } from "@/lib/bn";

export function CountUp({ value }: { value: number }) {
  const [shown, setShown] = useState(0);

  useEffect(() => {
    const controls = animate(0, value, {
      duration: 0.9,
      ease: "easeOut",
      onUpdate: (v) => setShown(Math.round(v)),
    });
    return () => controls.stop();
  }, [value]);

  return <>{toBn(shown)}</>;
}