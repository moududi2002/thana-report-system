// apps/web/src/components/report/list-field-card.tsx
"use client";

import { Button, Card } from "@repo/ui";
import { useState } from "react";
import { LuPlus, LuTrash2 } from "react-icons/lu";
import { toBn } from "@/lib/bn";
import { ReportField } from "./report-field";

const MAX_LINES = 30;

/** প্রতি লাইন = একটি পয়েন্ট; মান হিসেবে নতুন-লাইন দিয়ে জোড়া একটি লেখা সংরক্ষিত হয় */
export function ListFieldCard({
  label,
  hint,
  value,
  readOnly,
  onChange,
}: {
  label: string;
  hint?: string | undefined;
  value: string;
  readOnly: boolean;
  onChange: (value: string) => void;
}) {
  // ফাঁকা সারি সম্পাদনার সময় রাখার জন্য স্থানীয় তালিকা; বাইরে শুধু ভরা লাইন যায়
  const [lines, setLines] = useState<string[]>(() => (value ? value.split("\n") : []));

  const commit = (next: string[]) => {
    setLines(next);
    onChange(next.map((l) => l.trim()).filter(Boolean).join("\n"));
  };

  return (
    <Card className="overflow-hidden">
      <div className="border-b border-brand-100 bg-gradient-to-r from-brand-800 to-brand-700 px-5 py-3.5 text-ivory-50">
        <h3 className="font-bold">{label}</h3>
        {hint ? <p className="mt-0.5 text-xs text-brand-100/80">{hint}। ক্রম (১।, ২।…) ছাপার সময় নিজে বসবে।</p> : null}
      </div>
      <div className="space-y-2.5 p-3 sm:p-4">
        {lines.length === 0 ? (
          <p className="py-3 text-center text-sm text-brand-900/55">এখনও কোনো পয়েন্ট নেই।</p>
        ) : null}
        {lines.map((line, i) => (
          <div key={i} className="grid grid-cols-[2rem_1fr_auto] items-center gap-2">
            <span className="text-center text-sm font-semibold text-gold-700">{toBn(i + 1)}।</span>
            <ReportField
              type="text"
              label={`${label} ${toBn(i + 1)}`}
              value={line}
              computed={false}
              overridden={false}
              readOnly={readOnly}
              onChange={(v) => commit(lines.map((l, idx) => (idx === i ? v : l)))}
              onOverride={() => undefined}
            />
            {!readOnly ? (
              <Button
                type="button"
                size="icon"
                variant="ghost"
                aria-label="পয়েন্ট মুছুন"
                onClick={() => commit(lines.filter((_, idx) => idx !== i))}
              >
                <LuTrash2 className="size-4 text-rose-600" />
              </Button>
            ) : (
              <span />
            )}
          </div>
        ))}
        {!readOnly ? (
          <Button
            type="button"
            variant="outline"
            disabled={lines.length >= MAX_LINES}
            onClick={() => setLines([...lines, ""])}
          >
            <LuPlus className="size-4" /> নতুন পয়েন্ট
          </Button>
        ) : null}
      </div>
    </Card>
  );
}
