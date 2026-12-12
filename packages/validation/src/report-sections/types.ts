// packages/validation/src/report-sections/types.ts
import type { CarryRule, Formulas, Ref } from "../report-calc";

export interface GridColumn {
  id: string;
  label: string;
  /** একাধিক কলাম একই শিরোনামের নিচে থাকলে গ্রুপের নাম */
  group?: string;
  /** ইনপুটের ধরন (ডিফল্ট: সংখ্যা) */
  type?: "number" | "text";
}

export interface GridRow {
  id: string;
  label: string;
  /** সারির নাম থানা নিজে লিখবে (টেমপ্লেটে লেবেল ঘর ফাঁকা) এমন হলে সেই ঘরের কী */
  labelKey?: Ref;
  /** কলাম আইডি → ঘরের কী; কোনো ঘর না থাকলে বাদ */
  cells: Record<string, Ref>;
}

export interface GridBlock {
  id: string;
  title: string;
  note?: string;
  columns: GridColumn[];
  rows: GridRow[];
}

export interface SectionDef {
  id: string;
  page: number;
  title: string;
  blocks: GridBlock[];
  formulas: Formulas;
  /** আগের মাসের চূড়ান্ত মান → এ মাসের ঘর */
  carry: CarryRule[];
  /** ষাণ্মাসিক/বার্ষিকে প্রথম মাসের মান (যেমন "পূর্বের সংখ্যা") */
  first: Ref[];
  /** ষাণ্মাসিক/বার্ষিকে শেষ মাসের মান (যেমন "টার্গেট", চলতি অবস্থা) */
  last: Ref[];
  /**
   * যেসব সূত্র-ঘরের নমুনা মান গাণিতিক হিসাবের সাথে মেলে না (কারণসহ)।
   * টেস্টে নমুনা-মিলানো থেকে বাদ যায়, কিন্তু ইঞ্জিন সঠিক হিসাবই দেয়।
   */
  sampleNotes?: Record<Ref, string>;
  /**
   * সেকশনে গ্রিডের বাইরের বিশেষ অংশ:
   * expenseItems = থানা-যোগ করা ব্যয়, staff = কর্মী তালিকা, trips = সফর, lists = লাইন-তালিকা
   */
  features?: ("expenseItems" | "staff" | "trips" | "lists")[];
  /** "lists" ফিচারের তালিকাগুলো: প্রতিটির মান একটি বহু-লাইন লেখা (প্রতি লাইন = একটি পয়েন্ট) */
  lists?: { key: Ref; label: string; hint?: string }[];
}