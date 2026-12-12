// packages/report-export/src/texts.ts
import { monthNameBn, type RegistryCell } from "@repo/contracts";
import type { ExportData } from "./types";

const BN_DIGITS = "০১২৩৪৫৬৭৮৯";

/** ইংরেজি অঙ্ক বাংলায় */
export function toBn(v: string | number): string {
  return String(v).replace(/[0-9]/g, (d) => BN_DIGITS[Number(d)]!);
}

export function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** বহু-লাইনের লেখা থেকে খালি নয় এমন লাইন */
export function linesOf(text: string | undefined): string[] {
  return (text ?? "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
}

const HALF: Record<number, string> = { 1: "ডিসেম্বর–মে", 2: "জুন–নভেম্বর" };

/** রিপোর্টের ধরন: "মাসিক" / "ষাণ্মাসিক" / "বার্ষিক" */
export function typeWord(d: ExportData): string {
  return d.periodType === "MONTHLY" ? "মাসিক" : d.periodType === "HALF_YEARLY" ? "ষাণ্মাসিক" : "বার্ষিক";
}

/** "মাস" ঘরে যা বসে: "মার্চ", "ডিসেম্বর–মে", "ডিসেম্বর–নভেম্বর" */
export function monthLabel(d: ExportData): string {
  if (d.periodType === "MONTHLY") return monthNameBn[d.periodIndex - 1] ?? "";
  if (d.periodType === "HALF_YEARLY") return HALF[d.periodIndex] ?? "";
  return "ডিসেম্বর–নভেম্বর";
}

/** প্রচ্ছদের "সালঃ" অংশ (সেশন ডিসেম্বর থেকে শুরু, তাই দুই বছর ছুঁতে পারে) */
export function calendarYearLabel(d: ExportData): string {
  if (d.periodType === "MONTHLY") return toBn(d.year);
  if (d.periodType === "HALF_YEARLY" && d.periodIndex === 2) return toBn(d.year);
  return `${toBn(d.year - 1)}–${toBn(d.year)}`;
}

/** পেজ ৯-এর "বিদায় নিল … মাসটি" অংশের মাস: মাসিকে আগের মাস, অন্যথায় সময়কাল */
export function farewellLabel(d: ExportData): { name: string; multi: boolean } {
  if (d.periodType === "MONTHLY") {
    const prev = d.periodIndex === 1 ? 12 : d.periodIndex - 1;
    return { name: monthNameBn[prev - 1] ?? "", multi: false };
  }
  return { name: monthLabel(d), multi: true };
}

/** "X শাখা" (নামের শেষে আগে থেকেই "শাখা" থাকলে আবার যোগ হয় না) */
export function unitWithShakha(name: string): string {
  const n = name.trim();
  return /শাখা$/.test(n) ? n : `${n} শাখা`;
}

/** meta ঘরের মান (prefix ছাড়া) */
export function metaValue(cell: RegistryCell, d: ExportData): string {
  switch (cell.bind) {
    case "thanaName":
      return d.unitName;
    case "sessionLabel":
      return toBn(d.sessionLabel);
    case "monthName":
      return monthLabel(d);
    default:
      return "";
  }
}

/** input ঘরে ছাপার লেখা (অঙ্ক বাংলায়) */
export function inputText(cell: RegistryCell, d: ExportData): string {
  const v = d.values[cell.key] ?? "";
  if (cell.valueType === "text" || cell.valueType === "longtext") return v;
  return toBn(v);
}
