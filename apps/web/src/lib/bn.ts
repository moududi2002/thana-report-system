// apps/web/src/lib/bn.ts
const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];

/** ইংরেজি অঙ্ক → বাংলা অঙ্ক */
export const toBn = (value: string | number): string =>
  String(value).replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);

/** বাংলা অঙ্ক → ইংরেজি অঙ্ক (ইনপুট স্বাভাবিক করতে) */
export const toEn = (value: string): string =>
  value.replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d)));