// packages/report-export/src/types.ts
import type { StaffEntryDto } from "@repo/contracts";

export type ExportPeriod = "MONTHLY" | "HALF_YEARLY" | "YEARLY";

/** একটি রিপোর্ট ছাপার জন্য যা লাগে (থানার মাসিক বা শাখার মাসিক/ষাণ্মাসিক/বার্ষিক) */
export interface ExportData {
  /** থানার রিপোর্টে থানার নাম, শাখার রিপোর্টে শাখার নাম */
  unitName: string;
  /** শাখার সমষ্টিগত রিপোর্ট কি না */
  isBranch: boolean;
  periodType: ExportPeriod;
  /** মাসিক: সাল; ষাণ্মাসিক ও বার্ষিক: সেশন */
  year: number;
  /** মাসিক: মাস (১–১২); ষাণ্মাসিক: ১ (ডিসেম্বর–মে) বা ২ (জুন–নভেম্বর); বার্ষিক: ০ */
  periodIndex: number;
  /** সেশন, যেমন "2024" */
  sessionLabel: string;
  /** registry কী ("1:29") → চূড়ান্ত মান (ASCII অঙ্ক বা লেখা) */
  values: Record<string, string>;
  /** পেজ ৬: থানা-যোগ করা অতিরিক্ত ব্যয় */
  expenseItems: { label: string; amount: string }[];
  /** পেজ ৭: কর্মী তালিকা */
  staffEntries: StaffEntryDto[];
  /** পেজ ৮: সফর */
  tripEntries: { role: string; purpose: string; days: number; times: number }[];
  /** শাখার রিপোর্টে: মোট থানা ও কতটির রিপোর্ট যোগ হয়েছে */
  thanaCount?: { total: number; included: number };
}
