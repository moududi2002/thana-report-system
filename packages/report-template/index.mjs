// packages/report-template/index.mjs
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));

export const templatePath = join(here, "monthly_report_template.json");
export const fontsDir = join(here, "fonts");

export function loadTemplate() {
  return JSON.parse(readFileSync(templatePath, "utf8"));
}