// packages/validation/src/branch-aggregate.test.ts
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it } from "node:test";
import { aggregatePeriod, aggregateThanas, mergeExpenseItems, periodMonths, sessionOf, type ThanaAggInput } from "./branch-aggregate";
import { add, calculate, div, sub, type Formulas } from "./report-calc";
import { aggModeOf, REPORT_FORMULAS } from "./report-sections";
import { normalizeDigits, parseNum, type ReportValues } from "./report-values";

const formulas: Formulas = {
  "t:cur": { expr: sub(add("t:prev", "t:inc"), "t:dec") },
  "t:avg": { expr: div("t:total", "t:count"), decimals: 1 },
};
const keys = ["t:prev", "t:inc", "t:dec", "t:total", "t:count"];

function thana(inputs: ReportValues, overrides: ReportValues = {}, extra: ReportValues = {}): ThanaAggInput {
  const values = calculate({ values: { ...inputs, ...extra }, formulas, overrides }).values;
  return { inputs, overrides, values, extra };
}

describe("থানা-যোগ (শাখার মাসিক)", () => {
  it("ইনপুট যোগ; বর্তমান সংখ্যা যোগফল থেকে; গড় নতুন করে", () => {
    const a = thana({ "t:prev": "10", "t:inc": "2", "t:dec": "1", "t:total": "30", "t:count": "3" });
    const b = thana({ "t:prev": "5", "t:inc": "1", "t:total": "20", "t:count": "1" });
    const out = aggregateThanas([a, b], keys, formulas);
    assert.equal(out.inputs["t:prev"], "15");
    assert.equal(out.values["t:cur"], "17"); // ১৫ + ৩ − ১
    assert.equal(out.values["t:avg"], "12.5"); // ৫০ ÷ ৪ (গড়ের গড় নয়)
  });
  it("থানা হাতে বদলালে সব থানার চূড়ান্ত মানের যোগফল ধরা হয়", () => {
    const a = thana({ "t:prev": "10", "t:inc": "1" }, { "t:cur": "20" }); // সূত্র বলত ১১
    const b = thana({ "t:prev": "5", "t:inc": "1" }); // ৬
    const out = aggregateThanas([a, b], keys, formulas);
    assert.equal(out.overrides["t:cur"], "26");
    assert.equal(out.values["t:cur"], "26");
  });
  it("বাড়তি কৃত্রিম কী (যেমন থানা-যোগ ব্যয়) যোগ হয় এবং ফলে পরিষ্কার থাকে", () => {
    const f: Formulas = { "m:exp": { expr: add("m:a", "x:custom"), decimals: "auto" } };
    const calcOf = (a: string, c: string): ThanaAggInput => {
      const extra = { "x:custom": c };
      return { inputs: { "m:a": a }, overrides: {}, extra, values: calculate({ values: { "m:a": a, ...extra }, formulas: f }).values };
    };
    const out = aggregateThanas([calcOf("100", "50.5"), calcOf("200", "10")], ["m:a"], f);
    assert.equal(out.values["m:exp"], "360.5");
    assert.equal("x:custom" in out.values, false);
  });
});

describe("ষাণ্মাসিক/বার্ষিক", () => {
  it("প্রবাহ যোগ, অবস্থা শেষ মাসের, পূর্ব প্রথম মাসের", () => {
    const modeOf = (r: string) => (r === "t:prev" ? "first" : r === "t:total" ? "last" : "sum") as "first" | "last" | "sum";
    const months = [
      { inputs: { "t:prev": "10", "t:inc": "2", "t:total": "30", "t:count": "3" }, extra: {} },
      { inputs: { "t:prev": "12", "t:inc": "3", "t:dec": "1", "t:total": "40", "t:count": "4" }, extra: {} },
    ];
    const out = aggregatePeriod(months, keys, formulas, modeOf);
    assert.equal(out.inputs["t:prev"], "10");
    assert.equal(out.inputs["t:inc"], "5");
    assert.equal(out.inputs["t:total"], "40");
    assert.equal(out.values["t:cur"], "14"); // ১০ + ৫ − ১
    assert.equal(out.values["t:avg"], "5.7"); // ৪০ ÷ ৭
  });
});

describe("ব্যয়ের সারি একত্র ও সময়কাল", () => {
  it("একই নামের খাত যোগ হয়, ক্রম অক্ষুণ্ণ", () => {
    const m = mergeExpenseItems([
      [{ label: "বিদ্যুৎ", amount: "500" }, { label: "ভাড়া", amount: "100.5" }],
      [{ label: " বিদ্যুৎ ", amount: "250" }, { label: "", amount: "9" }],
    ]);
    assert.deepEqual(m, [{ label: "বিদ্যুৎ", amount: "750" }, { label: "ভাড়া", amount: "100.5" }]);
  });
  it("সেশন ডিসেম্বর–নভেম্বর", () => {
    assert.equal(sessionOf(2023, 12), 2024);
    assert.equal(sessionOf(2024, 1), 2024);
    assert.equal(sessionOf(2024, 11), 2024);
    assert.equal(sessionOf(2024, 12), 2025);
  });
  it("সময়কালের মাস (সেশন অনুযায়ী)", () => {
    const fmt = (l: { year: number; month: number }[] | null) => l?.map((x) => `${x.year}-${x.month}`) ?? null;
    assert.deepEqual(fmt(periodMonths("MONTHLY", 2024, 3)), ["2024-3"]);
    assert.deepEqual(fmt(periodMonths("HALF_YEARLY", 2024, 1)), ["2023-12", "2024-1", "2024-2", "2024-3", "2024-4", "2024-5"]);
    assert.deepEqual(fmt(periodMonths("HALF_YEARLY", 2024, 2)), ["2024-6", "2024-7", "2024-8", "2024-9", "2024-10", "2024-11"]);
    const year = fmt(periodMonths("YEARLY", 2024, 0));
    assert.equal(year?.length, 12);
    assert.equal(year?.[0], "2023-12");
    assert.equal(year?.[11], "2024-11");
    assert.equal(periodMonths("MONTHLY", 2024, 13), null);
    assert.equal(periodMonths("HALF_YEARLY", 2024, 3), null);
    assert.equal(periodMonths("YEARLY", 2024, 1), null);
  });
});

// ───────────── আসল সূত্রে সমন্বয়-পরীক্ষা ─────────────
interface RegCell { key: string; kind: string; sample: string; valueType?: string }
const registry = JSON.parse(
  readFileSync(resolve(__dirname, "../../report-template/registry.json"), "utf8"),
) as { pages: Record<string, RegCell[]> };
const allInputs = Object.values(registry.pages).flat().filter((c) => c.kind === "input");
const numericKeys = allInputs
  .filter((c) => ["int", "decimal", "percent"].includes(c.valueType ?? "int") && !(c.key in REPORT_FORMULAS))
  .map((c) => c.key);

function realThana(scale: number): ThanaAggInput {
  const inputs: ReportValues = {};
  for (const k of numericKeys) {
    const c = allInputs.find((x) => x.key === k)!;
    const n = parseNum(normalizeDigits(c.sample));
    if (n !== null) inputs[k] = String(n * scale);
  }
  const values = calculate({ values: inputs, formulas: REPORT_FORMULAS }).values;
  return { inputs, overrides: {}, values, extra: {} };
}

describe("আসল সূত্র: শাখার যোগফল = থানাগুলোর যোগফল", () => {
  const A = realThana(1);
  const B = realThana(2);
  const out = aggregateThanas([A, B], numericKeys, REPORT_FORMULAS);

  it("যোগ-জাতীয় প্রতিটি সূত্র-ঘরে শাখার মান = দুই থানার মানের যোগফল", () => {
    const bad: string[] = [];
    let checked = 0;
    for (const [ref, def] of Object.entries(REPORT_FORMULAS)) {
      const top = typeof def.expr === "object" ? def.expr.op : "ref";
      if (!["add", "sub", "ref"].includes(top)) continue;
      const a = parseNum(A.values[ref]) ?? 0;
      const b = parseNum(B.values[ref]) ?? 0;
      const got = parseNum(out.values[ref]) ?? 0;
      checked++;
      if (Math.abs(got - (a + b)) > 1e-6) bad.push(`${ref}: ${got} ≠ ${a} + ${b}`);
    }
    assert.ok(checked > 400, `যাচাই হয়েছে ${checked}`);
    assert.deepEqual(bad, []);
  });

  it("ষাণ্মাসিক একটি মাসে = সেই মাসের মান", () => {
    const one = aggregatePeriod([{ inputs: A.inputs, extra: {} }], numericKeys, REPORT_FORMULAS, aggModeOf);
    for (const ref of ["1:114", "1:115", "6:124", "6:144"]) {
      assert.equal(one.values[ref], A.values[ref], ref);
    }
  });
});
