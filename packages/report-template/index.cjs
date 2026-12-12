// packages/report-template/index.cjs
const { readFileSync } = require("node:fs");
const { join } = require("node:path");

const templatePath = join(__dirname, "monthly_report_template.json");
const registryPath = join(__dirname, "registry.json");
const fontsDir = join(__dirname, "fonts");

let registryCache;

function loadTemplate() {
  return JSON.parse(readFileSync(templatePath, "utf8"));
}

function loadRegistry() {
  registryCache ??= JSON.parse(readFileSync(registryPath, "utf8"));
  return registryCache;
}

module.exports = { templatePath, registryPath, fontsDir, loadTemplate, loadRegistry };