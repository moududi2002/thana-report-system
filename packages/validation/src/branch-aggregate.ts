// packages/validation/src/branch-aggregate.ts
import { calculate, type AggMode, type Formulas, type Ref } from "./report-calc";
import { formatNum, parseNum, type ReportValues } from "./report-values";

/** একটি অনুমোদিত থানা-রিপোর্টের (snapshot) সংখ্যা */
export interface ThanaAggInput {
  /** হাতে-দেওয়া ইনপুট */
  inputs: ReportValues;
  /** সূত্র-ঘরে হাতে বসানো মান */
  overrides: ReportValues;
  /** চূড়ান্ত মান (ইনপুট + সূত্র + override) */
  values: ReportValues;
  /** ইঞ্জিনে ঢোকা বাড়তি কৃত্রিম মান (যেমন "secret~+removed:secret~+removed") */
  extra: ReportValues;
}

export interface AggOutput {
  inputs: ReportValues;
  extra: ReportValues;
  /** শাখার রিপোর্টে প্রযোজ্য override (থানা-যোগ) */
  overrides: ReportValues;
  /** চূড়ান্ত মান */
  values: ReportValues;
}

/** পূর্ণসংখ্যা হলে দশমিক ছাড়া, নইলে সর্বোচ্চ ২ অঙ্ক */
function formatSum(n: number): string {
  if (Number.isInteger(n)) return String(n);
  return formatNum(n, 2).replace(/0+$/, "").replace(/\.$/, "");
}

/** মানগুলো যোগ; কোনো সংখ্যা না থাকলে undefined */
function sumOf(values: (string | undefined)[]): string | undefined {
  const nums = values.map((v) => parseNum(v)).filter((n): n is number => n !== null);
  return nums.length ? formatSum(nums.reduce((s, n) => s + n, 0)) : undefined;
}

/** গড়/হার জাতীয় সূত্র যোগ করা অর্থহীন; এগুলো যোগফল থেকে নতুন করে হিসাব হয় */
const isRatio = (f: Formulas[string] | undefined): boolean =>
  !!f && typeof f.expr === "object" && (f.expr.op === "div" || f.expr.op === "pct");

function stripExtra(values: ReportValues, extra: ReportValues): ReportValues {
  const out = { ...values };
  for (const k of Object.keys(extra)) delete out[k];
  return out;
}

/**
 * একই মাসের একাধিক থানার রিপোর্ট → শাখার মাসিক সংখ্যা।
 * - ইনপুট ঘর: যোগফল
 * - যোগ-জাতীয় সূত্র-ঘর: যোগফল থেকে নতুন করে হিসাব; তবে কোনো থানা হাতে বদলালে সব থানার চূড়ান্ত মানের যোগফল
 * - গড়/হার: যোগফল থেকে নতুন করে হিসাব
 */
export function aggregateThanas(list: ThanaAggInput[], numericKeys: Ref[], formulas: Formulas): AggOutput {
  const inputs: ReportValues = {};
  for (const key of numericKeys) {
    const s = sumOf(list.map((l) => l.inputs[key]));
    if (s !== undefined) inputs[key] = s;
  }

  const extra: ReportValues = {};
  const extraKeys = new Set(list.flatMap((l) => Object.keys(l.extra)));
  for (const key of extraKeys) {
    const s = sumOf(list.map((l) => l.extra[key]));
    if (s !== undefined) extra[key] = s;
  }

  const overrides: ReportValues = {};
  const overridden = new Set(list.flatMap((l) => Object.keys(l.overrides)));
  for (const ref of overridden) {
    if (!(ref in formulas) || isRatio(formulas[ref])) continue;
    const s = sumOf(list.map((l) => l.values[ref]));
    if (s !== undefined) overrides[ref] = s;
  }

  const calc = calculate({ values: { ...inputs, ...extra }, formulas, overrides });
  return { inputs, extra, overrides, values: stripExtra(calc.values, extra) };
}

/**
 * কয়েক মাসের শাখা-সংখ্যা (কালানুক্রমে) → ষাণ্মাসিক/বার্ষিক।
 * প্রবাহ-ঘর যোগ, অবস্থা-ঘর শেষ মাসের, "পূর্ব" প্রথম মাসের; সব সূত্র যোগফল থেকে নতুন করে হিসাব।
 * (থানার হাতে-বদল শুধু মাসিক রিপোর্টে প্রযোজ্য; সময়কালীন রিপোর্ট ইনপুট থেকে নতুন করে গণনা হয়।)
 */
export function aggregatePeriod(
  months: { inputs: ReportValues; extra: ReportValues }[],
  numericKeys: Ref[],
  formulas: Formulas,
  modeOf: (ref: Ref) => AggMode,
): AggOutput {
  const inputs: ReportValues = {};
  for (const key of numericKeys) {
    const present = months.map((m) => m.inputs[key]).filter((v): v is string => v !== undefined && v !== "");
    if (!present.length) continue;
    const mode = modeOf(key);
    if (mode === "first") inputs[key] = present[0]!;
    else if (mode === "last") inputs[key] = present[present.length - 1]!;
    else {
      const s = sumOf(present);
      if (s !== undefined) inputs[key] = s;
    }
  }

  const extra: ReportValues = {};
  const extraKeys = new Set(months.flatMap((m) => Object.keys(m.extra)));
  for (const key of extraKeys) {
    const s = sumOf(months.map((m) => m.extra[key]));
    if (s !== undefined) extra[key] = s;
  }

  const calc = calculate({ values: { ...inputs, ...extra }, formulas });
  return { inputs, extra, overrides: {}, values: stripExtra(calc.values, extra) };
}

/** একই নামের ব্যয়ের সারি যোগ করে একত্র (থানা-যোগ করা খাতের জন্য) */
export function mergeExpenseItems(
  lists: { label: string; amount: string }[][],
): { label: string; amount: string }[] {
  const order: string[] = [];
  const buckets = new Map<string, string[]>();
  for (const list of lists) {
    for (const it of list) {
      const label = it.label.trim();
      if (!label) continue;
      if (!buckets.has(label)) {
        buckets.set(label, []);
        order.push(label);
      }
      buckets.get(label)!.push(it.amount);
    }
  }
  return order.map((label) => ({ label, amount: sumOf(buckets.get(label)!) ?? "0" }));
}

// ───────────── সময়কাল ─────────────

export type PeriodKind = "MONTHLY" | "HALF_YEARLY" | "YEARLY";

/** মাসিক: ১–১২ (মাস নম্বর); ষাণ্মাসিক: ১ = জানু–জুন, ২ = জুলাই–ডিসেম্বর; বার্ষিক: ০ */
export function monthsOfPeriod(type: PeriodKind, index: number): number[] | null {
  if (type === "MONTHLY") return Number.isInteger(index) && index >= 1 && index <= 12 ? [index] : null;
  if (type === "HALF_YEARLY") {
    if (index === 1) return [1, 2, 3, 4, 5, 6];
    if (index === 2) return [7, 8, 9, 10, 11, 12];
    return null;
  }
  return index === 0 ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] : null;
}
