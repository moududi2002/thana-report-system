// apps/web/src/components/report/expense-items-card.tsx
"use client";

import type { ExpenseItemDto } from "@repo/contracts";
import { Button, Card } from "@repo/ui";
import { LuPlus, LuTrash2 } from "react-icons/lu";
import { toBn } from "@/lib/bn";
import { ReportField } from "./report-field";

const MAX_ITEMS = 30;

/** থানা নিজে যে ব্যয়ের খাত যোগ করে; মোট ব্যয়ে আপনা-আপনি যুক্ত হয় */
export function ExpenseItemsCard({
  items,
  total,
  readOnly,
  onChange,
}: {
  items: ExpenseItemDto[];
  total: string;
  readOnly: boolean;
  onChange: (next: ExpenseItemDto[]) => void;
}) {
  const update = (i: number, patch: Partial<ExpenseItemDto>) =>
    onChange(items.map((it, idx) => (idx === i ? { ...it, ...patch } : it)));

  return (
    <Card className="overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-brand-100 bg-gradient-to-r from-gold-600 to-gold-500 px-5 py-3.5 text-brand-950">
        <div>
          <h3 className="font-bold">অতিরিক্ত ব্যয়</h3>
          <p className="mt-0.5 text-xs text-brand-950/70">
            তালিকায় নেই এমন খাত এখানে যোগ করুন। নাম ছাড়া সারি হিসাবে ধরা হয় না।
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-xs text-brand-950/70">মোট</p>
          <p className="text-lg font-bold">{total === "" ? "—" : toBn(total)}</p>
        </div>
      </div>

      <div className="space-y-2.5 p-3 sm:p-4">
        {items.length === 0 ? (
          <p className="py-4 text-center text-sm text-brand-900/55">এখনও কোনো অতিরিক্ত ব্যয় যোগ করা হয়নি।</p>
        ) : null}

        {items.map((it, i) => (
          <div key={i} className="grid grid-cols-[1fr_7.5rem_auto] items-center gap-2 sm:grid-cols-[1fr_10rem_auto]">
            <ReportField
              type="text"
              label={`খাতের নাম ${toBn(i + 1)}`}
              placeholder="খাতের নাম"
              value={it.label}
              computed={false}
              overridden={false}
              readOnly={readOnly}
              onChange={(v) => update(i, { label: v })}
              onOverride={() => undefined}
            />
            <ReportField
              label={`টাকা ${toBn(i + 1)}`}
              value={it.amount}
              computed={false}
              overridden={false}
              readOnly={readOnly}
              onChange={(v) => update(i, { amount: v })}
              onOverride={() => undefined}
            />
            {!readOnly ? (
              <Button
                type="button"
                size="icon"
                variant="ghost"
                aria-label="সারি মুছুন"
                onClick={() => onChange(items.filter((_, idx) => idx !== i))}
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
            disabled={items.length >= MAX_ITEMS}
            onClick={() => onChange([...items, { label: "", amount: "" }])}
          >
            <LuPlus className="size-4" /> নতুন খাত যোগ করুন
          </Button>
        ) : null}
      </div>
    </Card>
  );
}