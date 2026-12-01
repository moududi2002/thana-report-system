// packages/validation/src/thana.ts
import { z } from "zod";

export const createThanaSchema = z.object({
  code: z.number().int().positive().max(9999),
  name: z.string().trim().min(2, "থানার নাম দিন").max(100),
});
export type CreateThanaInput = z.infer<typeof createThanaSchema>;

export const updateThanaSchema = z.object({
  code: z.number().int().positive().max(9999).optional(),
  name: z.string().trim().min(2).max(100).optional(),
  isActive: z.boolean().optional(),
});
export type UpdateThanaInput = z.infer<typeof updateThanaSchema>;