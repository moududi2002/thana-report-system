// packages/contracts/src/report-dto.ts
import type { PeriodType, ReportEvent, ReportStatus, TripOptionKind, WorkflowAction } from "./enums";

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

/** শাখার নির্ধারিত সময়সীমা (ISO সময়) */
export interface ReportDeadlineDto {
  year: number;
  month: number;
  submissionDeadline: string;
  correctionDeadline: string | null;
}

/** সর্বশেষ পর্যালোচনা (অনুমোদন/বাতিল/সংশোধনের অনুরোধ ইত্যাদি) ও তার মন্তব্য */
export interface ReportReviewDto {
  event: ReportEvent;
  note: string | null;
  by: string;
  createdAt: string;
}

/** রিপোর্টের ইতিহাসের একটি ধাপ */
export interface ReportHistoryItemDto {
  id: string;
  event: ReportEvent;
  /** কতবার জমা পড়েছে তার ক্রম */
  revision: number;
  note: string | null;
  by: string;
  createdAt: string;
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
  /** সর্বশেষ পর্যালোচনা; থানা সংশোধনের কারণ এখান থেকে দেখে */
  lastReview: ReportReviewDto | null;
  /** এই মাসের জন্য শাখার ঠিক করা সময়সীমা */
  deadline: ReportDeadlineDto | null;
  /** বর্তমান ব্যবহারকারী এখন যেসব কাজ করতে পারে */
  actions: WorkflowAction[];
  editable: boolean;
}

/** অনুমোদনের মুহূর্তের অপরিবর্তনীয় snapshot-এর বিষয়বস্তু (সমষ্টি ও export এখান থেকে পড়ে) */
export interface ReportSnapshotContent {
  schema: number;
  status: string;
  revision: number;
  note: string | null;
  report: {
    thanaId: string;
    thanaCode: number;
    thanaName: string;
    year: number;
    month: number;
    sessionLabel: string;
  };
  inputs: Record<string, string>;
  overrides: Record<string, string>;
  values: Record<string, string>;
  expenseItems: ExpenseItemDto[];
  staffEntries: StaffEntryDto[];
  tripEntries: TripEntryDto[];
}

/** শাখার নিজের লেখা অংশ (পেজ ৮ সফর ও পেজ ৯ মন্তব্য) */
export interface BranchExtrasDto {
  tripEntries: { roleId: string; purposeId: string; days: number; times: number }[];
  /** কী ("9:9" ইত্যাদি) → বহু-লাইন লেখা */
  lists: Record<string, string>;
}

export interface BranchReportSummaryDto {
  id: string;
  periodType: PeriodType;
  year: number;
  /** মাসিক: মাস (১–১২); ষাণ্মাসিক: ১/২; বার্ষিক: ০ */
  periodIndex: number;
  thanasTotal: number;
  thanasIncluded: number;
  generatedAt: string;
}

export interface BranchReportDto extends BranchReportSummaryDto {
  /** যে মাসগুলোর অনুমোদিত তথ্য পাওয়া গেছে */
  months: number[];
  /** এই সময়ে যাদের অনুমোদিত রিপোর্ট নেই */
  missingThanas: { id: string; code: number; name: string }[];
  inputs: Record<string, string>;
  overrides: Record<string, string>;
  values: Record<string, string>;
  expenseItems: ExpenseItemDto[];
  staffEntries: StaffEntryDto[];
  extras: BranchExtrasDto | null;
  generatedBy: string;
}

/** সব থানার জন্য একসাথে রিপোর্ট তৈরির ফল */
export interface CreateReportsResultDto {
  created: ReportSummaryDto[];
  /** যেসব থানার এই মাসের রিপোর্ট আগেই ছিল */
  skipped: { id: string; code: number; name: string }[];
}
