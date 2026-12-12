// packages/report-export/src/xlsx.ts
//
// Excel: template-এর প্রতিটি ঘরের অবস্থান (pt), মাপ, মার্জ, বর্ডার, রং, ফন্ট ও ঘোরানো লেখা
// থেকে পাতাভিত্তিক শিট। লেখা আসে buildHtml()-এর তৈরি HTML থেকে, তাই PDF ও Excel-এ একই মান।
import ExcelJS from "exceljs";
import { parse, type HTMLElement } from "node-html-parser";
import { buildHtml } from "./html";
import { getTemplate, type TplBorderSide, type TplCell, type TplPage } from "./template";
import { toBn } from "./texts";
import type { ExportData } from "./types";

/** শিটে বসানোর জন্য একটি ঘর */
interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
  text: string;
  style: Record<string, string>;
  border?: { top: TplBorderSide; right: TplBorderSide; bottom: TplBorderSide; left: TplBorderSide };
  classes: string[];
  wrap?: boolean;
}

const PAGE_NAMES = ["প্রচ্ছদ", "পেজ ১", "পেজ ২", "পেজ ৩", "পেজ ৪", "পেজ ৫", "পেজ ৬", "পেজ ৭", "পেজ ৮", "পেজ ৯"];

/** HTML অংশ থেকে লেখা (<br> ও <div> = নতুন লাইন) */
function htmlToText(html: string): string {
  const withBreaks = html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/div>\s*<div[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, "");
  const decoded = parse(`<p>${withBreaks}</p>`).text;
  return decoded
    .split("\n")
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter((l, i, all) => l || (i > 0 && i < all.length - 1))
    .join("\n")
    .trim();
}

/** তৈরি HTML থেকে "পেজ:k" → লেখা */
function contentIndex(root: HTMLElement): Map<string, string> {
  const map = new Map<string, string>();
  for (const el of root.querySelectorAll("[data-k]")) {
    const p = el.getAttribute("data-p");
    const k = el.getAttribute("data-k");
    if (p !== undefined && k !== undefined) map.set(`${p}:${k}`, htmlToText(el.innerHTML));
  }
  return map;
}

const pxOfVar = (style: Record<string, string>, name: string) => {
  const v = style[name];
  return v ? parseFloat(v) : NaN;
};

function boxFromCell(c: TplCell, text: string, styles: Record<string, Record<string, string>>, borders: Record<string, Box["border"]>): Box {
  return {
    x: c.boxPt.x,
    y: c.boxPt.y,
    w: c.boxPt.width,
    h: c.boxPt.height,
    text,
    style: styles[c.styleRef] ?? {},
    border: borders[c.borderRef],
    classes: (c.attributes.class ?? "").split(/\s+/).filter(Boolean),
  };
}

/* ───────────── ঘর → Excel স্টাইল ───────────── */
const hex = (c: string | undefined): string | undefined => {
  if (!c) return undefined;
  if (c.startsWith("var(")) return "000000";
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(c.trim());
  if (!m) return undefined;
  const h = m[1]!;
  return (h.length === 3 ? h.split("").map((x) => x + x).join("") : h).toUpperCase();
};

function fontName(classes: string[], style: Record<string, string>): string {
  const ff = style["font-family"] ?? "";
  if (classes.includes("f-tn") || ff.includes("--font-tn")) return "Times New Roman";
  if (classes.includes("f-su") || ff.includes("--font-su")) return "SutonnyOMJ";
  if (classes.includes("f-ms") || ff.includes("--font-ms")) return "Microsoft Sans Serif";
  return "Shonar Bangla";
}

function borderOf(side: TplBorderSide | undefined): Partial<ExcelJS.Border> | undefined {
  if (!side || side.widthPt <= 0 || side.style === "none" || side.style === "hidden") return undefined;
  const style: ExcelJS.BorderStyle = side.widthPt < 1.2 ? "thin" : side.widthPt < 2 ? "medium" : "thick";
  return { style, color: { argb: `FF${hex(side.color) ?? "000000"}` } };
}

/* ───────────── পাতা → ঘরের তালিকা ───────────── */
function pageBoxes(page: TplPage, pageNo: number, d: ExportData, content: Map<string, string>): Box[] {
  const { tpl } = getTemplate();
  const styles = tpl.styles;
  const borders = tpl.borders as Record<string, Box["border"]>;
  const textOf = (c: TplCell) => content.get(`${c.attributes["data-p"]}:${c.attributes["data-k"]}`) ?? htmlToText(c.innerHTML);
  const boxes: Box[] = [];

  for (const t of page.tables) {
    const cls = t.attributes.class ?? "";
    const isStaff = pageNo === 7 && !cls.includes("p7t");
    const isTrips = pageNo === 8 && !cls.includes("p8h");

    if (isStaff) {
      // শিরোনামের দুই সারি, তারপর সব কর্মী (Excel-এ এক শিটে)
      const head = t.rows.filter((r) => r.row <= 2);
      for (const r of head) for (const c of r.cells) boxes.push(boxFromCell(c, textOf(c), styles, borders));
      const tplRow = t.rows.find((r) => r.row === 3)!;
      let y = tplRow.yPt;
      d.staffEntries.forEach((s, i) => {
        const vals = [
          toBn(i + 1), s.name, toBn(s.thanaCode), s.instCategory, s.instSubCategory, toBn(s.classYear),
          s.subject, s.responsibility, toBn(s.workerSince), s.sector, s.subSector, s.bloodGroup, s.district, s.upazila,
        ];
        for (const [j, c] of tplRow.cells.entries()) {
          boxes.push({ ...boxFromCell(c, vals[j] ?? "", styles, borders), y, h: 24, wrap: true });
        }
        y += 24;
      });
      continue;
    }

    if (isTrips) {
      const [head, ...data] = t.rows;
      for (const c of head!.cells) boxes.push(boxFromCell(c, textOf(c), styles, borders));
      const n = Math.max(data.length, d.tripEntries.length);
      let y = data[0]!.yPt;
      for (let i = 0; i < n; i++) {
        const r = data[Math.min(i, data.length - 1)]!;
        const e = d.tripEntries[i];
        const vals = e ? [e.role, e.purpose, toBn(e.days), toBn(e.times)] : ["", "", "", ""];
        for (const [j, c] of r.cells.entries()) {
          boxes.push({ ...boxFromCell(c, vals[j] ?? "", styles, borders), y, h: r.heightPt, wrap: true });
        }
        y += r.heightPt;
      }
      continue;
    }

    for (const r of t.rows) {
      for (const c of r.cells) {
        const b = boxFromCell(c, textOf(c), styles, borders);
        if (b.text.includes("\n") || (pageNo === 6 && c.attributes["data-k"] === "148")) b.wrap = true;
        boxes.push(b);
      }
    }
  }

  // সফর বেশি হলে নিচের স্বাক্ষর নিচে সরে
  if (pageNo === 8) {
    const tripTable = page.tables.find((t) => !(t.attributes.class ?? "").includes("p8h"))!;
    const extra = Math.max(0, d.tripEntries.length - (tripTable.rows.length - 1)) * (tripTable.rows.at(-1)?.heightPt ?? 0);
    const tableBottom = tripTable.boxPt.y + tripTable.boxPt.height;
    if (extra) for (const b of boxes) if (b.y >= tableBottom) b.y += extra;
  }

  // পেজ ৬: অতিরিক্ত ব্যয় নিচে আলাদা ছোট তালিকায়
  if (pageNo === 6) {
    const items = d.expenseItems.filter((i) => i.label.trim() || i.amount);
    if (items.length) {
      const blue = { color: "#0070c0", "--r": "11.2pt", "text-align": "center", "vertical-align": "middle" };
      const side = { widthPt: 0.84, style: "solid", color: "#0070c0" };
      const bd = { top: side, right: side, bottom: side, left: side };
      let y = Math.max(...boxes.map((b) => b.y + b.h)) + 20;
      const row = (cells: [string, number, number, Record<string, string>][]) => {
        for (const [text, x, w, st] of cells) boxes.push({ x, y, w, h: 19.8, text, style: { ...blue, ...st }, border: bd, classes: [] });
        y += 19.8;
      };
      const hd = { background: "#0070c0", color: "#fff", "font-weight": "700" };
      row([["ক্রম", 97.66, 40, hd], ["অতিরিক্ত ব্যয়ের খাত", 137.66, 260, hd], ["পরিমাণ", 397.66, 100, hd]]);
      items.forEach((it, i) => row([[toBn(i + 1), 97.66, 40, {}], [it.label, 137.66, 260, { "text-align": "left" }], [toBn(it.amount), 397.66, 100, {}]]));
      const total = items.reduce((s, i) => s + (Number(i.amount) || 0), 0);
      row([["", 97.66, 40, {}], ["মোট অতিরিক্ত ব্যয়", 137.66, 260, { "font-weight": "700", "text-align": "left" }], [toBn(total), 397.66, 100, { "font-weight": "700" }]]);
    }
  }
  return boxes;
}

/** প্রচ্ছদ: লেখাগুলো (ছবি Excel-এ আসে না) */
function coverBoxes(root: HTMLElement): Box[] {
  const out: Box[] = [];
  let y = 40;
  for (const el of root.querySelectorAll(".cv-t")) {
    const style = Object.fromEntries(
      (el.getAttribute("style") ?? "")
        .split(";")
        .map((s) => s.split(":").map((x) => x.trim()))
        .filter((p) => p.length === 2 && p[0]),
    ) as Record<string, string>;
    out.push({ x: 40, y, w: 515, h: 48, text: el.text.trim(), style: { ...style, "text-align": "center", color: "#404040" }, classes: [] });
    y += 60;
  }
  return out;
}

/* ───────────── ঘরের তালিকা → শিট ───────────── */
function snap(values: number[]): number[] {
  const sorted = [...new Set(values.map((v) => Math.round(v * 10) / 10))].sort((a, b) => a - b);
  const out: number[] = [];
  for (const v of sorted) if (!out.length || v - out[out.length - 1]! > 0.6) out.push(v);
  return out;
}
const indexOf = (grid: number[], v: number) => {
  let best = 0;
  for (let i = 0; i < grid.length; i++) if (Math.abs(grid[i]! - v) < Math.abs(grid[best]! - v)) best = i;
  return best;
};

function writeSheet(ws: ExcelJS.Worksheet, boxes: Box[], size: { width: number; height: number }, manyPages: boolean) {
  const xs = snap([0, ...boxes.flatMap((b) => [b.x, b.x + b.w])]);
  const ys = snap([0, ...boxes.flatMap((b) => [b.y, b.y + b.h])]);

  for (let i = 0; i < xs.length - 1; i++) {
    const px = ((xs[i + 1]! - xs[i]!) * 96) / 72;
    ws.getColumn(i + 1).width = px < 12 ? px / 12 : (px - 5) / 7;
  }
  for (let i = 0; i < ys.length - 1; i++) ws.getRow(i + 1).height = ys[i + 1]! - ys[i]!;

  for (const b of boxes) {
    const c1 = indexOf(xs, b.x) + 1;
    const c2 = Math.max(c1, indexOf(xs, b.x + b.w));
    const r1 = indexOf(ys, b.y) + 1;
    const r2 = Math.max(r1, indexOf(ys, b.y + b.h));
    if (c2 > c1 || r2 > r1) {
      try {
        ws.mergeCells(r1, c1, r2, c2);
      } catch {
        /* আগে থেকে মার্জ করা অংশ: মূল ঘরেই লেখা বসবে */
      }
    }
    const cell = ws.getCell(r1, c1);
    cell.value = b.text;

    const s = b.style;
    const size = pxOfVar(s, "--r") || pxOfVar(s, "font-size") || 11;
    const bold = s["font-weight"] === "700" || s["font-weight"] === "bold" || b.classes.includes("b");
    const color = hex(s.color) ?? "000000";
    cell.font = { name: fontName(b.classes, s), size: Math.round(size * 10) / 10, bold, color: { argb: `FF${color}` } };
    const bg = hex(s["background-color"] ?? s.background);
    if (bg) cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: `FF${bg}` } };
    const rotated = (s["writing-mode"] ?? "").startsWith("sideways") || (s["writing-mode"] ?? "").startsWith("vertical");
    const ta = s["text-align"];
    const wrap = b.wrap || b.text.includes("\n");
    cell.alignment = {
      horizontal: ta === "left" || ta === "justify" ? "left" : ta === "right" ? "right" : "center",
      vertical: s["vertical-align"] === "top" ? "top" : s["vertical-align"] === "bottom" ? "bottom" : "middle",
      wrapText: wrap,
      shrinkToFit: !wrap && !rotated,
      textRotation: rotated ? 90 : undefined,
      indent: ta === "left" ? 0 : undefined,
    };

    // মার্জ করা অংশের কিনারার প্রতিটি ঘরে বর্ডার
    const bd = b.border;
    if (bd) {
      for (let r = r1; r <= r2; r++) {
        for (let c = c1; c <= c2; c++) {
          const border: Partial<ExcelJS.Borders> = {};
          if (r === r1 && borderOf(bd.top)) border.top = borderOf(bd.top);
          if (r === r2 && borderOf(bd.bottom)) border.bottom = borderOf(bd.bottom);
          if (c === c1 && borderOf(bd.left)) border.left = borderOf(bd.left);
          if (c === c2 && borderOf(bd.right)) border.right = borderOf(bd.right);
          if (Object.keys(border).length) ws.getCell(r, c).border = { ...ws.getCell(r, c).border, ...border };
        }
      }
    }
  }

  ws.views = [{ showGridLines: false }];
  ws.pageSetup = {
    paperSize: 9,
    orientation: size.width > size.height ? "landscape" : "portrait",
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: manyPages ? 0 : 1,
    margins: { left: 0.2, right: 0.2, top: 0.2, bottom: 0.2, header: 0, footer: 0 },
    horizontalCentered: true,
  };
}

/** রিপোর্টের Excel (প্রতি পাতা একটি শিট) */
export async function renderXlsx(d: ExportData): Promise<Buffer> {
  const { tpl } = getTemplate();
  const root = parse(buildHtml(d), { comment: false });
  const content = contentIndex(root);

  const wb = new ExcelJS.Workbook();
  wb.creator = "থানা রিপোর্ট ব্যবস্থাপনা";
  wb.title = d.unitName;

  tpl.pages.forEach((page, i) => {
    const ws = wb.addWorksheet(PAGE_NAMES[i] ?? `পেজ ${toBn(i)}`);
    const boxes = i === 0 ? coverBoxes(root) : pageBoxes(page, i, d, content);
    const many = (i === 7 && d.staffEntries.length > 28) || (i === 8 && d.tripEntries.length > 12);
    writeSheet(ws, boxes, page.sizePt, many);
  });

  return Buffer.from(await wb.xlsx.writeBuffer());
}
