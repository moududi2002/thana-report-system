// packages/validation/src/report-sections/page2.ts
import { add, div, max0, sub, type CarryRule, type Formulas, type Ref } from "../report-calc";
import { cellsOf, keyOf } from "./helpers";
import type { GridBlock, GridColumn, GridRow, SectionDef } from "./types";

const P = 2;
const key = keyOf(P);

const formulas: Formulas = {};
const carry: CarryRule[] = [];
const first: Ref[] = [];
const last: Ref[] = [];

// ───────────── ১. প্রশাসনিক বিবরণ ─────────────
const A_OFFSETS = { total: 1, cnt: 2, inc: 3, dec: 4, none: 5, thana: 6, ward: 7, sub: 8, lacking: 9 } as const;
const BLANK_LABEL = "(সারির নাম লিখুন)";
const aColumns: GridColumn[] = [
  { id: "total", label: "সংখ্যা", group: "প্রশাসনিক বিবরণ" },
  { id: "cnt", label: "সংখ্যা", group: "সংগঠন কতটিতে" },
  { id: "inc", label: "বৃদ্ধি", group: "সংগঠন কতটিতে" },
  { id: "dec", label: "ঘাটতি", group: "সংগঠন কতটিতে" },
  { id: "none", label: "নেই", group: "সংগঠন কতটিতে" },
  { id: "thana", label: "থানা", group: "কোন মানের সংগঠন" },
  { id: "ward", label: "ওয়ার্ড", group: "কোন মানের সংগঠন" },
  { id: "sub", label: "উপশাখা", group: "কোন মানের সংগঠন" },
  { id: "lacking", label: "সংগঠন নেই এমন কতটিতে ন্যূনতম একটি সমর্থক সংগঠন আছে?" },
];
const A_ROWS: { id: string; label: string; labelKey?: number; base: number }[] = [
  { id: "extra1", label: BLANK_LABEL, labelKey: 13, base: 13 },
  { id: "extra2", label: BLANK_LABEL, labelKey: 23, base: 23 },
  { id: "upazila", label: "থানা/ উপজেলা", base: 33 },
  { id: "pourosova", label: "পৌরসভা", base: 43 },
  { id: "union", label: "ইউনিয়ন", base: 53 },
  { id: "wardCity", label: "ওয়ার্ড › সিটি", base: 64 },
  { id: "wardPourosova", label: "ওয়ার্ড › পৌর", base: 74 },
  { id: "wardUnion", label: "ওয়ার্ড › ইউনিয়ন", base: 84 },
];
const aRows: GridRow[] = A_ROWS.map((r) => ({
  id: r.id,
  label: r.label,
  ...(r.labelKey ? { labelKey: key(r.labelKey) } : {}),
  cells: cellsOf(P, r.base, A_OFFSETS),
}));
for (const r of A_ROWS) {
  const c = cellsOf(P, r.base, A_OFFSETS);
  // "নেই" = মোট সংখ্যা − সংগঠন আছে এমন সংখ্যা (নমুনায় ০ → ফাঁকা, মিলেছে)
  formulas[c.none!] = { expr: max0(sub(c.total!, c.cnt!)) };
  last.push(c.total!, c.cnt!, c.thana!, c.ward!, c.sub!, c.lacking!);
}

// ───────────── ২. সাংগঠনিক বিবরণ ─────────────
const B_OFFSETS = {
  total: 1, incTotal: 2, decTotal: 3,
  instPrev: 4, instCur: 5, instInc: 6, instDec: 7,
  resPrev: 8, resCur: 9, resInc: 10, resDec: 11,
} as const;
const bColumns: GridColumn[] = [
  { id: "total", label: "সংখ্যা" },
  { id: "incTotal", label: "মোট বৃদ্ধি" },
  { id: "decTotal", label: "মোট ঘাটতি" },
  { id: "instPrev", label: "পূর্ব", group: "প্রাতিষ্ঠানিক" },
  { id: "instCur", label: "সংখ্যা", group: "প্রাতিষ্ঠানিক" },
  { id: "instInc", label: "বৃদ্ধি", group: "প্রাতিষ্ঠানিক" },
  { id: "instDec", label: "ঘাটতি", group: "প্রাতিষ্ঠানিক" },
  { id: "resPrev", label: "পূর্ব", group: "আবাসিক" },
  { id: "resCur", label: "সংখ্যা", group: "আবাসিক" },
  { id: "resInc", label: "বৃদ্ধি", group: "আবাসিক" },
  { id: "resDec", label: "ঘাটতি", group: "আবাসিক" },
];
const B_ROWS = [
  { id: "thanaBranch", label: "সাংগঠনিক থানা শাখা", base: 108 },
  { id: "sathiBranch", label: "সাথী শাখা (জেলার জন্য)", base: 120 },
  { id: "wardUnion", label: "ওয়ার্ড/ইউনিয়ন", base: 132 },
  { id: "supporterOrg", label: "সমর্থক সংগঠন", base: 144 },
  { id: "subBranch", label: "উপশাখা", base: 156 },
  { id: "paraClass", label: "পাড়া/ ক্লাস ভিত্তিক কমিটি", base: 168 },
];
const bRows: GridRow[] = B_ROWS.map((r) => ({ id: r.id, label: r.label, cells: cellsOf(P, r.base, B_OFFSETS) }));
for (const r of B_ROWS) {
  const c = cellsOf(P, r.base, B_OFFSETS);
  formulas[c.instCur!] = { expr: sub(add(c.instPrev!, c.instInc!), c.instDec!) };
  formulas[c.resCur!] = { expr: sub(add(c.resPrev!, c.resInc!), c.resDec!) };
  formulas[c.incTotal!] = { expr: add(c.instInc!, c.resInc!) };
  formulas[c.decTotal!] = { expr: add(c.instDec!, c.resDec!) };
  carry.push({ from: c.instCur!, to: c.instPrev! }, { from: c.resCur!, to: c.resPrev! });
  first.push(c.instPrev!, c.resPrev!);
  last.push(c.total!);
}

// ───────────── ৩. সভাসমূহ ─────────────
const MEET_COLUMNS: GridColumn[] = [
  { id: "count", label: "সংখ্যা" },
  { id: "attend", label: "মোট উপস্থিতি" },
  { id: "avg", label: "গড়" },
];
/** [লেবেল, সংখ্যা-ঘরের k]; মোট উপস্থিতি = k+1, গড় = k+2 */
const MEET_LEFT: [string, number][] = [
  ["দায়িত্বশীল বৈঠক › শাখায়", 191], ["দায়িত্বশীল বৈঠক › থানায়", 199], ["দায়িত্বশীল বৈঠক › ওয়ার্ড", 207],
  ["জরুরী দায়িত্বশীল বৈঠক", 215], ["শাখা সেক্রেটারীয়েট বৈঠক", 223], ["পরামর্শ সভার বৈঠক", 231],
  ["আঞ্চলিক দায়িত্বশীল বৈঠক", 239], ["সদস্য বৈঠক", 247], ["জরুরী সদস্য বৈঠক", 255],
  ["সাথী বৈঠক", 263], ["জরুরী সাথী বৈঠক", 267], ["কর্মী বৈঠক", 275], ["সাথী সমাবেশ", 283],
  ["কর্মী সমাবেশ", 291], ["দিবস পালন শাখা", 299], ["দোয়া দিবস কেন্দ্র", 307], ["দোয়া দিবস শাখা", 315],
  ["প্যানেল পরিচিতি", 323], ["কৃতি ছাত্র সংবর্ধনা", 331], ["নবাগত সংবর্ধনা", 339], ["সেট আপ প্রোগ্রাম", 347],
];
const MEET_RIGHT: [string, number][] = [
  ["সাধারণ সভা", 195], ["সমর্থক সভা", 203], ["আলোচনা সভা", 211], ["কুইজ প্রতিযোগিতা পুরস্কার", 219],
  ["বক্তৃতা/ বিতর্ক প্রতিযোগিতা", 227], ["চা-চক্র/ ফল চক্র", 235], ["প্রতিষ্ঠাবার্ষিকী সম্মেলন", 243],
  ["ঈদ পুনর্মিলনী", 251], ["কিশোরকন্ঠ পাঠক ফোরাম কমিটি", 259], ["র‍্যালী থানা/ওয়ার্ড/ইউনিয়ন", 271],
  ["মিছিল শাখায়", 279], ["ইসলামী শিক্ষা দিবস পালন", 287], ["ইফতার শাখায়", 295], ["সামষ্ঠিক ভোজ", 303],
  ["সিরাত মাহফিল/আলোচনা সভা", 311], ["দোয়া অনুষ্ঠান (পরীক্ষার্থীদের)", 319], ["নৌকাভ্রমণ", 327],
  ["শিক্ষাসফর", 335], ["ক্রিকেট টুর্নামেন্ট", 343], ["অন্যান্য", 351],
];
function meetingRows(list: [string, number][], prefix: string): GridRow[] {
  return list.map(([label, k], i) => {
    const cells = { count: key(k), attend: key(k + 1), avg: key(k + 2) };
    formulas[cells.avg] = { expr: div(cells.attend, cells.count), decimals: 1 };
    return { id: `${prefix}${i}`, label, cells };
  });
}
const meetLeftRows = meetingRows(MEET_LEFT, "ml");
const meetRightRows = meetingRows(MEET_RIGHT, "mr");

// ───────────── ৪. কেন্দ্রীয় প্রশিক্ষণ ─────────────
const TRAIN_LEFT: [string, number][] = [
  ["শিক্ষাশিবির", 361], ["সদস্য (দশ দিন)", 368], ["সদস্য (পাঁচ দিন)", 375], ["সদস্য (তিন দিন)", 382],
  ["সদস্য (আঞ্চলিক)", 389], ["শাখা দায়িত্বশীল (কেন্দ্র)", 396], ["শাখা দায়িত্বশীল (আঞ্চলিক)", 403],
  ["সদস্য প্রার্থী (আঞ্চলিক)", 410], ["বিভাগীয় দায়িত্বশীল", 417], ["বিভাগীয় দায়িত্বশীল (অঞ্চল)", 424],
  ["বিশ্ববিদ্যালয় দায়িত্বশীল", 431], ["বিজ্ঞান ও প্রযুক্তি বিশ্বঃ", 438],
];
const TRAIN_RIGHT_LABELS = [
  "কলেজ দায়িত্বশীল", "স্কুল দায়িত্বশীল", "মাদরাসা দায়িত্বশীল", "মেডিকেল কলেজ দায়িত্বশীল", "শিক্ষা বৈঠক",
  "আঞ্চলিক দায়িত্বশীল শিক্ষা", "আঞ্চলিক সদস্য শিক্ষা বৈঠক", "কর্মশালা", "ছাত্রসংসদ প্রতিনিধি",
  "বিভাগীয় কর্মশালা", "বিভাগীয় কর্মশালা (অঞ্চল)",
];
const trainLeftRows: GridRow[] = TRAIN_LEFT.map(([label, base], i) => {
  const cells = { count: key(base + 1), attend: key(base + 2), avg: key(base + 3) };
  // টেমপ্লেটে এই কলামের শিরোনাম ফাঁকা; ডানের ছকের মতো (সংখ্যা, অংশগ্রহণকারী, গড়) ধরা হয়েছে
  formulas[cells.avg] = { expr: div(cells.attend, cells.count), decimals: 1 };
  return { id: `tl${i}`, label, cells };
});
const trainRightRows: GridRow[] = TRAIN_LEFT.map(([, base], i) => ({
  id: `tr${i}`,
  label: TRAIN_RIGHT_LABELS[i] ?? BLANK_LABEL,
  ...(TRAIN_RIGHT_LABELS[i] ? {} : { labelKey: key(base + 4) }),
  cells: { count: key(base + 5), attend: key(base + 6) },
}));

const blocks: GridBlock[] = [
  {
    id: "admin", title: "প্রশাসনিক বিবরণ", columns: aColumns, rows: aRows,
    note: "\"নেই\" স্বয়ংক্রিয় (মোট সংখ্যা − সংগঠন আছে এমন)। প্রথম দুই সারির নাম নিজে লিখতে পারবেন।",
  },
  {
    id: "org", title: "সাংগঠনিক বিবরণ", columns: bColumns, rows: bRows,
    note: "প্রাতিষ্ঠানিক ও আবাসিকের বর্তমান সংখ্যা = পূর্ব + বৃদ্ধি − ঘাটতি।",
  },
  { id: "meetingsA", title: "সভাসমূহ (১)", columns: MEET_COLUMNS, rows: meetLeftRows },
  { id: "meetingsB", title: "সভাসমূহ (২)", columns: MEET_COLUMNS, rows: meetRightRows },
  {
    id: "trainingA", title: "কেন্দ্রীয় প্রশিক্ষণ (১)",
    columns: [{ id: "count", label: "সংখ্যা" }, { id: "attend", label: "অংশগ্রহণকারী" }, { id: "avg", label: "গড়" }],
    rows: trainLeftRows,
  },
  {
    id: "trainingB", title: "কেন্দ্রীয় প্রশিক্ষণ (২)",
    columns: [{ id: "count", label: "সংখ্যা" }, { id: "attend", label: "অংশগ্রহণকারী" }],
    rows: trainRightRows,
  },
];

export const page2: SectionDef = {
  id: "p2", page: 2, title: "প্রশাসনিক, সংগঠন ও সভা", blocks, formulas, carry, first, last,
};