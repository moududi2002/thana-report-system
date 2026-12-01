// packages/contracts/src/labels.ts
import type { Role } from "./enums";

export const roleLabelBn: Record<Role, string> = {
  SUPER_ADMIN: "সুপার অ্যাডমিন",
  BRANCH_ADMIN: "শাখা অ্যাডমিন",
  THANA_ADMIN: "থানা অ্যাডমিন",
  VIEWER: "ভিউয়ার",
};