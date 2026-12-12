// apps/web/src/lib/nav.ts
import { Role } from "@repo/contracts";
import type { IconType } from "react-icons";
import {
  LuBuilding2,
  LuCalendarClock,
  LuClipboardCheck,
  LuFileText,
  LuLayers,
  LuLayoutDashboard,
  LuUsers,
} from "react-icons/lu";

export type NavGroup = "main" | "branch" | "admin";

export interface NavItem {
  href: string;
  label: string;
  /** মোবাইলের নিচের বারে ছোট নাম */
  short?: string;
  icon: IconType;
  roles?: Role[];
  group: NavGroup;
  /** মোবাইলের নিচের নেভিগেশন বারে দেখাবে */
  mobile?: boolean;
}

export const NAV_GROUP_LABEL: Record<NavGroup, string> = {
  main: "প্রধান",
  branch: "শাখা",
  admin: "ব্যবস্থাপনা",
};

const ADMINS = [Role.SUPER_ADMIN, Role.BRANCH_ADMIN];

export const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "ড্যাশবোর্ড", short: "হোম", icon: LuLayoutDashboard, group: "main", mobile: true },
  { href: "/reports", label: "মাসিক রিপোর্ট", short: "রিপোর্ট", icon: LuFileText, group: "main", mobile: true },
  { href: "/approvals", label: "অনুমোদন", icon: LuClipboardCheck, roles: ADMINS, group: "branch", mobile: true },
  { href: "/branch-reports", label: "শাখার রিপোর্ট", short: "শাখা", icon: LuLayers, roles: ADMINS, group: "branch", mobile: true },
  { href: "/deadlines", label: "সময়সীমা", icon: LuCalendarClock, roles: ADMINS, group: "branch" },
  { href: "/thanas", label: "থানা সমূহ", icon: LuBuilding2, roles: ADMINS, group: "admin" },
  { href: "/users", label: "ইউজার", icon: LuUsers, roles: ADMINS, group: "admin" },
];

/** ব্যবহারকারীর ভূমিকা অনুযায়ী দেখানো আইটেম */
export function navItemsFor(role: Role): NavItem[] {
  return NAV_ITEMS.filter((i) => !i.roles || i.roles.includes(role));
}

export function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}
