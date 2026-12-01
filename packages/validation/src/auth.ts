// packages/validation/src/auth.ts
import { z } from "zod";

export const usernameSchema = z
  .string()
  .trim()
  .min(3, "ইউজারনেম কমপক্ষে ৩ অক্ষর")
  .max(50)
  .regex(/^[a-zA-Z0-9._-]+$/, "শুধু ইংরেজি অক্ষর, সংখ্যা, . _ - চলবে");

export const passwordSchema = z
  .string()
  .min(10, "পাসওয়ার্ড কমপক্ষে ১০ অক্ষর")
  .max(128)
  .regex(/[A-Za-z]/, "কমপক্ষে একটি ইংরেজি অক্ষর থাকতে হবে")
  .regex(/[0-9]/, "কমপক্ষে একটি সংখ্যা থাকতে হবে");

export const loginSchema = z.object({
  username: usernameSchema,
  password: z.string().min(1, "পাসওয়ার্ড দিন").max(200),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: passwordSchema,
});
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;