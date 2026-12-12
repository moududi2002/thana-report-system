// packages/validation/src/branch.ts
import { z } from "zod";
import { monthsOfPeriod } from "./branch-aggregate";
import { tripEntrySchema } from "./report";

const periodTypeSchema = z.enum(["MONTHLY", "HALF_YEARLY", "YEARLY"]);

export const generateBranchReportSchema = z
  .object({
    periodType: periodTypeSchema,
    year: z.number().int().min(2000).max(2100),
    /** মাসিক: মাস ১–১২; ষাণ্মাসিক: ১ বা ২; বার্ষিক: ০ */
    periodIndex: z.number().int().min(0).max(12),
  })
  .superRefine((v, ctx) => {
    if (!monthsOfPeriod(v.periodType, v.periodIndex)) {
      ctx.addIssue({ code: "custom", path: ["periodIndex"], message: "সময়কাল সঠিক নয়" });
    }
  });
export type GenerateBranchReportInput = z.infer<typeof generateBranchReportSchema>;

export const listBranchReportsQuerySchema = z.object({
  year: z.coerce.number().int().min(2000).max(2100).optional(),
  periodType: periodTypeSchema.optional(),
});
export type ListBranchReportsQuery = z.infer<typeof listBranchReportsQuerySchema>;

export const saveBranchExtrasSchema = z.object({
  tripEntries: z.array(tripEntrySchema).max(100).optional(),
  lists: z.record(z.string(), z.string().max(4000)).optional(),
});
export type SaveBranchExtrasInput = z.infer<typeof saveBranchExtrasSchema>;
