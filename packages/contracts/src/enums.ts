// packages/contracts/src/enums.ts
export const Role = {
  SUPER_ADMIN: "SUPER_ADMIN",
  BRANCH_ADMIN: "BRANCH_ADMIN",
  THANA_ADMIN: "THANA_ADMIN",
  VIEWER: "VIEWER",
} as const;
export type Role = (typeof Role)[keyof typeof Role];

export const ReportStatus = {
  DRAFT: "DRAFT",
  SUBMITTED: "SUBMITTED",
  REVISION_REQUESTED: "REVISION_REQUESTED",
  REJECTED: "REJECTED",
  APPROVED: "APPROVED",
} as const;
export type ReportStatus = (typeof ReportStatus)[keyof typeof ReportStatus];

export const PeriodType = {
  MONTHLY: "MONTHLY",
  HALF_YEARLY: "HALF_YEARLY",
  YEARLY: "YEARLY",
} as const;
export type PeriodType = (typeof PeriodType)[keyof typeof PeriodType];

export const TripOptionKind = { ROLE: "ROLE", PURPOSE: "PURPOSE" } as const;
export type TripOptionKind = (typeof TripOptionKind)[keyof typeof TripOptionKind];