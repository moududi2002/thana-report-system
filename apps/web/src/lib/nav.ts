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

export interface NavItem {
  href: string;
  label: string;
  icon: IconType;
  roles?: Role[];
}

const ADMINS = [Role.SUPER_ADMIN, Role.BRANCH_ADMIN];

/** পরের ধাপগুলোতে সমষ্টিগত রিপোর্ট ইত্যাদি এখানে যোগ হবে */
export const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "ড্যাশবোর্ড", icon: LuLayoutDashboard },
  { href: "/reports", label: "মাসিক রিপোর্ট", icon: LuFileText },
  { href: "/approvals", label: "অনুমোদন", icon: LuClipboardCheck, roles: ADMINS },
  { href: "/branch-reports", label: "শাখার রিপোর্ট", icon: LuLayers, roles: ADMINS },
  { href: "/deadlines", label: "সময়সীমা", icon: LuCalendarClock, roles: ADMINS },
  { href: "/thanas", label: "থানা সমূহ", icon: LuBuilding2, roles: ADMINS },
  { href: "/users", label: "ইউজার", icon: LuUsers, roles: ADMINS },
];
