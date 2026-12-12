// apps/web/src/components/report/staff-entries-card.tsx
"use client";

import { Button, Card, Select } from "@repo/ui";
import { BLOOD_OPTIONS } from "@repo/validation";
import { LuPlus, LuTrash2, LuUserPlus } from "react-icons/lu";
import { toBn, toEn } from "@/lib/bn";
import { emptyStaff, type StaffForm } from "./use-report-editor";
import { ReportField } from "./report-field";

const MAX_ROWS = 300;

type TextField = Exclude<keyof StaffForm, "name" | "bloodGroup" | "workerSince" | "thanaCode">;

const FIELDS: { key: TextField; label: string }[] = [
  { key: "instCategory", label: "প্রতিষ্ঠানের ধরন › ক্যাটাগরি" },
  { key: "instSubCategory", label: "সাব-ক্যাটাগরি" },
  { key: "classYear", label: "শ্রেণি/বর্ষ" },
  { key: "subject", label: "বিষয়/বিভাগ" },
  { key: "responsibility", label: "দায়িত্ব" },
  { key: "sector", label: "পেশাগত টার্গেট › সেক্টর" },
  { key: "subSector", label: "সাব-সেক্টর" },
  { key: "district", label: "নিজ জেলা" },
  { key: "upazila", label: "উপজেলা" },
];

/** কর্মী বৃদ্ধি তালিকা: শিরোনাম স্থির, শুধু সারি যোগ/বাদ */
export function StaffEntriesCard({
  items,
  thanaCode,
  readOnly,
  onChange,
}: {
  items: StaffForm[];
  thanaCode: number;
  readOnly: boolean;
  onChange: (next: StaffForm[]) => void;
}) {
  const update = (i: number, patch: Partial<StaffForm>) =>
    onChange(items.map((it, idx) => (idx === i ? { ...it, ...patch } : it)));

  return (
    <Card className="overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-brand-100 bg-gradient-to-r from-brand-800 to-brand-700 px-5 py-3.5 text-ivory-50">
        <div>
          <h3 className="font-bold">কর্মী বৃদ্ধি তালিকা : মানউন্নয়ন</h3>
          <p className="mt-0.5 text-xs text-brand-100/80">
            ক্রম ও থানা কোড নিজে বসে। নাম ছাড়া সারি সংরক্ষিত হয় না।
          </p>
        </div>
        <span className="shrink-0 rounded-lg bg-white/10 px-3 py-1 text-sm">মোট {toBn(items.length)} জন</span>
      </div>

      <div className="space-y-3 p-3 sm:p-4">
        {items.length === 0 ? (
          <p className="py-6 text-center text-sm text-brand-900/55">এখনও কোনো কর্মী যোগ করা হয়নি।</p>
        ) : null}

        {items.map((it, i) => (
          <div key={i} className="rounded-xl border border-brand-100 bg-white p-3">
            <div className="mb-3 flex items-center gap-2">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-700 text-sm font-bold text-white">
                {toBn(i + 1)}
              </span>
              <div className="min-w-0 flex-1">
                <ReportField
                  type="text"
                  label={`কর্মীর নাম ${toBn(i + 1)}`}
                  placeholder="কর্মীর নাম"
                  value={it.name}
                  computed={false}
                  overridden={false}
                  readOnly={readOnly}
                  onChange={(v) => update(i, { name: v })}
                  onOverride={() => undefined}
                />
              </div>
              <span className="hidden shrink-0 rounded-lg bg-brand-50 px-2.5 py-2 text-xs text-brand-800 sm:block">
                থানা কোড {toBn(it.thanaCode ?? thanaCode)}
              </span>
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
              ) : null}
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {FIELDS.map((f) => (
                <label key={f.key} className="block">
                  <span className="mb-1 block text-xs text-brand-900/65">{f.label}</span>
                  <ReportField
                    type="text"
                    label={f.label}
                    value={it[f.key]}
                    computed={false}
                    overridden={false}
                    readOnly={readOnly}
                    onChange={(v) => update(i, { [f.key]: v } as Partial<StaffForm>)}
                    onOverride={() => undefined}
                  />
                </label>
              ))}
              <label className="block">
                <span className="mb-1 block text-xs text-brand-900/65">কর্মী হওয়ার তারিখ</span>
                <ReportField
                  type="text"
                  label="কর্মী হওয়ার তারিখ"
                  placeholder="০৫-০৩-২৪"
                  value={toBn(it.workerSince)}
                  computed={false}
                  overridden={false}
                  readOnly={readOnly}
                  onChange={(v) => update(i, { workerSince: toEn(v) })}
                  onOverride={() => undefined}
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs text-brand-900/65">ব্লাডগ্রুপ</span>
                <Select
                  disabled={readOnly}
                  value={it.bloodGroup}
                  onChange={(e) => update(i, { bloodGroup: e.target.value })}
                >
                  {BLOOD_OPTIONS.map((b) => (
                    <option key={b} value={b}>{b === "" ? "বাছুন" : b}</option>
                  ))}
                </Select>
              </label>
            </div>
          </div>
        ))}

        {!readOnly ? (
          <Button
            type="button"
            variant="outline"
            disabled={items.length >= MAX_ROWS}
            onClick={() => onChange([...items, emptyStaff()])}
          >
            <LuUserPlus className="size-4" /> নতুন কর্মী যোগ করুন
            <LuPlus className="size-3.5 opacity-0" />
          </Button>
        ) : null}
      </div>
    </Card>
  );
}
