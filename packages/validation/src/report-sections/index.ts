// packages/validation/src/report-sections/index.ts
import type { CarryRule, Formulas, Ref } from "../report-calc";
import { page1 } from "./page1";
import { page2 } from "./page2";
import { page3 } from "./page3";
import { page4 } from "./page4";
import { page5 } from "./page5";
import { page6 } from "./page6";
import { page7 } from "./page7";
import { page8 } from "./page8";
import { page9 } from "./page9";
import type { SectionDef } from "./types";

export * from "./types";
export * from "./expenses";

/** নতুন সেকশন তৈরি হলে এখানে যোগ হবে */
export const SECTIONS: SectionDef[] = [page1, page2, page3, page4, page5, page6, page7, page8, page9];

export const REPORT_FORMULAS: Formulas = Object.assign({}, ...SECTIONS.map((s) => s.formulas));
export const REPORT_CARRY: CarryRule[] = SECTIONS.flatMap((s) => s.carry);
const FIRST = new Set<Ref>(SECTIONS.flatMap((s) => s.first));
const LAST = new Set<Ref>(SECTIONS.flatMap((s) => s.last));

/** ষাণ্মাসিক/বার্ষিকে কোন ঘর কীভাবে জমবে (ডিফল্ট: যোগ) */
export function aggModeOf(ref: Ref): "sum" | "first" | "last" {
  if (FIRST.has(ref)) return "first";
  if (LAST.has(ref)) return "last";
  return "sum";
}

export function sectionByPage(page: number): SectionDef | undefined {
  return SECTIONS.find((s) => s.page === page);
}