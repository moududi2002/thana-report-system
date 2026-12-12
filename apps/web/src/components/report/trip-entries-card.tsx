// apps/web/src/components/report/trip-entries-card.tsx
"use client";

import type { TripOptionDto } from "@repo/contracts";
import {
  Button, Card, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
  Field, Input, Select,
} from "@repo/ui";
import { useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { LuPlus, LuTrash2 } from "react-icons/lu";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { toBn, toEn } from "@/lib/bn";
import { useTripOptions } from "@/lib/queries";
import type { TripForm } from "./use-report-editor";

const NEW = "__new__";
const MAX_ROWS = 100;
const digits = (v: string) => Number(toEn(v).replace(/\D/g, "")) || 0;

/** শাখার সব থানার জন্য এক তালিকায় নতুন অপশন যোগ */
function AddOptionDialog({
  kind,
  onClose,
  onCreated,
}: {
  kind: "ROLE" | "PURPOSE";
  onClose: () => void;
  onCreated: (o: TripOptionDto) => void;
}) {
  const queryClient = useQueryClient();
  const [label, setLabel] = useState("");
  const [busy, setBusy] = useState(false);
  const title = kind === "ROLE" ? "নতুন দায়িত্ব যোগ" : "নতুন উপলক্ষ্য যোগ";

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (label.trim().length < 2) {
      toast.error("কমপক্ষে ২ অক্ষর লিখুন");
      return;
    }
    setBusy(true);
    try {
      const created = await api<TripOptionDto>("/trip-options", { method: "POST", body: { kind, label: label.trim() } });
      await queryClient.invalidateQueries({ queryKey: ["trip-options"] });
      toast.success("তালিকায় যোগ হয়েছে; সব থানার ড্রপডাউনে দেখা যাবে");
      onCreated(created);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "যোগ করা যায়নি");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>এটি শাখার সব থানার ড্রপডাউনে যুক্ত হবে।</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4" noValidate>
          <Field label={kind === "ROLE" ? "দায়িত্বের নাম" : "উপলক্ষ্যের নাম"}>
            <Input autoFocus value={label} onChange={(e) => setLabel(e.target.value)} />
          </Field>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>বাতিল</Button>
            <Button type="submit" loading={busy}>যোগ করুন</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function TripEntriesCard({
  items,
  readOnly,
  onChange,
}: {
  items: TripForm[];
  readOnly: boolean;
  onChange: (next: TripForm[]) => void;
}) {
  const { data: options = [] } = useTripOptions();
  const [adding, setAdding] = useState<{ row: number; kind: "ROLE" | "PURPOSE" } | null>(null);

  const roles = options.filter((o) => o.kind === "ROLE");
  const purposes = options.filter((o) => o.kind === "PURPOSE");
  const update = (i: number, patch: Partial<TripForm>) =>
    onChange(items.map((it, idx) => (idx === i ? { ...it, ...patch } : it)));

  const renderSelect = (i: number, kind: "ROLE" | "PURPOSE", list: TripOptionDto[], value: string) => (
    <Select
      disabled={readOnly}
      value={value}
      aria-label={kind === "ROLE" ? "দায়িত্ব" : "উপলক্ষ্য"}
      onChange={(e) => {
        if (e.target.value === NEW) setAdding({ row: i, kind });
        else update(i, kind === "ROLE" ? { roleId: e.target.value } : { purposeId: e.target.value });
      }}
    >
      <option value="">{kind === "ROLE" ? "দায়িত্ব বাছুন" : "উপলক্ষ্য বাছুন"}</option>
      {list.map((o) => (
        <option key={o.id} value={o.id}>{o.label}</option>
      ))}
      {!readOnly ? <option value={NEW}>＋ নতুন যোগ করুন…</option> : null}
    </Select>
  );

  return (
    <Card className="overflow-hidden">
      <div className="border-b border-brand-100 bg-gradient-to-r from-brand-800 to-brand-700 px-5 py-3.5 text-ivory-50">
        <h3 className="font-bold">সফর রিপোর্ট</h3>
        <p className="mt-0.5 text-xs text-brand-100/80">
          দায়িত্ব বা উপলক্ষ্য তালিকায় না থাকলে "নতুন যোগ করুন" বাছুন; সব থানার তালিকায় যুক্ত হবে। দায়িত্ব ও উপলক্ষ্য দুটোই না বাছলে সারি সংরক্ষিত হয় না।
        </p>
      </div>

      <div className="space-y-3 p-3 sm:p-4">
        {items.length === 0 ? (
          <p className="py-6 text-center text-sm text-brand-900/55">এখনও কোনো সফর যোগ করা হয়নি।</p>
        ) : null}

        {items.map((it, i) => (
          <div key={i} className="rounded-xl border border-brand-100 bg-white p-3">
            <div className="grid gap-2.5 md:grid-cols-[1fr_1fr_6rem_6rem_auto] md:items-end">
              <label className="block">
                <span className="mb-1 block text-xs text-brand-900/65">দায়িত্ব</span>
                {renderSelect(i, "ROLE", roles, it.roleId)}
              </label>
              <label className="block">
                <span className="mb-1 block text-xs text-brand-900/65">উপলক্ষ্য</span>
                {renderSelect(i, "PURPOSE", purposes, it.purposeId)}
              </label>
              <label className="block">
                <span className="mb-1 block text-xs text-brand-900/65">দিন</span>
                <Input
                  inputMode="numeric"
                  readOnly={readOnly}
                  className="text-center"
                  value={toBn(it.days)}
                  onChange={(e) => update(i, { days: Math.min(366, digits(e.target.value)) })}
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs text-brand-900/65">বার</span>
                <Input
                  inputMode="numeric"
                  readOnly={readOnly}
                  className="text-center"
                  value={toBn(it.times)}
                  onChange={(e) => update(i, { times: Math.min(9999, digits(e.target.value)) })}
                />
              </label>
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
          </div>
        ))}

        {!readOnly ? (
          <Button
            type="button"
            variant="outline"
            disabled={items.length >= MAX_ROWS}
            onClick={() => onChange([...items, { roleId: "", purposeId: "", days: 0, times: 0 }])}
          >
            <LuPlus className="size-4" /> নতুন সফর যোগ করুন
          </Button>
        ) : null}
      </div>

      {adding ? (
        <AddOptionDialog
          kind={adding.kind}
          onClose={() => setAdding(null)}
          onCreated={(o) => {
            update(adding.row, adding.kind === "ROLE" ? { roleId: o.id } : { purposeId: o.id });
            setAdding(null);
          }}
        />
      ) : null}
    </Card>
  );
}
