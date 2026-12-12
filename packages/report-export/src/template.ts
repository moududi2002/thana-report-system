// packages/report-export/src/template.ts
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fontsDir, loadTemplate } from "@repo/report-template";

/* template JSON-এর যে অংশগুলো export-এ লাগে */
export interface TplBorderSide {
  widthPt: number;
  style: string;
  color: string;
}
export interface TplCell {
  attributes: Record<string, string>;
  styleRef: string;
  borderRef: string;
  row: number;
  column: number;
  rowspan: number;
  colspan: number;
  boxPt: { x: number; y: number; width: number; height: number };
  text: string;
  innerHTML: string;
}
export interface TplRow {
  row: number;
  yPt: number;
  heightPt: number;
  cells: TplCell[];
}
export interface TplTable {
  id: string;
  attributes: Record<string, string>;
  boxPt: { x: number; y: number; width: number; height: number };
  columns: { xPt: number; widthPt: number }[];
  rows: TplRow[];
}
export interface TplElement {
  tag: string;
  attributes?: Record<string, string>;
  text?: string;
}
export interface TplPage {
  id: string;
  attributes: Record<string, string>;
  sizePt: { width: number; height: number };
  elements: TplElement[];
  tables: TplTable[];
}
export interface Template {
  pages: TplPage[];
  styles: Record<string, Record<string, string>>;
  borders: Record<string, { top: TplBorderSide; right: TplBorderSide; bottom: TplBorderSide; left: TplBorderSide }>;
  sources: { html: { lines: string[] }; css: { lines: string[] } };
}

let cache: { tpl: Template; html: string; css: string } | undefined;

/** template JSON, মূল HTML ও CSS (একবার পড়ে রাখা হয়) */
export function getTemplate(): { tpl: Template; html: string; css: string } {
  if (!cache) {
    const tpl = loadTemplate() as Template;
    cache = { tpl, html: tpl.sources.html.lines.join(""), css: tpl.sources.css.lines.join("") };
  }
  return cache;
}

let fontCss: string | undefined;

/** style.css-এর ফন্টের পথগুলো data URL দিয়ে বদলানো (অফলাইনে ও যেকোনো সার্ভারে একই ফল) */
export function cssWithEmbeddedFonts(): string {
  if (fontCss) return fontCss;
  const noto = (w: number) =>
    require.resolve(`@fontsource/noto-sans-bengali/files/noto-sans-bengali-bengali-${w}-normal.woff2`);
  const files: Record<string, { path: string; mime: string }> = {
    "assets/fonts/noto-sans-bengali-bengali-400-normal.woff2": { path: noto(400), mime: "font/woff2" },
    "assets/fonts/noto-sans-bengali-bengali-500-normal.woff2": { path: noto(500), mime: "font/woff2" },
    "assets/fonts/noto-sans-bengali-bengali-700-normal.woff2": { path: noto(700), mime: "font/woff2" },
    "assets/fonts/SutonnyOMJ.ttf": { path: join(fontsDir, "SutonnyOMJ.ttf"), mime: "font/ttf" },
    "assets/fonts/ShonarBangla.ttf": { path: join(fontsDir, "ShonarBangla.ttf"), mime: "font/ttf" },
  };
  let css = getTemplate().css;
  for (const [url, f] of Object.entries(files)) {
    const data = `data:${f.mime};base64,${readFileSync(f.path).toString("base64")}`;
    css = css.split(`url("${url}")`).join(`url("${data}")`);
  }
  fontCss = css;
  return css;
}
