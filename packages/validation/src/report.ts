// packages/validation/src/report.ts
import { z } from "zod";

/**
 * রিপোর্ট তৈরি করে শাখা (শাখা/সুপার অ্যাডমিন): মাস ও সাল শাখা ঠিক করে,
 * একটি থানার জন্য বা সব সক্রিয় থানার জন্য একসাথে। থানা শুধু তথ্য দেয় ও জমা দেয়।
 */
export const createReportSchema = z.object({
  thanaId: z.string({ error: "থানা বাছুন" }).uuid("থানা বাছুন"),
  year: z.number().int().min(2000).max(2100),
  month: z.number().int().min(1).max(12),
});
export type CreateReportInput = z.infer<typeof createReportSchema>;

/** শাখার সব সক্রিয় থানার জন্য একসাথে (যেগুলোর এই মাসের রিপোর্ট আগে তৈরি হয়নি) */
export const createReportsBulkSchema = z.object({
  year: z.number().int().min(2000).max(2100),
  month: z.number().int().min(1).max(12),
});
export type CreateReportsBulkInput = z.infer<typeof createReportsBulkSchema>;

// ───────────── পেজ ৭: কর্মী বৃদ্ধি তালিকা ─────────────
export const BLOOD_OPTIONS = ["", "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;

const optText = (max = 100) => z.string().trim().max(max).optional().default("");

export const staffEntrySchema = z.object({
  name: z.string().trim().min(1, "নাম দিন").max(100),
  instCategory: optText(),
  instSubCategory: optText(),
  classYear: optText(30),
  subject: optText(),
  responsibility: optText(),
  /** দিন-মাস-বছর, যেমন ০৫-০৩-২৪ */
  workerSince: optText(20),
  sector: optText(),
  subSector: optText(),
  bloodGroup: z.enum(BLOOD_OPTIONS).optional().default(""),
  district: optText(),
  upazila: optText(),
});
export type StaffEntryInput = z.infer<typeof staffEntrySchema>;

// ───────────── পেজ ৮: সফর ─────────────
export const tripEntrySchema = z.object({
  roleId: z.string().uuid(),
  purposeId: z.string().uuid(),
  days: z.number().int().min(0).max(366),
  times: z.number().int().min(0).max(9999),
});
export type TripEntryInput = z.infer<typeof tripEntrySchema>;

export const createTripOptionSchema = z.object({
  kind: z.enum(["ROLE", "PURPOSE"]),
  label: z.string().trim().min(2, "কমপক্ষে ২ অক্ষর লিখুন").max(100),
});
export type CreateTripOptionInput = z.infer<typeof createTripOptionSchema>;

export const updateTripOptionSchema = z.object({
  label: z.string().trim().min(2).max(100).optional(),
  isActive: z.boolean().optional(),
  sortOrder: z.number().int().min(0).max(9999).optional(),
});
export type UpdateTripOptionInput = z.infer<typeof updateTripOptionSchema>;

// ───────────── সংরক্ষণ ─────────────
export const saveReportSchema = z.object({
  /** ইনপুট ঘর: কী → মান ("" মানে মুছে ফেলা) */
  values: z.record(z.string(), z.string().max(4000)).optional(),
  /** সূত্র-ঘর হাতে বদল: কী → মান; null মানে স্বয়ংক্রিয়ে ফেরা */
  overrides: z.record(z.string(), z.string().max(200).nullable()).optional(),
  /** পেজ ৬: থানা-যোগ করা ব্যয়ের সারি — পুরো তালিকা দিলে আগেরটা বদলে যায় */
  expenseItems: z
    .array(z.object({ label: z.string().trim().min(1, "খাতের নাম দিন").max(100), amount: z.string().max(30) }))
    .max(30)
    .optional(),
  /** পেজ ৭: কর্মী তালিকা — পুরো তালিকা দিলে আগেরটা বদলে যায় */
  staffEntries: z.array(staffEntrySchema).max(300).optional(),
  /** পেজ ৮: সফরের সারি — পুরো তালিকা দিলে আগেরটা বদলে যায় */
  tripEntries: z.array(tripEntrySchema).max(100).optional(),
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

/** রিপোর্ট নামানো: PDF বা Excel */
export const exportQuerySchema = z.object({
  format: z.enum(["pdf", "xlsx"]).default("pdf"),
});
export type ExportQuery = z.infer<typeof exportQuerySchema>;
