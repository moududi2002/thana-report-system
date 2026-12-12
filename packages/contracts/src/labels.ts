// packages/contracts/src/labels.ts
import type { PeriodType, ReportEvent, ReportStatus, Role, WorkflowAction } from "./enums";

export const roleLabelBn: Record<Role, string> = {
  SUPER_ADMIN: "সুপার অ্যাডমিন",
  BRANCH_ADMIN: "শাখা অ্যাডমিন",
  THANA_ADMIN: "থানা অ্যাডমিন",
  VIEWER: "ভিউয়ার",
};

export const reportStatusLabelBn: Record<ReportStatus, string> = {
  DRAFT: "খসড়া",
  SUBMITTED: "জমা হয়েছে",
  REVISION_REQUESTED: "সংশোধন চাওয়া হয়েছে",
  REJECTED: "বাতিল",
  APPROVED: "অনুমোদিত",
};

export const reportEventLabelBn: Record<ReportEvent, string> = {
  SUBMITTED: "জমা দেওয়া হয়েছে",
  APPROVED: "অনুমোদন করা হয়েছে",
  REJECTED: "বাতিল করা হয়েছে",
  REVISION_REQUESTED: "সংশোধনের অনুরোধ করা হয়েছে",
  REOPENED: "আবার খোলা হয়েছে",
};

export const workflowActionLabelBn: Record<WorkflowAction, string> = {
  SUBMIT: "জমা দিন",
  APPROVE: "অনুমোদন করুন",
  REJECT: "বাতিল করুন",
  REQUEST_REVISION: "সংশোধন চান",
  REOPEN: "আবার খুলুন",
};

export const monthNameBn = [
  "জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন",
  "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর",
] as const;

export const periodTypeLabelBn: Record<PeriodType, string> = {
  MONTHLY: "মাসিক",
  HALF_YEARLY: "ষাণ্মাসিক",
  YEARLY: "বার্ষিক",
};
