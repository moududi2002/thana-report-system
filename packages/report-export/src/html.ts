// packages/report-export/src/html.ts
//
// আপনার মূল index.html-এর কাঠামো, স্টাইল ও মাপ অক্ষুণ্ণ রেখে শুধু ঘরের লেখা বদলানো হয়।
// কর্মী তালিকা, সফর ও অতিরিক্ত ব্যয় বেশি হলে একই নকশায় পরের পাতা যোগ হয়।
import type { RegistryCell } from "@repo/contracts";
import { loadRegistry } from "@repo/report-template";
import { parse, type HTMLElement } from "node-html-parser";
import { cssWithEmbeddedFonts, getTemplate } from "./template";
import {
  calendarYearLabel,
  escapeHtml,
  farewellLabel,
  inputText,
  linesOf,
  metaValue,
  monthLabel,
  toBn,
  typeWord,
  unitWithShakha,
} from "./texts";
import type { ExportData } from "./types";

/** প্রতি পাতায় সারির সংখ্যা */
export const STAFF_ROWS_PER_PAGE = 28;
export const TRIP_ROWS_PER_PAGE = 12;
export const EXPENSE_ROWS_PER_PAGE = 30;

/** export-এর জন্য বাড়তি CSS: নতুন সারিতে লেখা ভাঙতে পারে */
const EXTRA_CSS = `
table.report td[data-dyn]{white-space:normal;word-break:normal;line-height:1.1}
table.report td .fx{max-height:21pt;overflow:hidden}
.cv-t.cv-t5{color:#404040}
`;

const esc = escapeHtml;

function cellIndex(root: HTMLElement): Map<string, HTMLElement> {
  const map = new Map<string, HTMLElement>();
  for (const el of root.querySelectorAll("[data-k]")) {
    const p = el.getAttribute("data-p");
    const k = el.getAttribute("data-k");
    if (p !== undefined && k !== undefined) map.set(`${p}:${k}`, el);
  }
  return map;
}

/** একটি ঘরে লেখা বসানো; লম্বা হলে ছাপার আগে ফন্ট ছোট করার জন্য চিহ্ন */
function fill(el: HTMLElement, html: string) {
  el.set_content(html);
  el.setAttribute("data-fill", "1");
}

/** নতুন সারির ঘর: টেমপ্লেটের ঘরের class ও style রেখে, data-k বাদ (দ্বিগুণ কী এড়াতে) */
function cloneCell(tpl: HTMLElement, html: string): string {
  const cls = tpl.getAttribute("class") ?? "";
  const style = tpl.getAttribute("style") ?? "";
  const span = tpl.getAttribute("colspan") ? ` colspan="${tpl.getAttribute("colspan")}"` : "";
  // .fx: সারির উচ্চতা স্থির রাখতে ভেতরের বাক্স; না ধরলে ছাপার আগে ফন্ট ছোট হয়
  return `<td${span} class="${cls}" style="${style}" data-fill="1" data-dyn="1"><div class="fx">${html}</div></td>`;
}

function chunk<T>(list: T[], size: number): T[][] {
  if (list.length === 0) return [[]];
  const out: T[][] = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
}

/** পাতার একটি কপি (id বদলে) */
function cloneSection(section: HTMLElement, id: string): HTMLElement {
  const copy = parse(section.outerHTML).querySelector("section")!;
  copy.setAttribute("id", id);
  for (const el of copy.querySelectorAll("[data-k]")) el.removeAttribute("data-k");
  return copy;
}

function insertAfter(ref: HTMLElement, nodes: HTMLElement[]) {
  if (nodes.length) ref.insertAdjacentHTML("afterend", nodes.map((n) => n.outerHTML).join("\n"));
}

/* ───────────── পেজ ৭: কর্মী তালিকা ───────────── */
function buildStaff(root: HTMLElement, d: ExportData) {
  const section = root.querySelector("#page7");
  if (!section) return;
  const pages = chunk(d.staffEntries, STAFF_ROWS_PER_PAGE);
  const make = (sec: HTMLElement, rows: ExportData["staffEntries"], offset: number) => {
    const table = sec.querySelectorAll("table.p7").find((t) => !t.classList.contains("p7t"))!;
    const trs = table.querySelectorAll("tr");
    const tplRow = trs[2]!;
    const tplCells = tplRow.querySelectorAll("td");
    for (const tr of trs.slice(2)) tr.remove();
    const html = rows
      .map((s, i) => {
        const vals = [
          toBn(offset + i + 1),
          esc(s.name),
          toBn(s.thanaCode),
          esc(s.instCategory),
          esc(s.instSubCategory),
          esc(toBn(s.classYear)),
          esc(s.subject),
          esc(s.responsibility),
          toBn(esc(s.workerSince)),
          esc(s.sector),
          esc(s.subSector),
          esc(s.bloodGroup),
          esc(s.district),
          esc(s.upazila),
        ];
        return `<tr style="height:24pt">${tplCells.map((c, j) => cloneCell(c, vals[j] ?? "")).join("")}</tr>`;
      })
      .join("\n");
    const lastTr = table.querySelectorAll("tr").at(-1)!;
    lastTr.insertAdjacentHTML("afterend", html);
  };

  const copies = pages.slice(1).map((_, i) => cloneSection(section, `page7-${i + 2}`));
  make(section, pages[0]!, 0);
  copies.forEach((c, i) => make(c, pages[i + 1]!, (i + 1) * STAFF_ROWS_PER_PAGE));
  insertAfter(section, copies);
}

/* ───────────── পেজ ৮: সফর ───────────── */
function buildTrips(root: HTMLElement, d: ExportData) {
  const section = root.querySelector("#page8");
  if (!section) return;
  const pages = chunk(d.tripEntries, TRIP_ROWS_PER_PAGE);
  const make = (sec: HTMLElement, rows: ExportData["tripEntries"]) => {
    const table = sec.querySelectorAll("table.p8").find((t) => !t.classList.contains("p8h"))!;
    const dataRows = table.querySelectorAll("tr").slice(1);
    dataRows.forEach((tr, i) => {
      const t = rows[i];
      const tds = tr.querySelectorAll("td");
      const vals = t ? [esc(t.role), esc(t.purpose), toBn(t.days), toBn(t.times)] : ["", "", "", ""];
      tds.forEach((td, j) => {
        fill(td, vals[j] ?? "");
        if (j < 2) td.setAttribute("data-dyn", "1");
      });
    });
  };
  const copies = pages.slice(1).map((_, i) => cloneSection(section, `page8-${i + 2}`));
  make(section, pages[0]!);
  copies.forEach((c, i) => make(c, pages[i + 1]!));
  insertAfter(section, copies);
}

/* ───────────── পেজ ৬: অতিরিক্ত ব্যয় (থাকলে পরের পাতায়) ───────────── */
function buildExtraExpenses(root: HTMLElement, d: ExportData, meta: string) {
  const items = d.expenseItems.filter((i) => i.label.trim() || i.amount);
  const section = root.querySelector("#page6");
  if (!section || items.length === 0) return;
  const total = items.reduce((s, i) => s + (Number(i.amount) || 0), 0);
  const pages = chunk(items, EXPENSE_ROWS_PER_PAGE);
  const cell = (cls: string, html: string, style = "") =>
    `<td class="${cls} f-sh" style="border-width:.84pt;--n:9.5pt;--r:11.2pt;${style}" data-fill="1">${html}</td>`;
  const sections = pages.map((rows, pi) => {
    const isLast = pi === pages.length - 1;
    const body = rows
      .map((it, i) => `<tr style="height:19.8pt">${cell("", toBn(pi * EXPENSE_ROWS_PER_PAGE + i + 1))}${cell("lf", esc(it.label))}${cell("", toBn(it.amount))}</tr>`)
      .join("");
    const foot = isLast
      ? `<tr style="height:24pt">${cell("b", "")}${cell("b lf", "মোট অতিরিক্ত ব্যয়")}${cell("b", toBn(total))}</tr>`
      : "";
    return `<section class="page" id="page6x-${pi + 1}">
<table class="report p6 p6h" style="width:536pt;left:29.66pt;top:18pt"><colgroup><col style="width:536pt"></colgroup>
<tr style="height:32pt"><td class="b yl f-sh" style="--n:12pt;--r:14pt">অর্থনৈতিক প্রতিবেদন: অতিরিক্ত ব্যয়${pages.length > 1 ? ` (${toBn(pi + 1)})` : ""}</td></tr>
<tr style="height:34pt"><td class="b lf f-sh" style="--n:10pt;--r:11.5pt">${meta}</td></tr></table>
<table class="report p6" style="width:400pt;left:97.66pt;top:84pt"><colgroup><col style="width:40pt"><col style="width:260pt"><col style="width:100pt"></colgroup>
<tr style="height:22pt">${cell("b hd", "ক্রম")}${cell("b hd", "ব্যয়ের খাত")}${cell("b hd", "পরিমাণ")}</tr>
${body}${foot}</table>
</section>`;
  });
  section.insertAdjacentHTML("afterend", sections.join("\n"));
}

/* ───────────── পেজ ৯: তালিকা ───────────── */
const LIST_TITLES: Record<string, string> = { "9:9": "সমস্যা সমূহঃ", "9:10": "সম্ভবনা সমূহঃ", "9:11": "করনীয় সমূহঃ" };

function listHtml(key: string, text: string): string {
  const items = linesOf(text);
  if (key === "9:11") {
    return [
      `<div><b>${LIST_TITLES[key]}</b></div>`,
      ...items.map((t, i) => `<div><u>${toBn(i + 1)}।</u> ${esc(t)}</div>`),
    ].join("\n");
  }
  return [`<b><u>${LIST_TITLES[key]}</u></b>`, ...items.map((t, i) => `<u>${toBn(i + 1)}।</u> ${esc(t)}`)].join("<br>\n");
}

/** একটি রিপোর্টের পূর্ণ HTML (ফন্ট ও CSS ভেতরে বসানো) */
export function buildHtml(d: ExportData): string {
  const { html } = getTemplate();
  const root = parse(html, { comment: true });
  const registry = loadRegistry();
  const cells = cellIndex(root);

  // ── input ও meta ঘর
  for (const list of Object.values(registry.pages)) {
    for (const c of list as RegistryCell[]) {
      const el = cells.get(c.key);
      if (!el) continue;
      if (c.kind === "meta") {
        const v = esc(metaValue(c, d));
        if (el.innerHTML.includes("<b>") && c.prefix) fill(el, `<b>${esc(c.prefix.trim())}</b> ${v}`);
        else fill(el, `${esc(c.prefix ?? "")}${v}`);
      } else if (c.kind === "input") {
        if (c.valueType === "longtext") fill(el, listHtml(c.key, d.values[c.key] ?? ""));
        else fill(el, esc(inputText(c, d)));
      }
    }
  }

  // ── পেজ ১-এর শিরোনাম
  const title = cells.get("1:1");
  if (title) title.set_content(`${typeWord(d)} রিপোর্ট`);

  // ── পেজ ৬-এর মন্তব্য সারি (নমুনার লেখা নয়, রিপোর্টের নিজের মন্তব্য)
  const note = cells.get("6:148");
  if (note) {
    fill(note, esc(`মন্তব্য : ${d.values["6:148"] ?? ""}`.trim()));
    note.setAttribute("data-dyn", "1");
  }

  // ── পেজ ৯-এর অনুচ্ছেদে মাস ও শাখার নাম
  const fw = farewellLabel(d);
  const l6 = cells.get("9:6");
  if (l6) l6.set_content(l6.innerHTML.replace("ফেব্রুয়ারি", esc(fw.name)));
  const l7 = cells.get("9:7");
  if (l7 && fw.multi) l7.set_content(l7.innerHTML.replace("মাসটি।", "মাসগুলো।"));
  const l12 = cells.get("9:12");
  if (l12) {
    l12.set_content(l12.innerHTML.replace("প্রাইম ইনস্টিটিউট শাখা", esc(unitWithShakha(d.unitName))));
    l12.setAttribute("data-fill", "1");
  }

  // ── প্রচ্ছদ
  const cover = (cls: string, text: string) => {
    const el = root.querySelector(`.${cls}`);
    if (!el) return;
    el.setAttribute("data-orig", el.text);
    el.set_content(esc(text));
    el.setAttribute("data-center", "1");
  };
  cover("cv-t1", unitWithShakha(d.unitName));
  cover("cv-t2", `${typeWord(d)} রিপোর্ট ${toBn(d.sessionLabel)}`);
  cover("cv-t3", `${d.periodType === "MONTHLY" ? "মাসঃ" : "মাসঃ "}${monthLabel(d)}`);
  cover("cv-t4", `সালঃ ${calendarYearLabel(d)} ইং`);
  if (d.thanaCount) {
    const t2 = root.querySelector(".cv-t2");
    t2?.insertAdjacentHTML(
      "afterend",
      `<div class="cv-t cv-t5" data-center-with="cv-t2" style="left:219pt;top:214pt;--n:16pt;--r:18pt;font-weight:400">থানা সংখ্যা: ${toBn(d.thanaCount.total)} (রিপোর্ট জমা: ${toBn(d.thanaCount.included)})</div>`,
    );
  }

  // ── ডাইনামিক পাতা
  const metaLine = `শাখার নাম : ${esc(d.unitName)} &nbsp;&nbsp; মাসঃ ${esc(monthLabel(d))} &nbsp;&nbsp; সেশন : ${toBn(d.sessionLabel)}`;
  buildExtraExpenses(root, d, metaLine);
  buildStaff(root, d);
  buildTrips(root, d);

  // ── স্টাইলশিট ভেতরে, script.js বাদ
  root.querySelector('link[rel="stylesheet"]')?.replaceWith(`<style>${cssWithEmbeddedFonts()}${EXTRA_CSS}</style>`);
  root.querySelector('script[src="script.js"]')?.remove();
  const t = root.querySelector("title");
  if (t) t.set_content(esc(`${typeWord(d)} রিপোর্ট – ${d.unitName} – ${monthLabel(d)} ${toBn(d.year)}`));

  return root.toString();
}
