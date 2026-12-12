// packages/validation/src/report-sections/page6.ts
import { add, sub, type CarryRule, type Formulas, type Ref } from "../report-calc";
import { CUSTOM_EXPENSE_TOTAL_KEY } from "./expenses";
import { keyOf } from "./helpers";
import type { GridBlock, GridRow, SectionDef } from "./types";

const key = keyOf(6);

const formulas: Formulas = {};

// ───────────── আয়: সংখ্যাভিত্তিক উৎস ─────────────
const countedRows: GridRow[] = [
  { id: "manpower", label: "জনশক্তি", base: 16 },
  { id: "wellwisher", label: "শুভাকাঙ্ক্ষী", base: 25 },
  { id: "branchAyanat", label: "শাখা এয়ানত", base: 34 },
].map(({ id, label, base }) => ({
  id,
  label,
  cells: {
    total: key(base + 1),
    inc: key(base + 2),
    shortfall: key(base + 3),
    collected: key(base + 4),
    amount: key(base + 5),
  },
}));

// ───────────── আয়: অন্যান্য উৎস (লেবেল k, টাকা k+1) ─────────────
const OTHER_INCOME: [string, number][] = [
  ["এককালীন", 43], ["বিশেষ", 48], ["যাকাত", 53], ["ছাত্রকল্যাণ", 58], ["খেলার রেজিঃ ফি", 63],
  ["কোচিং/গাইড", 68], ["ঋণ গ্রহণ", 73], ["সাহিত্য বিভাগ", 78], ["ঈদ সামগ্রী", 83], ["আবাসন", 88],
  ["সদস্য সম্মেলন/ বার্ষিক কালেকশন", 93], ["পেশাজীবী", 98], ["উর্ধ্বতন সংগঠন থেকে প্রাপ্ত", 103],
  ["অফিস ভাড়া", 108],
];
const BLANK_LABEL = "(খাতের নাম লিখুন)";
const otherIncomeRows: GridRow[] = [
  ...OTHER_INCOME.map(([label, k], i): GridRow => ({ id: `oi${i}`, label, cells: { amount: key(k + 1) } })),
  { id: "oiExtra1", label: BLANK_LABEL, labelKey: key(113), cells: { amount: key(114) } },
  { id: "oiExtra2", label: BLANK_LABEL, labelKey: key(118), cells: { amount: key(119) } },
];

// ───────────── ব্যয়: নির্ধারিত খাত (লেবেল k, টাকা k+1) ─────────────
const EXPENSES: [string, number][] = [
  ["উর্ধ্বতন এয়ানত", 32], ["যাতায়াত", 41], ["অফিস স্টেশনারী", 46], ["আপ্যায়ন", 51], ["সম্পদ মেরামত", 56],
  ["যাকাত", 61], ["বিভাগীয়", 66], ["সফর খরচ", 71], ["ডাক ও তার", 76], ["ছাত্রকল্যাণ", 81],
  ["প্রোগ্রাম বাস্তবায়ন", 86], ["সাহিত্য", 91], ["প্রকাশনী", 96], ["আবাসন", 101], ["সহযোগী সংগঠন", 106],
  ["দাওয়াতি কার্যক্রম", 111], ["সম্পদ ক্রয়", 116], ["ডেলিগেট ফি", 121], ["সাবসিডি", 126], ["শহীদ ফান্ড", 131],
];
const expenseRows: GridRow[] = EXPENSES.map(([label, k], i) => ({
  id: `ex${i}`,
  label,
  cells: { amount: key(k + 1) },
}));

// ───────────── সূত্র ─────────────
const incomeAmountKeys: Ref[] = [
  ...countedRows.map((r) => r.cells.amount!),
  ...otherIncomeRows.map((r) => r.cells.amount!),
];
const expenseAmountKeys: Ref[] = expenseRows.map((r) => r.cells.amount!);

const K = {
  monthIncome: key(124),
  prevSurplus: key(129),
  totalIncome: key(134),
  totalExpenseLeft: key(139),
  surplus: key(144),
  monthExpense: key(137),
  prevDeficit: key(142),
  totalExpense: key(147),
};

formulas[K.monthIncome] = { expr: add(...incomeAmountKeys), decimals: "auto" };
formulas[K.totalIncome] = { expr: add(K.monthIncome, K.prevSurplus), decimals: "auto" };
// এ মাসের মোট ব্যয় = নির্ধারিত খাত + থানা-যোগ করা ব্যয় (কৃত্রিম কী)
formulas[K.monthExpense] = {
  expr: add(...expenseAmountKeys, CUSTOM_EXPENSE_TOTAL_KEY),
  decimals: "auto",
};
formulas[K.totalExpense] = { expr: add(K.monthExpense, K.prevDeficit), decimals: "auto" };
// বাম দিকের "সর্বমোট ব্যয়" ডানের সর্বমোট ব্যয়ের হুবহু প্রতিলিপি
formulas[K.totalExpenseLeft] = { expr: K.totalExpense, decimals: "auto" };
formulas[K.surplus] = { expr: sub(K.totalIncome, K.totalExpense), decimals: "auto", zero: "show" };

// আগের মাসের উদ্বৃত্ত/ঘাটতি এ মাসে আসে
const carry: CarryRule[] = [
  { from: K.surplus, to: K.prevSurplus, transform: "positive" },
  { from: K.surplus, to: K.prevDeficit, transform: "deficit" },
];

const blocks: GridBlock[] = [
  {
    id: "incomeCounted",
    title: "আয়: সংখ্যাভিত্তিক উৎস",
    columns: [
      { id: "total", label: "মোট সংখ্যা" },
      { id: "inc", label: "বৃদ্ধি সংখ্যা" },
      { id: "shortfall", label: "ঘাটতি পরিমাণ" },
      { id: "collected", label: "আদায় সংখ্যা" },
      { id: "amount", label: "প্রাপ্ত টাকা" },
    ],
    rows: countedRows,
  },
  {
    id: "incomeOther",
    title: "আয়: অন্যান্য উৎস",
    note: "শেষ দুই সারির নাম নিজে লিখতে পারবেন।",
    columns: [{ id: "amount", label: "প্রাপ্ত টাকা" }],
    rows: otherIncomeRows,
  },
  {
    id: "incomeSummary",
    title: "আয়ের সারসংক্ষেপ",
    note: "গত মাসের উদ্বৃত্ত আগের অনুমোদিত রিপোর্ট থেকে আসে। বাকি দুটি স্বয়ংক্রিয়।",
    columns: [{ id: "amount", label: "টাকা" }],
    rows: [
      { id: "monthIncome", label: "এ মাসের মোট আয়", cells: { amount: K.monthIncome } },
      { id: "prevSurplus", label: "গত মাসের উদ্বৃত্ত", cells: { amount: K.prevSurplus } },
      { id: "total", label: "সর্বমোট আয়", cells: { amount: K.totalIncome } },
    ],
  },
  {
    id: "expenseQuota",
    title: "উর্ধ্বতন এয়ানত ধার্য কোটা",
    columns: [{ id: "amount", label: "টাকা" }],
    rows: [{ id: "quota", label: "উর্ধ্বতন এয়ানত ধার্য কোটা", cells: { amount: key(15) } }],
  },
  {
    id: "expense",
    title: "ব্যয়ের খাত",
    note: "নিচের \"অতিরিক্ত ব্যয়\" অংশে নিজে নতুন খাত যোগ করা যাবে; সেটি মোট ব্যয়ে যুক্ত হবে।",
    columns: [{ id: "amount", label: "পরিমাণ" }],
    rows: expenseRows,
  },
  {
    id: "expenseSummary",
    title: "ব্যয় ও উদ্বৃত্তের সারসংক্ষেপ",
    note: "গত মাসের ঘাটতি আগের মাসের উদ্বৃত্ত ঋণাত্মক হলে স্বয়ংক্রিয়ভাবে আসে।",
    columns: [{ id: "amount", label: "টাকা" }],
    rows: [
      { id: "monthExpense", label: "এ মাসের মোট ব্যয় (অতিরিক্ত ব্যয়সহ)", cells: { amount: K.monthExpense } },
      { id: "prevDeficit", label: "গত মাসের ঘাটতি", cells: { amount: K.prevDeficit } },
      { id: "totalExpense", label: "সর্বমোট ব্যয়", cells: { amount: K.totalExpense } },
      { id: "totalExpenseLeft", label: "সর্বমোট ব্যয় (আয়ের পাশে)", cells: { amount: K.totalExpenseLeft } },
      { id: "total", label: "উদ্বৃত্ত", cells: { amount: K.surplus } },
    ],
  },
];

export const page6: SectionDef = {
  id: "p6",
  page: 6,
  title: "অর্থনৈতিক প্রতিবেদন",
  blocks,
  formulas,
  carry,
  // গত মাসের উদ্বৃত্ত/ঘাটতি: ষাণ্মাসিক/বার্ষিকে প্রথম মাসের (শুরুর) মান; মোট সংখ্যা: শেষ মাসের; বাকি যোগ
  first: [K.prevSurplus, K.prevDeficit],
  last: [key(17), key(26), key(35)],
  features: ["expenseItems"],
  sampleNotes: {
    [K.totalExpense]: "নমুনায় ডানের সর্বমোট ব্যয় ফাঁকা, অথচ বামের সর্বমোট ব্যয় ২১০৮০; দুটোকে একই ধরা হয়েছে",
  },
};
