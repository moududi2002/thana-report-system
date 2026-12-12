// packages/validation/src/workflow-schemas.ts
import { z } from "zod";
import { noteRequired } from "./workflow";

export const reviewSchema = z
  .object({
    action: z.enum(["APPROVE", "REJECT", "REQUEST_REVISION"]),
    note: z.string().trim().max(1000).optional(),
  })
  .superRefine((v, ctx) => {
    if (noteRequired(v.action) && !v.note) {
      ctx.addIssue({ code: "custom", path: ["note"], message: "কারণ/মন্তব্য লিখুন" });
    }
  });
export type ReviewInput = z.infer<typeof reviewSchema>;

export const reopenSchema = z.object({
  note: z.string().trim().min(3, "কারণ লিখুন").max(1000),
});
export type ReopenInput = z.infer<typeof reopenSchema>;

export const upsertDeadlineSchema = z
  .object({
    year: z.number().int().min(2000).max(2100),
    month: z.number().int().min(1).max(12),
    submissionDeadline: z.string().datetime(),
    correctionDeadline: z.string().datetime().nullable().optional(),
  })
  .superRefine((v, ctx) => {
    if (v.correctionDeadline && new Date(v.correctionDeadline) < new Date(v.submissionDeadline)) {
      ctx.addIssue({
        code: "custom",
        path: ["correctionDeadline"],
        message: "সংশোধনের শেষ সময় জমার শেষ সময়ের আগে হতে পারে না",
      });
    }
  });
export type UpsertDeadlineInput = z.infer<typeof upsertDeadlineSchema>;

export const deadlineYearQuerySchema = z.object({
  year: z.coerce.number().int().min(2000).max(2100),
});
export type DeadlineYearQuery = z.infer<typeof deadlineYearQuerySchema>;

export const deadlineKeyQuerySchema = z.object({
  year: z.coerce.number().int().min(2000).max(2100),
  month: z.coerce.number().int().min(1).max(12),
});
export type DeadlineKeyQuery = z.infer<typeof deadlineKeyQuerySchema>;
