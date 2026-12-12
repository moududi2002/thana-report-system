// packages/contracts/src/labels.ts
import type { ReportStatus, Role } from "./enums";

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

export const monthNameBn = [
  "জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন",
  "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর",
] as const;