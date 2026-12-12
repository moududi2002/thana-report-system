// packages/validation/src/report-calc.test.ts
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  add, aggregateMonths, applyCarry, calculate, div, max0, pct, sub, sumValues, type Formulas,
} from "./report-calc";
import { normalizeInput, parseNum } from "./report-values";

// নমুনা সূত্র: বর্তমান = পূর্বের + বৃদ্ধি − হ্রাস; হার = বর্তমান ÷ টার্গেট × ১০০
const formulas: Formulas = {
  "t:cur": { expr: sub(add("t:prev", "t:inc"), "t:dec") },
  "t:rate": { expr: pct("t:cur", "t:target"), decimals: 0 },
  "t:short": { expr: max0(sub("t:target", "t:cur")) },
  "t:avg": { expr: div("t:total", "t:count"), decimals: 1 },
};

describe("parse / normalize", () => {
  it("বাংলা অঙ্ক পার্স", () => {
    assert.equal(parseNum("১২৩"), 123);
    assert.equal(parseNum("১,২৩৪.৫"), 1234.5);
    assert.equal(parseNum(""), null);
    assert.equal(parseNum("abc"), null);
  });
  it("ইনপুট যাচাই", () => {
    assert.deepEqual(normalizeInput("int", "৪২"), { ok: true, value: "42" });
    assert.equal(normalizeInput("int", "৪.৫").ok, false);
    assert.equal(normalizeInput("decimal", "৫", 1).value, "5.0");
    assert.equal(normalizeInput("date", "১২/০৩/২০২৪").value, "12-03-2024");
    assert.equal(normalizeInput("int", "").value, "");
  });
  it("লেখা ও বহু-লাইনের লেখা", () => {
    assert.equal(normalizeInput("text", "  কুমিল্লা ").value, "কুমিল্লা");
    assert.equal(normalizeInput("text", "ক".repeat(201)).ok, false);
    assert.equal(normalizeInput("longtext", "১। প্রথম\r\n২। দ্বিতীয়\n").value, "১। প্রথম\n২। দ্বিতীয়");
    assert.equal(normalizeInput("longtext", "ক".repeat(4001)).ok, false);
  });
});

describe("calculate", () => {
  it("যোগ-বিয়োগ, হার ও ঘাটতি", () => {
    const r = calculate({
      formulas,
      values: { "t:prev": "65", "t:inc": "2", "t:dec": "0", "t:target": "100" },
    });
    assert.equal(r.values["t:cur"], "67");
    assert.equal(r.values["t:rate"], "67");
    assert.equal(r.values["t:short"], "33");
  });
  it("ফাঁকা ইনপুটে ফাঁকা ফল; ০ ফল ফাঁকা দেখায়", () => {
    const r = calculate({ formulas, values: {} });
    assert.equal(r.values["t:cur"], "");
    assert.equal(r.values["t:rate"], "");
    const z = calculate({ formulas, values: { "t:prev": "3", "t:inc": "0", "t:dec": "3" } });
    assert.equal(z.values["t:cur"], "");
  });
  it("গড়: এক দশমিক, হর ০ হলে ফাঁকা", () => {
    assert.equal(calculate({ formulas, values: { "t:total": "15", "t:count": "3" } }).values["t:avg"], "5.0");
    assert.equal(calculate({ formulas, values: { "t:total": "15", "t:count": "0" } }).values["t:avg"], "");
  });
  it("override সূত্রকে ছাপিয়ে যায় এবং নির্ভর ঘরে প্রভাব ফেলে", () => {
    const r = calculate({
      formulas,
      values: { "t:prev": "10", "t:inc": "1", "t:dec": "0", "t:target": "20" },
      overrides: { "t:cur": "15" },
    });
    assert.equal(r.values["t:cur"], "15");
    assert.equal(r.values["t:rate"], "75");
    assert.deepEqual(r.overridden, ["t:cur"]);
  });
    it("decimals: auto — পূর্ণসংখ্যায় দশমিক নেই, নইলে সর্বোচ্চ দুই অঙ্ক", () => {
    const f: Formulas = { "m:sum": { expr: add("m:a", "m:b"), decimals: "auto" } };
    assert.equal(calculate({ formulas: f, values: { "m:a": "100", "m:b": "50" } }).values["m:sum"], "150");
    assert.equal(calculate({ formulas: f, values: { "m:a": "100", "m:b": "0.5" } }).values["m:sum"], "100.5");
    assert.equal(calculate({ formulas: f, values: { "m:a": "100.25", "m:b": "0.5" } }).values["m:sum"], "100.75");
    assert.equal(calculate({ formulas: f, values: { "m:a": "1", "m:b": "0.004" } }).values["m:sum"], "1");
  });
  it("চক্র ধরা পড়ে", () => {
    assert.throws(
      () => calculate({ formulas: { a: { expr: "b" }, b: { expr: "a" } }, values: {} }),
      /চক্র/,
    );
  });
});

describe("carry ও aggregate", () => {
  it("আগের মাসের বর্তমান → এ মাসের পূর্বের", () => {
    const next = applyCarry({ "t:cur": "67", "t:x": "" }, [
      { from: "t:cur", to: "t:prev" },
      { from: "t:x", to: "t:y" },
    ]);
    assert.deepEqual(next, { "t:prev": "67" });
  });
  it("carry transform: উদ্বৃত্ত ধনাত্মক হলে উদ্বৃত্তে, ঋণাত্মক হলে ঘাটতিতে", () => {
    const rules = [
      { from: "f:net", to: "f:surplus", transform: "positive" as const },
      { from: "f:net", to: "f:deficit", transform: "deficit" as const },
    ];
    assert.deepEqual(applyCarry({ "f:net": "2823" }, rules), { "f:surplus": "2823" });
    assert.deepEqual(applyCarry({ "f:net": "-150" }, rules), { "f:deficit": "150" });
    assert.deepEqual(applyCarry({ "f:net": "0" }, rules), {});
    assert.deepEqual(applyCarry({ "f:net": "12.50" }, rules), { "f:surplus": "12.50" });
  });
  it("থানা-যোগ", () => {
    const s = sumValues([{ "t:inc": "2" }, { "t:inc": "3" }, {}], ["t:inc", "t:dec"]);
    assert.deepEqual(s, { "t:inc": "5" });
  });
  it("ষাণ্মাসিক: প্রবাহ যোগ, অবস্থা শেষ মাস, পূর্ব প্রথম মাস; তারপর সূত্র পুনরায়", () => {
    const months = [
      { "t:prev": "65", "t:inc": "2", "t:dec": "0", "t:target": "100" },
      { "t:prev": "67", "t:inc": "3", "t:dec": "1", "t:target": "100" },
    ];
    const agg = aggregateMonths(months, {
      "t:prev": { mode: "first" },
      "t:inc": { mode: "sum" },
      "t:dec": { mode: "sum" },
      "t:target": { mode: "last" },
    });
    assert.deepEqual(agg, { "t:prev": "65", "t:inc": "5", "t:dec": "1", "t:target": "100" });
    const final = calculate({ formulas, values: agg });
    assert.equal(final.values["t:cur"], "69"); // ৬৫ + ৫ − ১ = ৬৯
  });
});