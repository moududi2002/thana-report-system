// packages/contracts/src/report-dto.ts
import type { ReportStatus, TripOptionKind } from "./enums";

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

/** পেজ ৬: থানা-যোগ করা ব্যয়ের একটি সারি */
export interface ExpenseItemDto {
  label: string;
  /** ASCII সংখ্যা-স্ট্রিং */
  amount: string;
}

/** পেজ ৭: কর্মী বৃদ্ধি তালিকার একটি সারি (ক্রম ও থানা কোড সার্ভার বসায়) */
export interface StaffEntryDto {
  name: string;
  thanaCode: number;
  instCategory: string;
  instSubCategory: string;
  classYear: string;
  subject: string;
  responsibility: string;
  workerSince: string;
  sector: string;
  subSector: string;
  bloodGroup: string;
  district: string;
  upazila: string;
}

/** পেজ ৮: সফরের একটি সারি */
export interface TripEntryDto {
  roleId: string;
  purposeId: string;
  role: string;
  purpose: string;
  days: number;
  times: number;
}

/** সফরের শেয়ার্ড ড্রপডাউন অপশন */
export interface TripOptionDto {
  id: string;
  kind: TripOptionKind;
  label: string;
  sortOrder: number;
  isActive: boolean;
}

export interface ReportDto extends ReportSummaryDto {
  /** শুধু হাতে-দেওয়া ইনপুট */
  inputs: Record<string, string>;
  /** ইনপুট + সূত্রে-গণনাকৃত + override মিলিয়ে চূড়ান্ত মান */
  values: Record<string, string>;
  /** সূত্র-ঘরে হাতে বসানো মান */
  overrides: Record<string, string>;
  /** পেজ ৬ */
  expenseItems: ExpenseItemDto[];
  /** পেজ ৭ */
  staffEntries: StaffEntryDto[];
  /** পেজ ৮ */
  tripEntries: TripEntryDto[];
  previousReportId: string | null;
  editable: boolean;
}
