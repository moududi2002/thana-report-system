// packages/validation/src/report-sections/page3.ts
import { add, div, sub, type CarryRule, type Formulas, type Ref } from "../report-calc";
import { cellsOf, keyOf } from "./helpers";
import type { GridBlock, GridColumn, GridRow, SectionDef } from "./types";

const P = 3;
const key = keyOf(P);

const formulas: Formulas = {};
const carry: CarryRule[] = [];
const first: Ref[] = [];
const last: Ref[] = [];

const BLANK_LABEL = "(সারির নাম লিখুন)";
const CAH: GridColumn[] = [
  { id: "count", label: "সংখ্যা" },
  { id: "attend", label: "মোট উপস্থিতি" },
  { id: "avg", label: "গড়" },
];

// ───────────── ১. প্রশিক্ষণ (বাম) ─────────────
const TRAIN: [string, number][] = [
  ["সদস্য শিক্ষা শিবির", 10], ["সদস্য শিক্ষা বৈঠক", 19], ["সদস্য শব্দেদারী", 28], ["সদস্যদের পরীক্ষা", 37],
  ["উপশাখা দায়িত্বশীল টিসি", 46], ["সাথী শিক্ষাশিবির", 55], ["সাথী শিক্ষা বৈঠক", 64], ["সাথী শব্দেদারী", 73],
  ["সাথীদের পরীক্ষা", 82], ["কর্মী শিক্ষাশিবির", 92], ["কর্মী টি.এস", 101], ["কর্মী শবদেদারী", 110],
  ["কর্মীদের পরীক্ষা", 119], ["কুরআন তালিম", 129], ["সামষ্টিক পাঠ", 138], ["সমর্থক শিক্ষা বৈঠক", 147],
  ["অন্যান্য", 156],
];
const trainRows: GridRow[] = TRAIN.map(([label, base], i) => {
  const cells = cellsOf(P, base, { count: 1, attend: 2, avg: 3 });
  formulas[cells.avg!] = { expr: div(cells.attend!, cells.count!), decimals: 1 };
  return { id: `t${i}`, label, cells };
});

// ───────────── ২. বিষয়ভিত্তিক (ডান, উপরের চার সারি) ─────────────
const SUBJECTS: [string, number][] = [
  ["আয়াত হাদীস মুখস্থ করন", 14], ["বই পাঠ প্রতিযোগিতা", 23], ["সীরাত পাঠ প্রতিযোগিতা", 32],
  ["মনিষীদের জীবনী পাঠ", 41],
];
const subjectRows: GridRow[] = SUBJECTS.map(([label, base], i) => {
  const cells = cellsOf(P, base, { count: 1, total: 3, avg: 4 });
  formulas[cells.avg!] = { expr: div(cells.total!, cells.count!), decimals: 1 };
  return { id: `s${i}`, label, cells };
});

// ───────────── ৩. ক্লাস ও আলোচনা চক্র ─────────────
const CLASSES: [string, number][] = [
  ["সদস্য স্টাডি ক্লাস", 59], ["সদস্য কুরআন স্টাডি ক্লাস", 68], ["সাথী কুরআন ক্লাস", 77],
  ["সাথী আলোচনা চক্র › শাখায়", 87], ["সাথী আলোচনা চক্র › অঞ্চলে", 96],
  ["সাথী আলোচনা চক্র › থানায়", 105], ["সাথী আলোচনা চক্র › ওয়ার্ডে", 114],
  ["কর্মী আলোচনা চক্র › শাখায়", 124], ["কর্মী আলোচনা চক্র › অঞ্চলে", 133],
  ["কর্মী আলোচনা চক্র › থানায়", 142], ["কর্মী আলোচনা চক্র › ওয়ার্ডে", 151],
];
const classRows: GridRow[] = CLASSES.map(([label, base], i) => {
  const cells = cellsOf(P, base, { groups: 1, programs: 2, total: 3, avg: 4 });
  // গড় = মোট উপস্থিতি ÷ প্রোগ্রাম সংখ্যা (নমুনায় মিলেছে)
  formulas[cells.avg!] = { expr: div(cells.total!, cells.programs!), decimals: 1 };
  return { id: `c${i}`, label, cells };
});
classRows.push({
  id: "cExtra",
  label: BLANK_LABEL,
  labelKey: key(160),
  cells: { sub: key(161), groups: key(162), programs: key(163), total: key(164) },
});

// ───────────── ৪. পাঠচক্র ─────────────
const circleRows: GridRow[] = [
  { label: "সদস্য প্রার্থী", base: 171 },
  { label: "সাথী", base: 177 },
].map(({ label, base }, i) => {
  const cells = cellsOf(P, base, { groups: 1, delegates: 2, sessions: 3, attend: 4, avg: 5 });
  // গড় উপস্থিতি = মোট উপস্থিতি ÷ অধিবেশন সংখ্যা (অনুমান)
  formulas[cells.avg!] = { expr: div(cells.attend!, cells.sessions!), decimals: 1 };
  return { id: `pc${i}`, label, cells };
});

// ───────────── ৫. ওয়ার্কশপ ─────────────
const workshopRows: GridRow[] = [
  { label: "সদস্য প্রার্থী", base: 192 },
  { label: "সাথী", base: 200 },
  { label: "সাথী প্রার্থী", base: 196 },
  { label: "কর্মী", base: 204 },
].map(({ label, base }, i) => {
  const cells = cellsOf(P, base, { count: 1, attend: 2, avg: 3 });
  // টেমপ্লেটে এই গড় দুই দশমিকে দেখানো (৩.৫০, ৬.০০)
  formulas[cells.avg!] = { expr: div(cells.attend!, cells.count!), decimals: 2 };
  return { id: `w${i}`, label, cells };
});

// ───────────── ৬. পাঠাগার ─────────────
const LIB_ROWS: [string, number][] = [["সংখ্যা", 218], ["বই সংখ্যা", 227], ["ব্যক্তিগত পাঠাগার", 236]];
const libRows: GridRow[] = LIB_ROWS.map(([label, base], i) => {
  const c = cellsOf(P, base, { prev: 1, cur: 2, inc: 3, dec: 4 });
  formulas[c.cur!] = { expr: sub(add(c.prev!, c.inc!), c.dec!) };
  carry.push({ from: c.cur!, to: c.prev! });
  first.push(c.prev!);
  return { id: `l${i}`, label, cells: c };
});
const LIB_RIGHT: [string, number][] = [
  ["জনশক্তি", 215], ["অনলাইন পাঠক", 217], ["পাঠক", 224], ["অনলাইনে পঠিত বই", 226],
  ["ইস্যুকৃত বই", 233], ["অনলাইনে প্রেরিত বই", 235], ["পঠিত বই", 242], ["অনলাইনে আপলোড", 244],
];
const libRightRows: GridRow[] = LIB_RIGHT.map(([label, k], i) => ({
  id: `lr${i}`, label, cells: { value: key(k) },
}));

// ───────────── ৭. যোগাযোগ ─────────────
const commRows: GridRow[] = [
  { label: "চিঠি/সার্কুলার", base: 252 },
  { label: "ই-মেইল", base: 259 },
].map(({ label, base }, i) => {
  const c = cellsOf(P, base, {
    total: 1, fromCenter: 2, published: 3, sentLower: 4, sentCenter: 5, fromOutside: 6,
  });
  // মোট = পাঁচ ধরনের যোগফল (অনুমান)
  formulas[c.total!] = {
    expr: add(c.fromCenter!, c.published!, c.sentLower!, c.sentCenter!, c.fromOutside!),
  };
  return { id: `m${i}`, label, cells: c };
});

// ───────────── ৮. উপকরণ ─────────────
const matRows: GridRow[] = [
  { id: "posterCenter", label: "পোস্টার › কেন্দ্র", cells: { count: key(273), subject: key(274) } },
  { id: "posterBranch", label: "পোস্টার › শাখা", cells: { count: key(276), subject: key(277) } },
  { id: "leafletCenter", label: "লিফলেট › কেন্দ্র", cells: { count: key(280), subject: key(281) } },
  { id: "leafletBranch", label: "লিফলেট › শাখা", cells: { count: key(283), subject: key(284) } },
  { id: "banner", label: "দাওয়াতী ব্যানার", cells: { source: key(286), count: key(287), subject: key(288) } },
  { id: "wallmag", label: "দেয়ালিকা/বুকলেট", cells: { source: key(290), count: key(291), subject: key(292) } },
];

const blocks: GridBlock[] = [
  { id: "training", title: "প্রশিক্ষণ", columns: CAH, rows: trainRows },
  {
    id: "subjects", title: "প্রতিযোগিতা ও পাঠ",
    columns: [{ id: "count", label: "সংখ্যা" }, { id: "total", label: "মোট" }, { id: "avg", label: "গড়" }],
    rows: subjectRows,
  },
  {
    id: "classes", title: "ক্লাস ও আলোচনা চক্র",
    columns: [
      { id: "sub", label: "উপবিভাগ", type: "text" },
      { id: "groups", label: "গ্রুপ সংখ্যা" },
      { id: "programs", label: "প্রোগ্রাম সংখ্যা" },
      { id: "total", label: "মোট উপস্থিতি" },
      { id: "avg", label: "গড়" },
    ],
    rows: classRows,
    note: "গড় = মোট উপস্থিতি ÷ প্রোগ্রাম সংখ্যা। শেষ সারির নাম ও উপবিভাগ নিজে লিখতে পারবেন।",
  },
  {
    id: "circle", title: "পাঠচক্র",
    columns: [
      { id: "groups", label: "গ্রুপ সংখ্যা" }, { id: "delegates", label: "ডেলিগেট সংখ্যা" },
      { id: "sessions", label: "অধিবেশন সংখ্যা" }, { id: "attend", label: "মোট উপস্থিতি" },
      { id: "avg", label: "গড় উপস্থিতি" },
    ],
    rows: circleRows,
  },
  { id: "workshop", title: "ওয়ার্কশপ", columns: CAH, rows: workshopRows },
  {
    id: "library", title: "পাঠাগার",
    columns: [
      { id: "prev", label: "পূর্বসংখ্যা" }, { id: "cur", label: "বর্তমান" },
      { id: "inc", label: "বৃদ্ধি" }, { id: "dec", label: "ঘাটতি" },
    ],
    rows: libRows,
  },
  { id: "libraryMore", title: "পাঠাগার: পাঠক ও বই", columns: [{ id: "value", label: "সংখ্যা" }], rows: libRightRows },
  {
    id: "comm", title: "যোগাযোগ",
    columns: [
      { id: "total", label: "মোট" }, { id: "fromCenter", label: "কেন্দ্র থেকে প্রাপ্ত" },
      { id: "published", label: "শাখা থেকে প্রকাশিত" }, { id: "sentLower", label: "অধঃস্তন সংগঠনে প্রেরিত" },
      { id: "sentCenter", label: "কেন্দ্রে প্রেরিত" }, { id: "fromOutside", label: "সংগঠনের বাইরে থেকে প্রাপ্ত" },
    ],
    rows: commRows,
  },
  {
    id: "materials", title: "উপকরণ",
    columns: [
      { id: "source", label: "উৎস (কেন্দ্র/শাখা)", type: "text" },
      { id: "count", label: "সংখ্যা" },
      { id: "subject", label: "বিষয়", type: "text" },
    ],
    rows: matRows,
  },
];

export const page3: SectionDef = {
  id: "p3", page: 3, title: "প্রশিক্ষণ, পাঠাগার ও যোগাযোগ", blocks, formulas, carry, first, last,
};