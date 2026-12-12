// packages/validation/src/report-sections/expenses.ts
import { formatNum, parseNum } from "../report-values";

/** থানা-যোগ করা ব্যয়ের সারির মোট এই কৃত্রিম কী-তে ইঞ্জিনে ঢোকে (রেজিস্ট্রির ঘর নয়) */
export const CUSTOM_EXPENSE_TOTAL_KEY = "6:customTotal";

export interface ExpenseItemInput {
  label: string;
  /** ASCII সংখ্যা-স্ট্রিং */
  amount: string;
}

/** সারিগুলোর যোগফল; সার্ভার ও ব্রাউজার একই ফাংশন ব্যবহার করে। কোনো সারি না থাকলে ফাঁকা। */
export function customExpenseTotal(items: Pick<ExpenseItemInput, "amount">[]): string {
  const nums = items.map((i) => parseNum(i.amount)).filter((n): n is number => n !== null);
  if (!nums.length) return "";
  const sum = nums.reduce((s, n) => s + n, 0);
  return Number.isInteger(sum) ? String(sum) : formatNum(sum, 2);
}

/** ইঞ্জিনে দেওয়ার বাড়তি মান */
export function expenseExtraValues(items: Pick<ExpenseItemInput, "amount">[]): Record<string, string> {
  const total = customExpenseTotal(items);
  return total === "" ? {} : { [CUSTOM_EXPENSE_TOTAL_KEY]: total };
}