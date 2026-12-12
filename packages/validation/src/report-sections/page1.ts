// packages/validation/src/report-sections/page1.ts
import { add, max0, pct, sub, type CarryRule, type Formulas, type Ref } from "../report-calc";
import type { GridBlock, GridColumn, GridRow, SectionDef } from "./types";

const key = (k: number): Ref => `1:${k}`;

/** base-এর সাথে offset যোগ করে কলাম-আইডি → কী মানচিত্র */
function cellsOf(base: number, offsets: Record<string, number>): Record<string, Ref> {
  return Object.fromEntries(Object.entries(offsets).map(([id, off]) => [id, key(base + off)]));
}

const formulas: Formulas = {};
const carry: CarryRule[] = [];
const first: Ref[] = [];
const last: Ref[] = [];

// ───────────── ১. জনশক্তি ─────────────
const MP_OFFSETS = {
  prev: 1, cur: 2, incTotal: 3, incUpgrade: 4, incArrival: 5, target: 6, rate: 7,
  decTotal: 8, decUpgrade: 9, decEnd: 10, decTransfer: 11, decCancel: 12, decJob: 13,
  decDeath: 14, decMartyr: 15, pending: 16,
} as const;

const mpColumns: GridColumn[] = [
  { id: "prev", label: "পূর্বের সংখ্যা" },
  { id: "cur", label: "বর্তমান সংখ্যা" },
  { id: "incTotal", label: "সংখ্যা", group: "বৃদ্ধি" },
  { id: "incUpgrade", label: "মানউন্নয়ন", group: "বৃদ্ধি" },
  { id: "incArrival", label: "আগমন", group: "বৃদ্ধি" },
  { id: "target", label: "টার্গেট" },
  { id: "rate", label: "বাস্তবায়ন হার %" },
  { id: "decTotal", label: "সংখ্যা", group: "ঘাটতি" },
  { id: "decUpgrade", label: "মানউন্নয়ন", group: "ঘাটতি" },
  { id: "decEnd", label: "ছাত্রত্ব শেষ", group: "ঘাটতি" },
  { id: "decTransfer", label: "স্থানান্তর", group: "ঘাটতি" },
  { id: "decCancel", label: "বাতিল", group: "ঘাটতি" },
  { id: "decJob", label: "চাকুরী", group: "ঘাটতি" },
  { id: "decDeath", label: "ইন্তেকাল", group: "ঘাটতি" },
  { id: "decMartyr", label: "শাহাদাত", group: "ঘাটতি" },
  { id: "pending", label: "মুলতবী" },
];

const MP_ROWS = [
  { id: "member", label: "সদস্য", base: 28 },
  { id: "memberCand", label: "সদস্য প্রার্থী", base: 45 },
  { id: "sathi", label: "সাথী", base: 62 },
  { id: "sathiCand", label: "সাথী প্রার্থী", base: 79 },
  { id: "worker", label: "কর্মী", base: 96 },
];
const MP_TOTAL_BASE = 113;
/** নমুনা সংখ্যা অনুযায়ী মোট-সারিতে প্রার্থী বাদ: সদস্য + সাথী + কর্মী */
const MP_TOTAL_SOURCES = ["member", "sathi", "worker"];

const mpRows: GridRow[] = MP_ROWS.map((r) => ({ id: r.id, label: r.label, cells: cellsOf(r.base, MP_OFFSETS) }));
mpRows.push({ id: "total", label: "মোট", cells: cellsOf(MP_TOTAL_BASE, MP_OFFSETS) });

for (const r of MP_ROWS) {
  const c = cellsOf(r.base, MP_OFFSETS);
  formulas[c.cur!] = { expr: sub(add(c.prev!, c.incTotal!), c.decTotal!) };
  formulas[c.incTotal!] = { expr: add(c.incUpgrade!, c.incArrival!) };
  formulas[c.decTotal!] = {
    expr: add(c.decUpgrade!, c.decEnd!, c.decTransfer!, c.decCancel!, c.decJob!, c.decDeath!, c.decMartyr!),
  };
  formulas[c.rate!] = { expr: pct(c.cur!, c.target!) };
  carry.push({ from: c.cur!, to: c.prev! });
  first.push(c.prev!);
  last.push(c.target!, c.pending!);
}
{
  const t = cellsOf(MP_TOTAL_BASE, MP_OFFSETS);
  const src = MP_ROWS.filter((r) => MP_TOTAL_SOURCES.includes(r.id)).map((r) => cellsOf(r.base, MP_OFFSETS));
  for (const col of Object.keys(MP_OFFSETS) as (keyof typeof MP_OFFSETS)[]) {
    if (col === "rate") continue;
    formulas[t[col]!] = { expr: add(...src.map((s) => s[col]!)) };
  }
  formulas[t.rate!] = { expr: pct(t.cur!, t.target!) };
}

// ───────────── ২. দাওয়াত ─────────────
const DW_OFFSETS = {
  prev: 1, cur: 2, incTotal: 3, personal: 4, group: 5, general: 6, school: 7, madrasa: 8,
  college: 9, pokkho: 10, rate: 11, target: 12, short: 13,
} as const;

const dwColumns: GridColumn[] = [
  { id: "prev", label: "পূর্বের সংখ্যা" },
  { id: "cur", label: "বর্তমান সংখ্যা" },
  { id: "incTotal", label: "মোট বৃদ্ধি", group: "বৃদ্ধি" },
  { id: "personal", label: "ব্যক্তিগত দাওয়াত", group: "বৃদ্ধি" },
  { id: "group", label: "গ্রুপ দাওয়াত", group: "বৃদ্ধি" },
  { id: "general", label: "সাধারণ দাওয়াতি দশক", group: "বৃদ্ধি" },
  { id: "school", label: "স্কুল দাওয়াতী দশক", group: "বৃদ্ধি" },
  { id: "madrasa", label: "মাদরাসা দাওয়াতী দশক", group: "বৃদ্ধি" },
  { id: "college", label: "কলেজ দাওয়াতী সপ্তাহ", group: "বৃদ্ধি" },
  { id: "pokkho", label: "দাওয়াতী পক্ষ/দশক", group: "বৃদ্ধি" },
  { id: "rate", label: "বাস্তবায়ন হার" },
  { id: "target", label: "টার্গেট" },
  { id: "short", label: "ঘাটতি" },
];
const DW_ROWS = [
  { id: "supporter", label: "সমর্থক", base: 145 },
  { id: "friend", label: "বন্ধু", base: 159 },
  { id: "nmSupporter", label: "অমুসলিম সমর্থক", base: 173 },
  { id: "nmFriend", label: "অমুসলিম বন্ধু", base: 187 },
  { id: "wellwisher", label: "শুভাকাঙ্ক্ষী", base: 201 },
];
const dwRows: GridRow[] = DW_ROWS.map((r) => ({ id: r.id, label: r.label, cells: cellsOf(r.base, DW_OFFSETS) }));
for (const r of DW_ROWS) {
  const c = cellsOf(r.base, DW_OFFSETS);
  formulas[c.incTotal!] = {
    expr: add(c.personal!, c.group!, c.general!, c.school!, c.madrasa!, c.college!, c.pokkho!),
  };
  formulas[c.cur!] = { expr: add(c.prev!, c.incTotal!) };
  formulas[c.rate!] = { expr: pct(c.cur!, c.target!) };
  formulas[c.short!] = { expr: max0(sub(c.target!, c.cur!)) };
  carry.push({ from: c.cur!, to: c.prev! });
  first.push(c.prev!);
  last.push(c.target!);
}

// ───────────── ৩. আউটপুট ক্যাটাগরী থেকে মানোন্নয়ন ─────────────
const OUT_OFFSETS = {
  single: 1, jsc: 2, ssc: 3, hsc: 4, dept: 5, family: 6, secSci: 7, qawmi: 8, sci: 9,
  eng: 10, agri: 11, gsci: 12, biz: 13, human: 14,
} as const;
const GPA = "সর্বশেষ পরীক্ষায় GPA-5 প্রাপ্ত";
const UNI = "সরকারী বিশ্ববিদ্যালয়ে অধ্যয়নরত (বিভাগভিত্তিক)";
const outColumns: GridColumn[] = [
  { id: "single", label: "সিঙ্গেল ডিজিটধারী (১-৯)" },
  { id: "jsc", label: "JSC/JDC", group: GPA },
  { id: "ssc", label: "SSC/", group: GPA },
  { id: "hsc", label: "HSC/", group: GPA },
  { id: "dept", label: "ডিপার্টমেন্টে প্লেসধারী (১-৫)" },
  { id: "family", label: "প্রভাবশালী পরিবারের সন্তান" },
  { id: "secSci", label: "মাধ্যমিক ও উচ্চমাধ্যমিক বিজ্ঞানে" },
  { id: "qawmi", label: "কওমী মাদরাসায় অধ্যয়নরত" },
  { id: "sci", label: "বিজ্ঞান" },
  { id: "eng", label: "প্রকৌশল", group: UNI },
  { id: "agri", label: "কৃষিশিক্ষা", group: UNI },
  { id: "gsci", label: "সাধারণ বিজ্ঞান", group: UNI },
  { id: "biz", label: "ব্যবসায় শিক্ষা", group: UNI },
  { id: "human", label: "মানবিক", group: UNI },
];
const outRows: GridRow[] = [
  { id: "member", label: "সদস্য হয়েছেন", base: 231 },
  { id: "sathi", label: "সাথী হয়েছেন", base: 246 },
  { id: "worker", label: "কর্মী হয়েছেন", base: 261 },
  { id: "supporter", label: "সমর্থক হয়েছেন", base: 276 },
].map((r) => ({ id: r.id, label: r.label, cells: cellsOf(r.base, OUT_OFFSETS) }));

// ───────────── ৪. অতিরিক্ত দাওয়াত ─────────────
const XD_OFFSETS = { prev: 1, cur: 2, inc: 3, received: 4, friendInc: 5, supporterInc: 6 } as const;
const xdColumns: GridColumn[] = [
  { id: "prev", label: "পূর্বের সংখ্যা", group: "অংশগ্রহণকারী" },
  { id: "cur", label: "বর্তমান সংখ্যা", group: "অংশগ্রহণকারী" },
  { id: "inc", label: "বৃদ্ধি", group: "অংশগ্রহণকারী" },
  { id: "received", label: "দাওয়াত প্রাপ্ত" },
  { id: "friendInc", label: "বন্ধু বৃদ্ধি" },
  { id: "supporterInc", label: "সমর্থক বৃদ্ধি" },
];
const XD_ROWS: { id: string; label: string; base: number; friendFrom?: number; supporterFrom?: number }[] = [
  { id: "personal", label: "ব্যক্তিগত দাওয়াত", base: 301, friendFrom: 163, supporterFrom: 149 },
  { id: "group", label: "গ্রুপ দাওয়াতী কার্যক্রম", base: 308, friendFrom: 164, supporterFrom: 150 },
  { id: "mahram", label: "মুহরামাদের মাঝে", base: 317 },
  { id: "relative", label: "আত্মীয় ও প্রতিবেশী", base: 326 },
];
const xdRows: GridRow[] = XD_ROWS.map((r) => ({ id: r.id, label: r.label, cells: cellsOf(r.base, XD_OFFSETS) }));
for (const r of XD_ROWS) {
  const c = cellsOf(r.base, XD_OFFSETS);
  formulas[c.cur!] = { expr: add(c.prev!, c.inc!) };
  formulas[c.received!] = { expr: add(c.friendInc!, c.supporterInc!) };
  // দাওয়াত টেবিলের সংশ্লিষ্ট ঘর থেকে স্বয়ংক্রিয় (নমুনা সংখ্যায় মিলেছে)
  if (r.friendFrom) formulas[c.friendInc!] = { expr: key(r.friendFrom) };
  if (r.supporterFrom) formulas[c.supporterInc!] = { expr: key(r.supporterFrom) };
  carry.push({ from: c.cur!, to: c.prev! });
  first.push(c.prev!);
}
const xdExtraRows: GridRow[] = [
  { id: "dawatiGroup", label: "দাওয়াতী গ্রুপ", cells: { inc: key(316) } },
  { id: "mahramCount", label: "জনশক্তিদের মোট মুহররমা কতজন", cells: { inc: key(325) } },
  { id: "relativeCount", label: "জনশক্তিদের মোট আত্মীয় ও প্রতিবেশী কতজন", cells: { inc: key(334) } },
];

// ───────────── ৫. মসজিদভিত্তিক কাজ ─────────────
const mosqueColumns: GridColumn[] = [
  { id: "total", label: "মোট মসজিদ সংখ্যা" },
  { id: "active", label: "কাজ হয় কতটি মসজিদে" },
  { id: "growth", label: "কাজ বৃদ্ধি কতটিতে" },
  { id: "darse", label: "দারসে কুরআন" },
  { id: "hadith", label: "হাদীস পাঠ" },
  { id: "speech", label: "বক্তব্য" },
  { id: "other", label: "অন্যান্য" },
];
const mosqueRows: GridRow[] = [
  {
    id: "mosque",
    label: "মসজিদভিত্তিক কাজ",
    cells: { total: key(343), active: key(344), growth: key(345), darse: key(346), hadith: key(347), speech: key(348), other: key(349) },
  },
];
// অবস্থা-ঘর: ষাণ্মাসিক/বার্ষিকে শেষ মাসের মান (অনুমান; এখানেই বদলানো যাবে)
last.push(key(343), key(344), key(346), key(347), key(348), key(349));

// ───────────── ৬. দাওয়াতী উপকরণ ─────────────
const MATERIAL_LEFT = ["কুরআন", "হাদীস", "পরিচিতি", "সাহিত্য", "স্টীকার/কার্ড", "রুটিন", "ক্যালেন্ডার", "উপহার"];
const MATERIAL_RIGHT = ["কিশোরকণ্ঠ", "কিশোরপাতা", "মাসিক প্রেরণা", "YouthWave", "Perspective", "ব্যাপন", "ফুলকঁড়ি", "মাদ্রাসা দ্বি-মাসিক"];
const matLeftRows: GridRow[] = MATERIAL_LEFT.map((label, i) => ({
  id: `l${i}`,
  label,
  cells: { give: key(358 + 8 * i + 1), sell: key(358 + 8 * i + 2) },
}));
const matRightRows: GridRow[] = MATERIAL_RIGHT.map((label, i) => ({
  id: `r${i}`,
  label,
  cells: {
    count: key(358 + 8 * i + 4),
    sell: key(358 + 8 * i + 5),
    give: key(358 + 8 * i + 6),
    subs: key(358 + 8 * i + 7),
  },
}));

const blocks: GridBlock[] = [
  {
    id: "manpower", title: "জনশক্তি", columns: mpColumns, rows: mpRows,
    note: "বর্তমান সংখ্যা, বৃদ্ধি/ঘাটতির সংখ্যা ও মোট স্বয়ংক্রিয়। মোট সারিতে প্রার্থী ধরা হয় না।",
  },
  { id: "dawat", title: "দাওয়াত", columns: dwColumns, rows: dwRows },
  { id: "output", title: "আউটপুট ক্যাটাগরীভুক্তদের মধ্য থেকে মানোন্নয়ন", columns: outColumns, rows: outRows },
  { id: "extraDawat", title: "অতিরিক্ত দাওয়াত", columns: xdColumns, rows: xdRows },
  { id: "extraDawatMore", title: "অতিরিক্ত দাওয়াত: বৃদ্ধি", columns: [{ id: "inc", label: "বৃদ্ধি" }], rows: xdExtraRows },
  { id: "mosque", title: "মসজিদভিত্তিক কাজ", columns: mosqueColumns, rows: mosqueRows },
  { id: "materialsLeft", title: "দাওয়াতী উপকরণ", columns: [{ id: "give", label: "বিতরণ" }, { id: "sell", label: "বিক্রি" }], rows: matLeftRows },
  {
    id: "materialsRight", title: "দাওয়াতী উপকরণ (পত্র-পত্রিকা)",
    columns: [{ id: "count", label: "সংখ্যা" }, { id: "sell", label: "বিক্রয়" }, { id: "give", label: "বিতরণ" }, { id: "subs", label: "গ্রাহক বৃদ্ধি" }],
    rows: matRightRows,
  },
];

export const page1: SectionDef = {
  id: "p1", page: 1, title: "জনশক্তি ও দাওয়াত", blocks, formulas, carry, first, last,
};