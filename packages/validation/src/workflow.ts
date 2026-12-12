// packages/validation/src/workflow.ts
import { ReportEvent, ReportStatus, Role, WorkflowAction } from "@repo/contracts";

/** যেসব অবস্থায় থানা রিপোর্ট সম্পাদনা করতে পারে */
export const EDITABLE_STATUSES: ReportStatus[] = [
  ReportStatus.DRAFT,
  ReportStatus.REVISION_REQUESTED,
  ReportStatus.REJECTED,
];

/** অবস্থা-যন্ত্র: কোন অবস্থায় কোন কাজ করলে কোন অবস্থায় যায়; অনুমোদিত নয় হলে null */
export function nextStatus(from: ReportStatus, action: WorkflowAction): ReportStatus | null {
  switch (action) {
    case WorkflowAction.SUBMIT:
      return EDITABLE_STATUSES.includes(from) ? ReportStatus.SUBMITTED : null;
    case WorkflowAction.APPROVE:
      return from === ReportStatus.SUBMITTED ? ReportStatus.APPROVED : null;
    case WorkflowAction.REJECT:
      return from === ReportStatus.SUBMITTED ? ReportStatus.REJECTED : null;
    case WorkflowAction.REQUEST_REVISION:
      return from === ReportStatus.SUBMITTED ? ReportStatus.REVISION_REQUESTED : null;
    case WorkflowAction.REOPEN:
      return from === ReportStatus.APPROVED || from === ReportStatus.REJECTED
        ? ReportStatus.REVISION_REQUESTED
        : null;
  }
}

/** কাজ → ইতিহাসে রেকর্ড হওয়া ঘটনা */
export function eventOf(action: WorkflowAction): ReportEvent {
  switch (action) {
    case WorkflowAction.SUBMIT:
      return ReportEvent.SUBMITTED;
    case WorkflowAction.APPROVE:
      return ReportEvent.APPROVED;
    case WorkflowAction.REJECT:
      return ReportEvent.REJECTED;
    case WorkflowAction.REQUEST_REVISION:
      return ReportEvent.REVISION_REQUESTED;
    case WorkflowAction.REOPEN:
      return ReportEvent.REOPENED;
  }
}

/** বাতিল, সংশোধনের অনুরোধ ও পুনরায় খোলায় কারণ/মন্তব্য বাধ্যতামূলক */
export function noteRequired(action: WorkflowAction): boolean {
  return (
    action === WorkflowAction.REJECT ||
    action === WorkflowAction.REQUEST_REVISION ||
    action === WorkflowAction.REOPEN
  );
}

/** কোন ভূমিকা এই অবস্থায় এই কাজ করতে পারে */
export function canDo(role: Role, action: WorkflowAction, from: ReportStatus): boolean {
  if (nextStatus(from, action) === null) return false;
  const isBranchLevel = role === Role.SUPER_ADMIN || role === Role.BRANCH_ADMIN;
  switch (action) {
    case WorkflowAction.SUBMIT:
      return role !== Role.VIEWER;
    case WorkflowAction.APPROVE:
    case WorkflowAction.REJECT:
    case WorkflowAction.REQUEST_REVISION:
      return isBranchLevel;
    case WorkflowAction.REOPEN:
      // অনুমোদিত রিপোর্ট শুধু সুপার অ্যাডমিন আবার খুলতে পারে
      return from === ReportStatus.APPROVED ? role === Role.SUPER_ADMIN : isBranchLevel;
  }
}

export function availableActions(role: Role, status: ReportStatus): WorkflowAction[] {
  return Object.values(WorkflowAction).filter((a) => canDo(role, a, status));
}
