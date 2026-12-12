// packages/validation/src/report-values.ts

/** রিপোর্টের সব মান: কী ("পেজ:k") → ASCII স্ট্রিং (বাংলা অঙ্ক ডেটাবেসে যায় না) */
export type ReportValues = Record<string, string>;

const BN_DIGITS = "০১২৩৪৫৬৭৮৯";

/** বাংলা অঙ্ক → ইংরেজি, অদৃশ্য অক্ষর ও বাড়তি ফাঁকা বাদ */
export function normalizeDigits(input: string): string {
  return input
    .replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d)))
    .replace(/[\u200b-\u200d\ufeff]/g, "")
    .replace(/٫/g, ".")
    .trim();
}

/** সংখ্যা পার্স; ফাঁকা/অবৈধ হলে null */
export function parseNum(raw: string | undefined | null): number | null {
  if (raw === undefined || raw == null) return null;
  const s = normalizeDigits(raw).replace(/[,\s%]/g, "");
  if (s === "" || s === "-" || s === ".") return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/** দশমিক-সহ নির্দিষ্ট স্থানে গোল করে স্ট্রিং (০.৫ উপরে গোল) */
export function formatNum(n: number, decimals = 0): string {
  const f = 10 ** decimals;
  const rounded = (Math.sign(n) * Math.round(Math.abs(n) * f + Number.EPSILON)) / f;
  return rounded.toFixed(decimals);
}

export type FieldValueType = "int" | "decimal" | "percent" | "date" | "text";

export interface NormalizeResult {
  ok: boolean;
  value: string;
  error?: string;
}

/** ইনপুট পরিষ্কার ও যাচাই। ফাঁকা মান সবসময় বৈধ। */
export function normalizeInput(type: FieldValueType, raw: string, decimals = 0): NormalizeResult {
  const text = normalizeDigits(raw ?? "");
  if (text === "") return { ok: true, value: "" };

  if (type === "text") return { ok: true, value: (raw ?? "").trim() };

  if (type === "date") {
    return /^\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}$/.test(text)
      ? { ok: true, value: text.replace(/[/.]/g, "-") }
      : { ok: false, value: text, error: "তারিখ দিন-মাস-বছর ধরনে লিখুন" };
  }

  const n = parseNum(text);
  if (n == null) return { ok: false, value: text, error: "সংখ্যা লিখুন" };
  if (type === "int") {
    return Number.isInteger(n)
      ? { ok: true, value: String(n) }
      : { ok: false, value: text, error: "পূর্ণসংখ্যা লিখুন" };
  }
  return { ok: true, value: formatNum(n, decimals) };
}