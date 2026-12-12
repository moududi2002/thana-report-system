// apps/web/src/components/report/grid-block.tsx
"use client";

import { Card, cn } from "@repo/ui";
import type { GridBlock, GridColumn, GridRow } from "@repo/validation";
import { ReportField } from "./report-field";

export interface BlockContext {
  values: Record<string, string>;
  formulaKeys: Set<string>;
  overriddenKeys: Set<string>;
  invalidKeys: Set<string>;
  readOnly: boolean;
  onChange: (key: string, value: string) => void;
  onOverride: (key: string, value: string | null) => void;
}

/** পরপর একই গ্রুপের কলাম একত্র করে */
function chunkByGroup(cols: GridColumn[]) {
  const chunks: { group?: string; cols: GridColumn[] }[] = [];
  for (const c of cols) {
    const last = chunks[chunks.length - 1];
    if (last && c.group && last.group === c.group) last.cols.push(c);
    else chunks.push({ group: c.group, cols: [c] });
  }
  return chunks;
}

export function GridBlockView({ block, ctx }: { block: GridBlock; ctx: BlockContext }) {
  const chunks = chunkByGroup(block.columns);
  const hasGroups = chunks.some((c) => c.group);

  const renderField = (ref: string, label: string, type: "number" | "text" = "number", placeholder?: string) => (
    <ReportField
      label={label}
      type={type}
      {...(placeholder ? { placeholder } : {})}
      value={ctx.values[ref] ?? ""}
      computed={ctx.formulaKeys.has(ref)}
      overridden={ctx.overriddenKeys.has(ref)}
      invalid={ctx.invalidKeys.has(ref)}
      readOnly={ctx.readOnly}
      onChange={(v) => ctx.onChange(ref, v)}
      onOverride={(v) => ctx.onOverride(ref, v)}
    />
  );

  /** সারির নাম: থানা-লিখিত হলে ইনপুট, নাহলে স্থির লেখা */
  const renderRowLabel = (row: GridRow) =>
    row.labelKey ? renderField(row.labelKey, "সারির নাম", "text", row.label) : row.label;

  return (
    <Card className="overflow-hidden">
      <div className="border-b border-brand-100 bg-gradient-to-r from-brand-800 to-brand-700 px-5 py-3.5 text-ivory-50">
        <h3 className="font-bold">{block.title}</h3>
        {block.note ? <p className="mt-0.5 text-xs text-brand-100/80">{block.note}</p> : null}
      </div>

      {/* ডেস্কটপ: টেবিল */}
      <div className="hidden overflow-x-auto lg:block">
        <table className="w-full border-separate border-spacing-0 text-sm">
          <thead>
            <tr>
              <th rowSpan={hasGroups ? 2 : 1} className="sticky left-0 z-10 min-w-44 border-b border-brand-100 bg-ivory-100 px-3 py-2 text-left font-semibold text-brand-900" />
              {chunks.map((ch, i) =>
                ch.group ? (
                  <th key={i} colSpan={ch.cols.length} className="border-b border-l border-brand-100 bg-ivory-100 px-2 py-2 text-center font-semibold text-brand-900">
                    {ch.group}
                  </th>
                ) : (
                  <th key={i} rowSpan={hasGroups ? 2 : 1} className="min-w-20 border-b border-l border-brand-100 bg-ivory-100 px-2 py-2 text-center font-semibold text-brand-900">
                    {ch.cols[0]!.label}
                  </th>
                ),
              )}
            </tr>
            {hasGroups ? (
              <tr>
                {chunks.flatMap((ch) =>
                  ch.group
                    ? ch.cols.map((c) => (
                        <th key={c.id} className="min-w-20 border-b border-l border-brand-100 bg-ivory-50 px-2 py-1.5 text-center text-xs font-medium text-brand-800">
                          {c.label}
                        </th>
                      ))
                    : [],
                )}
              </tr>
            ) : null}
          </thead>
          <tbody>
            {block.rows.map((row) => (
                <tr key={row.id} className={cn((row.id === "total" || row.id === "carried") && "bg-brand-50/70 font-semibold")}>
                <th scope="row" className="sticky left-0 z-10 border-b border-brand-100 bg-white px-3 py-2 text-left font-medium text-brand-900">
                  {renderRowLabel(row)}
                </th>
                {block.columns.map((col) => {
                  const ref = row.cells[col.id];
                  return (
                    <td key={col.id} className="border-b border-l border-brand-100 p-1.5">
                      {ref ? renderField(ref, `${row.label} — ${col.label}`, col.type) : null}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* মোবাইল/ট্যাবলেট: প্রতি সারির জন্য কার্ড */}
      <div className="space-y-3 p-3 lg:hidden">
        {block.rows.map((row) => (
            <div key={row.id} className={cn("rounded-xl border border-brand-100 p-3", row.id === "total" || row.id === "carried" ? "bg-brand-50/70" : "bg-white")}>
            <div className="mb-2.5 font-semibold text-brand-900">{renderRowLabel(row)}</div>
            <div className="space-y-3">
              {chunks.map((ch, i) => {
                const present = ch.cols.filter((c) => row.cells[c.id]);
                if (!present.length) return null;
                return (
                  <div key={i}>
                    {ch.group ? <p className="mb-1.5 text-xs font-semibold text-gold-700">{ch.group}</p> : null}
                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                      {present.map((c) => (
                        <label key={c.id} className={cn("block", c.type === "text" && "col-span-2 sm:col-span-3")}>
                          <span className="mb-1 block text-xs text-brand-900/65">{c.label}</span>
                          {renderField(row.cells[c.id]!, `${row.label} — ${c.label}`, c.type)}
                        </label>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}