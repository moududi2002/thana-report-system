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

export const ReportEvent = {
  SUBMITTED: "SUBMITTED",
  APPROVED: "APPROVED",
  REJECTED: "REJECTED",
  REVISION_REQUESTED: "REVISION_REQUESTED",
  REOPENED: "REOPENED",
} as const;
export type ReportEvent = (typeof ReportEvent)[keyof typeof ReportEvent];

/** থানা/শাখা যেসব কাজ রিপোর্টের উপর করতে পারে */
export const WorkflowAction = {
  SUBMIT: "SUBMIT",
  APPROVE: "APPROVE",
  REJECT: "REJECT",
  REQUEST_REVISION: "REQUEST_REVISION",
  REOPEN: "REOPEN",
} as const;
export type WorkflowAction = (typeof WorkflowAction)[keyof typeof WorkflowAction];
