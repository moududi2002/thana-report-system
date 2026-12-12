// packages/contracts/src/report-dto.ts
import type { ReportStatus } from "./enums";

export interface ReportSummaryDto {
  id: string;
  thanaId: string;
  thana: { id: string; code: number; name: string };
  year: number;
  month: number;
  sessionLabel: string;
  status: ReportStatus;
  revision: number;
  updatedAt: string;
  submittedAt: string | null;
  approvedAt: string | null;
}

/** থানা-যোগ করা ব্যয়ের একটি সারি */
export interface ExpenseItemDto {
  label: string;
  /** ASCII সংখ্যা-স্ট্রিং */
  amount: string;
}

export interface ReportDto extends ReportSummaryDto {
  /** শুধু হাতে-দেওয়া ইনপুট */
  inputs: Record<string, string>;
  /** ইনপুট + সূত্রে-গণনাকৃত + override মিলিয়ে চূড়ান্ত মান */
  values: Record<string, string>;
  /** সূত্র-ঘরে হাতে বসানো মান */
  overrides: Record<string, string>;
  /** পেজ ৬: থানা-যোগ করা ব্যয়ের সারি */
  expenseItems: ExpenseItemDto[];
  previousReportId: string | null;
  editable: boolean;
}