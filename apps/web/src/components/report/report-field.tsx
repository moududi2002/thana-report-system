// apps/web/src/components/report/report-field.tsx
"use client";

import { cn } from "@repo/ui";
import { useState } from "react";
import { LuPencil, LuRotateCcw } from "react-icons/lu";
import { toBn, toEn } from "@/lib/bn";

/** শুধু অঙ্ক, দশমিক বিন্দু ও মাইনাস রাখে (বাংলা অঙ্ক ইংরেজিতে বদলে) */
const sanitize = (raw: string) => toEn(raw).replace(/[^0-9.-]/g, "");

interface Props {
  label?: string;
  value: string;
  /** সংখ্যা (ডিফল্ট) নাকি লেখা */
  type?: "number" | "text";
  placeholder?: string;
  /** সূত্রে গণনা হওয়া ঘর? */
  computed: boolean;
  overridden: boolean;
  readOnly: boolean;
  invalid?: boolean;
  onChange: (value: string) => void;
  onOverride: (value: string | null) => void;
}

export function ReportField({
  label, value, type = "number", placeholder, computed, overridden, readOnly, invalid, onChange, onOverride,
}: Props) {
  const [editing, setEditing] = useState(false);

  const base =
    "h-10 w-full min-w-14 rounded-lg border px-2 text-sm outline-none transition focus:border-gold-500 focus:ring-2 focus:ring-gold-500/30";

  if (type === "text") {
    return (
      <input
        aria-label={label}
        readOnly={readOnly}
        value={value}
        placeholder={placeholder}
        maxLength={200}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          base,
          "min-w-36 border-brand-200 bg-white text-left text-brand-950 placeholder:text-brand-900/35 read-only:cursor-default read-only:border-transparent read-only:bg-brand-50 read-only:focus:ring-0",
          invalid && "border-rose-400 ring-2 ring-rose-200",
        )}
      />
    );
  }

  if (!computed) {
    return (
      <input
        aria-label={label}
        inputMode="decimal"
        readOnly={readOnly}
        value={toBn(value)}
        onChange={(e) => onChange(sanitize(e.target.value))}
        className={cn(
          base,
          "border-brand-200 bg-white text-center text-brand-950 read-only:cursor-default read-only:border-transparent read-only:bg-brand-50 read-only:focus:ring-0",
          invalid && "border-rose-400 ring-2 ring-rose-200",
        )}
      />
    );
  }

  // সূত্র-ঘর: স্বয়ংক্রিয়; পেন্সিলে চাপলে হাতে বদলানো যায়
  if (editing && !readOnly) {
    return (
      <input
        autoFocus
        aria-label={`${label ?? ""} (হাতে বদল)`}
        inputMode="decimal"
        defaultValue={toBn(value)}
        onBlur={(e) => {
          const v = sanitize(e.target.value);
          setEditing(false);
          if (v !== value) onOverride(v === "" ? null : v);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
          if (e.key === "Escape") setEditing(false);
        }}
        className={cn(base, "border-amber-400 bg-amber-50 text-center")}
      />
    );
  }

  return (
    <div
      className={cn(
        "group relative flex h-10 items-center justify-center rounded-lg border px-2 text-sm font-semibold",
        overridden
          ? "border-amber-400 bg-amber-50 text-amber-800"
          : "border-brand-100 bg-brand-50 text-brand-800",
      )}
      title={overridden ? "হাতে বদলানো মান" : "স্বয়ংক্রিয় হিসাব"}
    >
      <span>{value === "" ? "—" : toBn(value)}</span>
      {!readOnly ? (
        <span className="absolute right-0.5 top-0.5 flex gap-0.5 opacity-0 transition group-hover:opacity-100 group-focus-within:opacity-100 max-lg:opacity-100">
          {overridden ? (
            <button
              type="button"
              onClick={() => onOverride(null)}
              className="rounded p-1 text-amber-700 hover:bg-amber-100"
              aria-label="স্বয়ংক্রিয়ে ফিরুন"
            >
              <LuRotateCcw className="size-3" />
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="rounded p-1 text-brand-700 hover:bg-brand-100"
            aria-label="হাতে বদলান"
          >
            <LuPencil className="size-3" />
          </button>
        </span>
      ) : null}
    </div>
  );
}