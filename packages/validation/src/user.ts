// packages/validation/src/user.ts
import { z } from "zod";
import { Role } from "@repo/contracts";
import { passwordSchema, usernameSchema } from "./auth";

const roles = [Role.SUPER_ADMIN, Role.BRANCH_ADMIN, Role.THANA_ADMIN, Role.VIEWER] as const;

export const createUserSchema = z.object({
  username: usernameSchema,
  name: z.string().trim().min(2, "নাম দিন").max(100),
  email: z.string().trim().email("ইমেইল সঠিক নয়").optional(),
  role: z.enum(roles),
  thanaId: z.string().uuid().nullish(),
  password: passwordSchema,
});
export type CreateUserInput = z.infer<typeof createUserSchema>;

export const updateUserSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  email: z.string().trim().email().nullable().optional(),
  role: z.enum(roles).optional(),
  thanaId: z.string().uuid().nullish(),
  isActive: z.boolean().optional(),
});
export type UpdateUserInput = z.infer<typeof updateUserSchema>;

export const resetPasswordSchema = z.object({ newPassword: passwordSchema });
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;