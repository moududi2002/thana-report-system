// packages/validation/src/report-calc.ts
import { formatNum, parseNum, normalizeDigits, type ReportValues } from "./report-values";

/** ঘরের কী: "পেজ:k" (যেমন "1:31") */
export type Ref = string;

export type Expr =
  | number
  | Ref
  | { op: "add" | "sub" | "mul" | "div" | "pct" | "max0"; args: Expr[] };

export interface FormulaDef {
  expr: Expr;
  /**
   * দশমিকের পর কয়টি অঙ্ক (ডিফল্ট ০)।
   * "auto": পূর্ণসংখ্যা হলে দশমিক ছাড়া, নইলে সর্বোচ্চ ২ অঙ্ক (টাকার হিসাবের জন্য)
   */
  decimals?: number | "auto";
  /** ফলাফল ০ হলে "blank" (ডিফল্ট) নাকি "show" */
  zero?: "blank" | "show";
}

export type Formulas = Record<Ref, FormulaDef>;

// ---- সূত্র লেখার সংক্ষিপ্ত রূপ ----
export const add = (...args: Expr[]): Expr => ({ op: "add", args });
export const sub = (a: Expr, b: Expr): Expr => ({ op: "sub", args: [a, b] });
export const mul = (a: Expr, b: Expr): Expr => ({ op: "mul", args: [a, b] });
/** ভাগফল (গড় ইত্যাদি); হর ০ বা ফাঁকা হলে ফাঁকা */
export const div = (a: Expr, b: Expr): Expr => ({ op: "div", args: [a, b] });
/** শতকরা হার = a ÷ b × ১০০ */
export const pct = (a: Expr, b: Expr): Expr => ({ op: "pct", args: [a, b] });
/** ঋণাত্মক হলে ০ (ঘাটতি) */
export const max0 = (a: Expr): Expr => ({ op: "max0", args: [a] });

export interface CalcResult {
  /** ইনপুট + গণনাকৃত + override মিলিয়ে চূড়ান্ত মান */
  values: ReportValues;
  /** শুধু সূত্রে-গণনাকৃত ঘর (override সহ) */
  computed: ReportValues;
  /** যেসব সূত্র-ঘর হাতে বদলানো হয়েছে */
  overridden: Ref[];
}

const roundDecimals = (d: number | "auto" | undefined) => (d === "auto" ? 2 : (d ?? 0));

/** ফল সাজানো: "auto" হলে ডানের অপ্রয়োজনীয় শূন্য বাদ */
function showNum(n: number, d: number | "auto" | undefined): string {
  if (d !== "auto") return formatNum(n, d ?? 0);
  return Number.isInteger(n) ? String(n) : formatNum(n, 2).replace(/0+$/, "").replace(/\.$/, "");
}

export function calculate(params: {
  values: ReportValues;
  formulas: Formulas;
  overrides?: ReportValues;
}): CalcResult {
  const { values, formulas, overrides = {} } = params;
  const memo = new Map<Ref, number | null>();
  const stack = new Set<Ref>();
  const overridden: Ref[] = [];

  const evalRef = (ref: Ref): number | null => {
    const def = formulas[ref];
    if (!def) return parseNum(values[ref]);
    if (memo.has(ref)) return memo.get(ref) ?? null;

    const ov = overrides[ref];
    if (ov !== undefined && normalizeDigits(ov) !== "") {
      const n = parseNum(ov);
      memo.set(ref, n);
      overridden.push(ref);
      return n;
    }

    if (stack.has(ref)) throw new Error(`সূত্রে চক্র পাওয়া গেছে: ${[...stack, ref].join(" → ")}`);
    stack.add(ref);
    const result = evalExpr(def.expr);
    stack.delete(ref);

    const rounded = result === null ? null : Number(formatNum(result, roundDecimals(def.decimals)));
    memo.set(ref, rounded);
    return rounded;
  };

  const evalExpr = (e: Expr): number | null => {
    if (typeof e === "number") return e;
    if (typeof e === "string") return evalRef(e);

    const a = e.args.map(evalExpr);
    // noUncheckedIndexedAccess: অনুপস্থিত আর্গুমেন্ট খালি (null) ধরা হয়
    const x = a[0] ?? null;
    const y = a[1] ?? null;
    switch (e.op) {
      case "add": {
        const present = a.filter((x): x is number => x !== null);
        return present.length ? present.reduce((s, x) => s + x, 0) : null;
      }
      case "sub":
        return x === null && y === null ? null : (x ?? 0) - (y ?? 0);
      case "mul":
        return x === null || y === null ? null : x * y;
      case "div":
        return x === null || !y ? null : x / y;
      case "pct":
        return x === null || !y ? null : (x / y) * 100;
      case "max0":
        return x === null ? null : Math.max(x, 0);
    }
  };

  const computed: ReportValues = {};
  for (const [ref, def] of Object.entries(formulas)) {
    const n = evalRef(ref);
    const ov = overrides[ref];
    if (ov !== undefined && normalizeDigits(ov) !== "") {
      computed[ref] = normalizeDigits(ov);
    } else if (n === null || (n === 0 && (def.zero ?? "blank") === "blank")) {
      computed[ref] = "";
    } else {
      computed[ref] = showNum(n, def.decimals);
    }
  }

  return { values: { ...values, ...computed }, computed, overridden };
}

// ---- পূর্ববর্তী অনুমোদিত রিপোর্ট থেকে স্বয়ংক্রিয় লোড ----

export interface CarryRule {
  /** আগের মাসের এই ঘর (যেমন "বর্তমান সংখ্যা") ... */
  from: Ref;
  /** ... এ মাসের এই ঘরে (যেমন "পূর্বের সংখ্যা") যাবে */
  to: Ref;
  /**
   * মান বদলে নেওয়ার নিয়ম (ডিফল্ট: হুবহু কপি):
   * - "positive": শুধু ধনাত্মক হলে (যেমন উদ্বৃত্ত → গত মাসের উদ্বৃত্ত)
   * - "deficit": ঋণাত্মক হলে তার পরম মান (যেমন উদ্বৃত্ত −৫০ → গত মাসের ঘাটতি ৫০)
   */
  transform?: "positive" | "deficit";
}

export function applyCarry(prevFinal: ReportValues, rules: CarryRule[]): ReportValues {
  const out: ReportValues = {};
  for (const r of rules) {
    const v = prevFinal[r.from];
    if (v === undefined || v === "") continue;
    if (!r.transform) {
      out[r.to] = v;
      continue;
    }
    const n = parseNum(v);
    if (n === null) continue;
    if (r.transform === "positive" && n > 0) out[r.to] = formatNum(n, decimalsInText(v));
    if (r.transform === "deficit" && n < 0) out[r.to] = formatNum(-n, decimalsInText(v));
  }
  return out;
}

/** লেখা মানে দশমিকের পর কয়টি অঙ্ক আছে */
function decimalsInText(v: string): number {
  const m = normalizeDigits(v).match(/\.(\d+)$/);
  return m ? m[1]!.length : 0;
}

// ---- সমষ্টি (থানা-যোগ, ষাণ্মাসিক, বার্ষিক) ----

/** sum: প্রবাহ-ঘর যোগ হবে; first: প্রথম মাসের মান; last: শেষ মাসের মান */
export type AggMode = "sum" | "first" | "last";

export interface FieldAgg {
  mode: AggMode;
  decimals?: number;
}

/** একই মাসের একাধিক থানার রিপোর্ট যোগ (শাখার মাসিক রিপোর্ট)। সব ইনপুট ঘর যোগ হয়। */
export function sumValues(
  list: ReportValues[],
  inputRefs: Ref[],
  decimalsOf: (ref: Ref) => number = () => 0,
): ReportValues {
  const out: ReportValues = {};
  for (const ref of inputRefs) {
    const nums = list.map((v) => parseNum(v[ref])).filter((x): x is number => x !== null);
    if (nums.length) out[ref] = formatNum(nums.reduce((s, x) => s + x, 0), decimalsOf(ref));
  }
  return out;
}

/** একাধিক মাস (কালানুক্রমে) থেকে ষাণ্মাসিক/বার্ষিক মান। সূত্র-ঘর পরে calculate() দিয়ে আবার হিসাব হবে। */
export function aggregateMonths(
  months: ReportValues[],
  fields: Record<Ref, FieldAgg>,
): ReportValues {
  const out: ReportValues = {};
  for (const [ref, agg] of Object.entries(fields)) {
    const present = months.map((m) => m[ref]).filter((v): v is string => v !== undefined && v !== "");
    if (!present.length) continue;
    if (agg.mode === "first") out[ref] = present[0]!;
    else if (agg.mode === "last") out[ref] = present[present.length - 1]!;
    else {
      const nums = present.map((v) => parseNum(v)).filter((x): x is number => x !== null);
      if (nums.length) out[ref] = formatNum(nums.reduce((s, x) => s + x, 0), agg.decimals ?? 0);
    }
  }
  return out;
}