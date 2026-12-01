// apps/web/src/lib/nav.ts
import { Role } from "@repo/contracts";
import type { IconType } from "react-icons";
import { LuBuilding2, LuLayoutDashboard, LuUsers } from "react-icons/lu";

export interface NavItem {
  href: string;
  label: string;
  icon: IconType;
  roles?: Role[];
}

/** পরের ধাপগুলোতে রিপোর্ট, অনুমোদন ইত্যাদি এখানে যোগ হবে */
export const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "ড্যাশবোর্ড", icon: LuLayoutDashboard },
  { href: "/thanas", label: "থানা সমূহ", icon: LuBuilding2, roles: [Role.SUPER_ADMIN, Role.BRANCH_ADMIN] },
  { href: "/users", label: "ইউজার", icon: LuUsers, roles: [Role.SUPER_ADMIN, Role.BRANCH_ADMIN] },
];