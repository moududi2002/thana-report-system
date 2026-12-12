// apps/web/src/lib/period.ts
import { monthNameBn, type PeriodType } from "@repo/contracts";
import { toBn } from "./bn";

/** ষাণ্মাসিকের দুই ভাগের নাম (সেশন ডিসেম্বর–নভেম্বর) */
export const HALF_LABELS: Record<1 | 2, string> = {
  1: "ডিসেম্বর–মে",
  2: "জুন–নভেম্বর",
};

/**
 * সময়কালের নাম:
 * মাসিক "মার্চ ২০২৪"; ষাণ্মাসিক "ডিসেম্বর–মে, সেশন ২০২৪";
 * বার্ষিক "সেশন ২০২৪ (ডিসেম্বর ২০২৩–নভেম্বর ২০২৪)"
 */
export function periodTitle(type: PeriodType, year: number, index: number): string {
  if (type === "MONTHLY") return `${monthNameBn[index - 1]} ${toBn(year)}`;
  if (type === "HALF_YEARLY") return `${HALF_LABELS[index === 2 ? 2 : 1]}, সেশন ${toBn(year)}`;
  return `সেশন ${toBn(year)} (ডিসেম্বর ${toBn(year - 1)}–নভেম্বর ${toBn(year)})`;
}

/** কোনো মাস কোন সেশনের (ডিসেম্বর পরের বছরের সেশনে) */
export function sessionOfDate(d: Date): number {
  return d.getMonth() === 11 ? d.getFullYear() + 1 : d.getFullYear();
}
