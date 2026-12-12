// packages/validation/src/report.ts
import { z } from "zod";

export const createReportSchema = z.object({
  thanaId: z.string().uuid().optional(),
  year: z.number().int().min(2000).max(2100),
  month: z.number().int().min(1).max(12),
  sessionLabel: z.string().trim().min(1).max(20).optional(),
});
export type CreateReportInput = z.infer<typeof createReportSchema>;

export const saveReportSchema = z.object({
  /** ইনপুট ঘর: কী → মান ("" মানে মুছে ফেলা) */
  values: z.record(z.string(), z.string().max(200)).optional(),
  /** সূত্র-ঘর হাতে বদল: কী → মান; null মানে স্বয়ংক্রিয়ে ফেরা */
  overrides: z.record(z.string(), z.string().max(200).nullable()).optional(),
  /** থানা-যোগ করা ব্যয়ের সারি: পুরো তালিকা দিলে আগেরটা বদলে যায় */
  expenseItems: z
    .array(z.object({ label: z.string().trim().min(1, "খাতের নাম দিন").max(100), amount: z.string().max(30) }))
    .max(30)
    .optional(),
  /** একযোগে সম্পাদনা ধরতে: শেষ জানা updatedAt */
  baseUpdatedAt: z.string().optional(),
});
export type SaveReportInput = z.infer<typeof saveReportSchema>;

export const listReportsQuerySchema = z.object({
  year: z.coerce.number().int().min(2000).max(2100).optional(),
  month: z.coerce.number().int().min(1).max(12).optional(),
  thanaId: z.string().uuid().optional(),
  status: z.enum(["DRAFT", "SUBMITTED", "REVISION_REQUESTED", "REJECTED", "APPROVED"]).optional(),
});
export type ListReportsQuery = z.infer<typeof listReportsQuerySchema>;