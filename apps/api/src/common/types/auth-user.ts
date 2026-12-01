// apps/api/src/common/types/auth-user.ts
import type { Role } from "@repo/contracts";

export interface AuthUser {
  id: string;
  username: string;
  name: string;
  role: Role;
  branchId: string;
  thanaId: string | null;
}