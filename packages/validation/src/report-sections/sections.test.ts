// packages/validation/src/report-sections/sections.test.ts
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it } from "node:test";
import { calculate } from "../report-calc";
import { normalizeDigits } from "../report-values";
import { REPORT_FORMULAS, SECTIONS } from "./index";

interface RegCell { key: string; kind: string; sample: string; valueType?: string }
const registry = JSON.parse(
  readFileSync(resolve(__dirname, "../../../report-template/registry.json"), "utf8"),
) as { pages: Record<string, RegCell[]> };

/**
 * নমুনা ফাইলে থাকা জানা অসঙ্গতি: গাণিতিক হিসাব ও নমুনা মেলে না।
 * এখানে সঠিক হিসাবই রাখা হয়েছে; নমুনার মানটি এখানে লেখা আছে।
 * (সেকশন-নির্দিষ্ট অসঙ্গতি সেকশনের sampleNotes-এ থাকে।)
 */
const KNOWN_SAMPLE_DISCREPANCIES: Record<string, { sample: string; expected: string }> = {
  // কর্মী ওয়ার্কশপ: ১৫ ÷ ৪ = ৩.৭৫, নমুনায় ৪.০০
  "3:207": { sample: "4.00", expected: "3.75" },
};

for (const section of SECTIONS) {
  const inputs = (registry.pages[String(section.page)] ?? []).filter((c) => c.kind === "input");
  const notes = section.sampleNotes ?? {};
  const layoutKeys = [
    ...section.blocks.flatMap((b) =>
      b.rows.flatMap((r) => [...Object.values(r.cells), ...(r.labelKey ? [r.labelKey] : [])]),
    ),
    ...(section.lists ?? []).map((l) => l.key),
  ];

  describe(`পেজ ${section.page}: কাঠামো`, () => {
    it("template-এর প্রতিটি ইনপুট ঘর ঠিক একবার ফর্মে আছে (কিছু বাদ/দ্বিগুণ নয়)", () => {
      const want = inputs.map((c) => c.key).sort();
      const have = [...layoutKeys].sort();
      const dup = have.filter((k, i) => have.indexOf(k) !== i);
      assert.deepEqual([...new Set(dup)], [], "দ্বিগুণ কী");
      assert.deepEqual(have.filter((k) => !want.includes(k)), [], "template-এ নেই এমন কী");
      assert.deepEqual(want.filter((k) => !have.includes(k)), [], "ফর্ম থেকে বাদ পড়া কী");
    });
    it("সূত্র-ঘর সবই ফর্মের ঘর", () => {
      const stray = Object.keys(section.formulas).filter((k) => !layoutKeys.includes(k));
      assert.deepEqual(stray, []);
    });
    it("carry-র উভয় প্রান্ত বৈধ ঘর", () => {
      for (const r of section.carry) {
        assert.ok(layoutKeys.includes(r.from), `from ${r.from}`);
        assert.ok(layoutKeys.includes(r.to), `to ${r.to}`);
        assert.ok(!(r.to in section.formulas), `to ${r.to} সূত্র-ঘর হতে পারে না`);
      }
    });
  });

  describe(`পেজ ${section.page}: নমুনা সংখ্যার সাথে সূত্র মেলানো`, () => {
    // সূত্র-ছাড়া ঘরের নমুনা মানকে ইনপুট ধরে সূত্র চালাই; তারপর সূত্র-ঘরের নমুনার সাথে তুলনা
    const values: Record<string, string> = {};
    for (const c of inputs) {
      if (!(c.key in REPORT_FORMULAS) && c.sample) values[c.key] = normalizeDigits(c.sample);
    }
    const { values: out } = calculate({ values, formulas: REPORT_FORMULAS });

    it("নমুনায় যেসব সূত্র-ঘরে মান আছে সবগুলো মিলে যায় (জানা অসঙ্গতি বাদে)", () => {
      const mismatches: string[] = [];
      for (const c of inputs) {
        if (!(c.key in section.formulas) || !c.sample) continue;
        if (c.key in KNOWN_SAMPLE_DISCREPANCIES || c.key in notes) continue;
        const want = normalizeDigits(c.sample);
        if (out[c.key] !== want) mismatches.push(`${c.key}: নমুনা ${want}, হিসাব ${out[c.key]}`);
      }
      assert.deepEqual(mismatches, []);
    });

    it("যে সূত্র-ঘরে নমুনা ফাঁকা সেখানে হিসাবও ফাঁকা", () => {
      const wrong = inputs
        .filter(
          (c) =>
            c.key in section.formulas && !c.sample && out[c.key] !== "" &&
            !(c.key in notes) && !(c.key in KNOWN_SAMPLE_DISCREPANCIES),
        )
        .map((c) => `${c.key}=${out[c.key]}`);
      assert.deepEqual(wrong, []);
    });

    it("sampleNotes-এর প্রতিটি কী একটি সূত্র-ঘর", () => {
      const bad = Object.keys(notes).filter((k) => !(k in section.formulas));
      assert.deepEqual(bad, []);
    });

    it("জানা অসঙ্গতিগুলোতে ইঞ্জিন গাণিতিকভাবে সঠিক মান দেয়", () => {
      for (const [k, v] of Object.entries(KNOWN_SAMPLE_DISCREPANCIES)) {
        if (!(k in section.formulas)) continue;
        assert.equal(out[k], v.expected, k);
      }
    });
  });
}