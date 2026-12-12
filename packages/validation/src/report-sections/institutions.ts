// packages/validation/src/report-sections/institutions.ts
import { add, max0, sub, type CarryRule, type Formulas, type Ref } from "../report-calc";
import { keyOf } from "./helpers";
import type { GridBlock, GridColumn, GridRow, SectionDef } from "./types";

/** পেজ ৪ ও ৫-এর একই কাঠামোর প্রশস্ত টেবিল: প্রতি সারি = একটি প্রতিষ্ঠানের ধরন, ৩৪টি ঘর */

type ColId =
  | "instPrev" | "instCur" | "instInc" | "instDec"
  | "orgPrev" | "orgCur" | "orgNone" | "orgInc" | "orgDec"
  | "kThana" | "kWard" | "kSub"
  | "supPrev" | "supCur" | "supInc" | "supDec"
  | "subPrev" | "subCur" | "subInc" | "subDec"
  | "workerPrev" | "workerCur" | "sathiPrev" | "sathiCur" | "memberPrev" | "memberCur"
  | "totalPrev" | "totalCur"
  | "supporters" | "otherWorkers" | "girlsTotal" | "girlSupporters" | "nonMuslim" | "studentsTotal";

interface Col { id: ColId; col: number; label: string; group?: string; block: string }

const G_INST = "প্রতিষ্ঠান";
const G_ORG = "সংগঠন (যে সকল প্রতিষ্ঠানে কমপক্ষে একটি উপশাখা আছে)";
const G_KIND = "কোন মানের সংগঠন";
const G_SUP = "সমর্থক সংগঠন (সংগঠন নেই এমন প্রতিষ্ঠানের কয়টিতে ন্যূনতম একটি সমর্থক সংগঠন আছে?)";
const G_SUB = "মোট উপশাখা সংখ্যা";
const PREV = "পূর্ব সংখ্যা";

/** col = template-এর গ্রিড কলাম (৩–৩৬) */
const COLS: Col[] = [
  { id: "instPrev", col: 3, label: PREV, group: G_INST, block: "org" },
  { id: "instCur", col: 4, label: "সংখ্যা", group: G_INST, block: "org" },
  { id: "instInc", col: 5, label: "বৃদ্ধি", group: G_INST, block: "org" },
  { id: "instDec", col: 6, label: "ঘাটতি", group: G_INST, block: "org" },
  { id: "orgPrev", col: 7, label: PREV, group: G_ORG, block: "org" },
  { id: "orgCur", col: 8, label: "সংখ্যা", group: G_ORG, block: "org" },
  { id: "orgNone", col: 9, label: "নেই", group: G_ORG, block: "org" },
  { id: "orgInc", col: 10, label: "বৃদ্ধি", group: G_ORG, block: "org" },
  { id: "orgDec", col: 11, label: "ঘাটতি", group: G_ORG, block: "org" },
  { id: "kThana", col: 12, label: "থানা", group: G_KIND, block: "org" },
  { id: "kWard", col: 13, label: "ওয়ার্ড", group: G_KIND, block: "org" },
  { id: "kSub", col: 14, label: "উপশাখা", group: G_KIND, block: "org" },
  { id: "supPrev", col: 15, label: PREV, group: G_SUP, block: "sub" },
  { id: "supCur", col: 16, label: "সংখ্যা", group: G_SUP, block: "sub" },
  { id: "supInc", col: 17, label: "বৃদ্ধি", group: G_SUP, block: "sub" },
  { id: "supDec", col: 18, label: "ঘাটতি", group: G_SUP, block: "sub" },
  { id: "subPrev", col: 19, label: PREV, group: G_SUB, block: "sub" },
  { id: "subCur", col: 20, label: "সংখ্যা", group: G_SUB, block: "sub" },
  { id: "subInc", col: 21, label: "বৃদ্ধি", group: G_SUB, block: "sub" },
  { id: "subDec", col: 22, label: "ঘাটতি", group: G_SUB, block: "sub" },
  { id: "workerPrev", col: 23, label: PREV, group: "কর্মী", block: "people" },
  { id: "workerCur", col: 24, label: "বর্তমান", group: "কর্মী", block: "people" },
  { id: "sathiPrev", col: 25, label: PREV, group: "সাথী", block: "people" },
  { id: "sathiCur", col: 26, label: "বর্তমান", group: "সাথী", block: "people" },
  { id: "memberPrev", col: 27, label: PREV, group: "সদস্য", block: "people" },
  { id: "memberCur", col: 28, label: "বর্তমান", group: "সদস্য", block: "people" },
  { id: "totalPrev", col: 29, label: PREV, group: "মোট", block: "people" },
  { id: "totalCur", col: 30, label: "বর্তমান", group: "মোট", block: "people" },
  { id: "supporters", col: 31, label: "সমর্থক", block: "students" },
  { id: "otherWorkers", col: 32, label: "অন্যান্য ছাত্র সংগঠনের কর্মী", block: "students" },
  { id: "girlsTotal", col: 33, label: "মোট ছাত্রী সংখ্যা", block: "students" },
  { id: "girlSupporters", col: 34, label: "ছাত্রী সমর্থক", block: "students" },
  { id: "nonMuslim", col: 35, label: "অমুসলিম ছাত্র ছাত্রী", block: "students" },
  { id: "studentsTotal", col: 36, label: "মোট ছাত্র-ছাত্রী সংখ্যা", block: "students" },
];

const BLOCKS: { id: string; title: string; note?: string }[] = [
  {
    id: "org",
    title: "প্রতিষ্ঠান ও সংগঠন",
    note: "বর্তমান সংখ্যা = পূর্ব + বৃদ্ধি − ঘাটতি; \"নেই\" = প্রতিষ্ঠান সংখ্যা − সংগঠন আছে এমন।",
  },
  { id: "sub", title: "সমর্থক সংগঠন ও উপশাখা" },
  { id: "people", title: "প্রতিষ্ঠানে অধ্যয়নরত জনশক্তি", note: "মোট = কর্মী + সাথী + সদস্য (স্বয়ংক্রিয়)।" },
  { id: "students", title: "শাখার অধীনস্থ উক্ত শিক্ষা প্রতিষ্ঠানে অধ্যয়নরত" },
];

export interface InstitutionOptions {
  id: string;
  page: number;
  title: string;
  /** [লেবেল, প্রথম ডেটা-ঘরের (৩ নং কলাম) k] */
  rows: [string, number][];
  /** মোট সারি: প্রতি কলামে উপরের সারিগুলোর যোগফল */
  totalRow: [string, number];
  /** "প্রথম পাতা থেকে" সারি: অন্য পাতার মোট সারির ঘর থেকে হুবহু নেয়; মোটে যোগ হয় */
  carriedRow?: { label: string; first: number; from: (col: number) => Ref };
  /** নমুনায় মেলে না এমন ঘর */
  sampleNotes?: Record<Ref, string>;
}

const TOTAL_NOTE =
  "নমুনা ফাইলে এই সারির সংখ্যা উপরের সারিগুলোর যোগফলের সাথে মেলে না; গাণিতিক যোগফলই ধরা হয়েছে";

export function buildInstitutionSection(o: InstitutionOptions): SectionDef {
  const key = keyOf(o.page);
  const formulas: Formulas = {};
  const carry: CarryRule[] = [];
  const first: Ref[] = [];
  const last: Ref[] = [];
  const sampleNotes: Record<Ref, string> = { ...(o.sampleNotes ?? {}) };

  const cellsOfRow = (firstK: number): Record<ColId, Ref> =>
    Object.fromEntries(COLS.map((c) => [c.id, key(firstK + c.col - 3)])) as Record<ColId, Ref>;

  // ডেটা সারির সূত্র
  const rows: GridRow[] = o.rows.map(([label, k], i) => {
    const c = cellsOfRow(k);
    formulas[c.instCur] = { expr: sub(add(c.instPrev, c.instInc), c.instDec) };
    formulas[c.orgCur] = { expr: sub(add(c.orgPrev, c.orgInc), c.orgDec) };
    formulas[c.supCur] = { expr: sub(add(c.supPrev, c.supInc), c.supDec) };
    formulas[c.subCur] = { expr: sub(add(c.subPrev, c.subInc), c.subDec) };
    // "নেই" = প্রতিষ্ঠান সংখ্যা − সংগঠন আছে এমন প্রতিষ্ঠান সংখ্যা
    formulas[c.orgNone] = { expr: max0(sub(c.instCur, c.orgCur)) };
    formulas[c.totalPrev] = { expr: add(c.workerPrev, c.sathiPrev, c.memberPrev) };
    formulas[c.totalCur] = { expr: add(c.workerCur, c.sathiCur, c.memberCur) };
    for (const [p, q] of [
      ["instPrev", "instCur"], ["orgPrev", "orgCur"], ["supPrev", "supCur"], ["subPrev", "subCur"],
      ["workerPrev", "workerCur"], ["sathiPrev", "sathiCur"], ["memberPrev", "memberCur"],
    ] as [ColId, ColId][]) {
      carry.push({ from: c[q], to: c[p] });
      first.push(c[p]);
    }
    last.push(
      c.kThana, c.kWard, c.kSub, c.supporters, c.otherWorkers,
      c.girlsTotal, c.girlSupporters, c.nonMuslim, c.studentsTotal,
    );
    return { id: `r${i}`, label, cells: c };
  });

  // "প্রথম পাতা থেকে" সারি
  let carried: GridRow | undefined;
  if (o.carriedRow) {
    const c = cellsOfRow(o.carriedRow.first);
    for (const col of COLS) {
      formulas[c[col.id]] = { expr: o.carriedRow.from(col.col) };
      sampleNotes[c[col.id]] = TOTAL_NOTE;
    }
    carried = { id: "carried", label: o.carriedRow.label, cells: c };
  }

  // মোট সারি
  const t = cellsOfRow(o.totalRow[1]);
  for (const col of COLS) {
    const parts = rows.map((r) => r.cells[col.id]!);
    if (carried) parts.unshift(carried.cells[col.id]!);
    formulas[t[col.id]] = { expr: add(...parts) };
    sampleNotes[t[col.id]] = TOTAL_NOTE;
  }
  const total: GridRow = { id: "total", label: o.totalRow[0], cells: t };

  const blocks: GridBlock[] = BLOCKS.map((b) => {
    const columns: GridColumn[] = COLS.filter((c) => c.block === b.id).map((c) => ({
      id: c.id,
      label: c.label,
      ...(c.group ? { group: c.group } : {}),
    }));
    const pick = (r: GridRow): GridRow => ({
      ...r,
      cells: Object.fromEntries(columns.map((col) => [col.id, r.cells[col.id]!])),
    });
    return {
      id: b.id,
      title: b.title,
      ...(b.note ? { note: b.note } : {}),
      columns,
      rows: [...(carried ? [pick(carried)] : []), ...rows.map(pick), pick(total)],
    };
  });

  return { id: o.id, page: o.page, title: o.title, blocks, formulas, carry, first, last, sampleNotes };
}