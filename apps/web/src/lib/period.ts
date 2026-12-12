// apps/web/src/lib/period.ts
import { monthNameBn, type PeriodType } from "@repo/contracts";
import { toBn } from "./bn";

/** সময়কালের নাম: "মার্চ ২০২৪", "জানুয়ারি–জুন ২০২৪", "২০২৪ (পুরো বছর)" */
export function periodTitle(type: PeriodType, year: number, index: number): string {
  if (type === "MONTHLY") return `${monthNameBn[index - 1]} ${toBn(year)}`;
  if (type === "HALF_YEARLY") {
    return index === 1 ? `জানুয়ারি–জুন ${toBn(year)}` : `জুলাই–ডিসেম্বর ${toBn(year)}`;
  }
  return `${toBn(year)} (পুরো বছর)`;
}
