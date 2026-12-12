// packages/report-template/scripts/build-registry.mjs
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const template = JSON.parse(readFileSync(join(root, "monthly_report_template.json"), "utf8"));

// ---------- হেল্পার ----------
const BN = "০১২৩৪৫৬৭৮৯";
const toEn = (s) => s.replace(/[০-৯]/g, (d) => String(BN.indexOf(d)));
const clean = (s) => (s ?? "").replace(/[\u200b-\u200d\ufeff]/g, "").replace(/\s+/g, " ").trim();
const NUMERIC = /^[০-৯0-9][০-৯0-9.,%\-/ ]*$/;

const valueTypeOf = (text) => {
  const en = toEn(text);
  if (/%$/.test(en)) return { type: "percent", decimals: (en.split(".")[1] ?? "").replace(/\D/g, "").length };
  if (/^\d{1,4}[-/]\d{1,2}[-/]\d{1,4}$/.test(en)) return { type: "date", decimals: 0 };
  if (/^\d+\.\d+$/.test(en)) return { type: "decimal", decimals: en.split(".")[1].length };
  return { type: "int", decimals: 0 };
};

// যেসব পেজ ডাইনামিক সারির, সেগুলো আলাদা ধাপে হ্যান্ডল হবে
const DYNAMIC_PAGES = new Set([7, 8]);

// হাতে-দেওয়া সংশোধন: { "পেজ:k": { kind?: "input"|"label", valueType?: "text"|... } }
const overridesPath = join(root, "registry.overrides.json");
const overrides = existsSync(overridesPath) ? JSON.parse(readFileSync(overridesPath, "utf8")) : {};
const usedOverrides = new Set();

const registry = { source: "monthly_report_template.json", pages: {}, cover: [], stats: [] };
const review = [];

for (const page of template.pages) {
  const pageIndex = template.pages.indexOf(page);

  // কভার পেজের টেক্সট বক্স (মেটাডেটা থেকে বসবে)
  if (pageIndex === 0) {
    for (const el of page.elements ?? []) {
      const cls = el.attributes?.class ?? "";
      if (cls.includes("cv-t")) registry.cover.push({ className: cls, sample: clean(el.text) });
    }
    continue;
  }

  page.tables.forEach((table, ti) => {
    const cells = [];
    const byId = new Map();
    for (const row of table.rows) {
      for (const c of row.cells) {
        const text = clean(c.text);
        const rec = {
          id: c.id,
          key: `${c.attributes["data-p"]}:${c.attributes["data-k"]}`,
          page: Number(c.attributes["data-p"]),
          k: Number(c.attributes["data-k"]),
          table: ti,
          row: c.row,
          col: c.column,
          colspan: c.colspan ?? 1,
          rowspan: c.rowspan ?? 1,
          text,
          cls: c.attributes.class ?? "",
        };
        rec.isNumeric = text !== "" && NUMERIC.test(text);
        rec.isLabel = text !== "" && !rec.isNumeric;
        rec.isEmpty = text === "";
        cells.push(rec);
        byId.set(rec.id, rec);
      }
    }

    // সারি অনুযায়ী ধরন: header / data / blank / spacer
    const rowInfo = new Map();
    for (const row of table.rows) {
      const rc = cells.filter((c) => c.row === row.row);
      const L = rc.filter((c) => c.isLabel).length;
      const N = rc.filter((c) => c.isNumeric).length;
      const E = rc.filter((c) => c.isEmpty).length;
      let type = "data";
      if (rc.length <= 1) type = "spacer";
      else if (L > 0 && N === 0 && E < L) type = "header";
      else if (L === 0 && N === 0) type = "blank";
      rowInfo.set(row.row, { L, N, E, type });
    }
    // সেকশন: প্রতিটি হেডার-গুচ্ছের পর থেকে পরের হেডার-গুচ্ছ পর্যন্ত
    let section = 0;
    let prevType = "spacer";
    for (const row of table.rows) {
      const info = rowInfo.get(row.row);
      if (info.type === "header" && prevType !== "header") section++;
      info.section = section;
      prevType = info.type;
    }

    const grid = table.grid; // [row-1][col-1] = cell id

    // ঘরের ধরন: label / input / dynamic
    for (const c of cells) {
      c.kind = "label";
      if (DYNAMIC_PAGES.has(c.page)) { c.kind = c.isLabel ? "label" : "dynamic"; continue; }
      const info = rowInfo.get(c.row);
      if (c.isLabel) continue;
      if (/\bgp\b/.test(c.cls)) continue; // মাঝের ফাঁকা কলাম (সাজসজ্জা)
      if (info.type === "header" || info.type === "spacer") continue;
      if (info.type === "header" || info.type === "spacer") continue;
      if (info.type === "blank" && c.col === 1) continue; // ফাঁকা লেবেল ঘর
      c.kind = "input";
    }

    // হাতে-দেওয়া সংশোধন প্রয়োগ
    for (const c of cells) {
      const o = overrides[c.key];
      if (!o) continue;
      usedOverrides.add(c.key);
      if (o.kind) c.kind = o.kind;
      if (o.kind === "input") c.isLabel = false;
      if (o.valueType) c.vtOverride = o.valueType;
      c.overridden = true;
    }

    // মেটা ঘর শনাক্ত
    // (ক) "লেবেল | মান" জোড়া: পাশের ঘরে মান বসবে
    const pairLabels = [
      { re: /^থানার নামঃ?$/, bind: "thanaName" },
      { re: /^সেশনঃ?$/, bind: "sessionLabel" },
      { re: /^মাসঃ?$/, bind: "monthName" },
    ];
    for (const c of cells) {
      if (!c.isLabel) continue;
      const m = pairLabels.find((x) => x.re.test(c.text));
      if (!m) continue;
      const rightId = grid[c.row - 1]?.[c.col - 1 + c.colspan];
      const right = rightId ? byId.get(rightId) : undefined;
      if (right) { right.kind = "meta"; right.bind = m.bind; }
    }
    // (খ) এক ঘরে "লেবেল: মান" লেখা: উপসর্গ রেখে মান বদলাবে
      const inlineMeta = [
      { re: /^(শাখার নাম\s*[:ঃ]\s*)(.+)$/, bind: "thanaName" },
      { re: /^(সেশন\s*[:ঃ]\s*)(.+)$/, bind: "sessionLabel" },
      { re: /^(মাস\s*[:ঃ]\s*)(.+)$/, bind: "monthName" },
    ];
    for (const c of cells) {
      if (!c.isLabel) continue;
      for (const m of inlineMeta) {
        const hit = c.text.match(m.re);
        if (hit) { c.kind = "meta"; c.bind = m.bind; c.prefix = hit[1]; }
      }
    }

    // সারির লেবেল: ইনপুট পেরিয়ে বাঁ দিকে প্রথম লেবেল-গুচ্ছ (পাশাপাশি লেবেল একসাথে)
    const rowLabelOf = (c) => {
      const rowGrid = grid[c.row - 1] ?? [];
      let col = c.col - 2;
      const seen = new Set();
      while (col >= 0) {
        const id = rowGrid[col];
        const left = id ? byId.get(id) : undefined;
        if (!left) break;
        if (left.isLabel) break;
        col = left.col - 2;
      }
      const out = [];
      while (col >= 0) {
        const id = rowGrid[col];
        const left = id ? byId.get(id) : undefined;
        if (!left || !left.isLabel) break;
        if (!seen.has(left.id)) { seen.add(left.id); out.unshift(left.text); }
        col = left.col - 2;
      }
      return out.join(" › ");
    };
    // কলামের হেডার-পথ: ঠিক উপরের হেডার-গুচ্ছ
    const colPathOf = (c) => {
      const out = [];
      let started = false;
      for (let r = c.row - 1; r >= 1; r--) {
        const info = rowInfo.get(r);
        const id = grid[r - 1]?.[c.col - 1];
        const up = id ? byId.get(id) : undefined;
        if (info?.type === "header") {
          started = true;
          if (up?.isLabel && !out.includes(up.text)) out.unshift(up.text);
        } else if (started) break;
      }
      return out;
    };

    for (const c of cells) {
      if (c.kind !== "input" && c.kind !== "meta") continue;
      const flags = [];
      if (c.overridden) flags.push("override");
      if (c.kind === "input") {
        const rl = rowLabelOf(c);
        c.rowLabel = rl;
        c.colPath = colPathOf(c);
        if (!rl) flags.push("no-row-label");
        if (c.colPath.length === 0) flags.push("no-col-header");
        if (rowInfo.get(c.row).type === "blank") flags.push("blank-row");
      }
      c.flags = flags;
      c.section = rowInfo.get(c.row).section;
    }

    // মানের ধরন: নমুনা থেকে; ফাঁকা ঘরে একই সেকশনের একই কলামের নমুনা থেকে
    const colKey = (c) => `${c.table}:${rowInfo.get(c.row).section}:${c.col}`;
    const colTypes = new Map();
    for (const c of cells) {
      if (c.kind !== "input" || !c.isNumeric) continue;
      const arr = colTypes.get(colKey(c)) ?? [];
      arr.push(valueTypeOf(c.text));
      colTypes.set(colKey(c), arr);
    }
    for (const c of cells) {
      if (c.kind !== "input") continue;
      if (c.vtOverride) c.vt = { type: c.vtOverride, decimals: 0 };
      else if (c.isNumeric) c.vt = valueTypeOf(c.text);
      else {
        const arr = colTypes.get(colKey(c));
        c.vt = arr?.length ? arr[0] : { type: "int", decimals: 0 };
      }
    }

    for (const c of cells) {
      if (c.kind === "label") continue;
      registry.pages[c.page] ??= [];
      registry.pages[c.page].push({
        key: c.key, page: c.page, k: c.k, table: ti, row: c.row, col: c.col,
        colspan: c.colspan, rowspan: c.rowspan, kind: c.kind, section: c.section ?? 0,
        ...(c.bind ? { bind: c.bind } : {}),
        ...(c.prefix ? { prefix: c.prefix } : {}),
        ...(c.kind === "input"
          ? { valueType: c.vt.type, decimals: c.vt.decimals, rowLabel: c.rowLabel, colPath: c.colPath }
          : {}),
        sample: c.text,
        flags: c.flags ?? [],
      });
    }

    const counts = { labels: 0, input: 0, meta: 0, dynamic: 0 };
    for (const c of cells) counts[c.kind === "label" ? "labels" : c.kind]++;
    const numericNotInput = cells.filter(
      (c) => c.isNumeric && c.kind !== "input" && c.kind !== "dynamic" && c.kind !== "meta",
    );
    review.push({
      page: cells[0].page, table: ti, total: cells.length, ...counts,
      numericNotInput: numericNotInput.map((c) => c.key),
    });
  });
}

for (const key of Object.keys(overrides)) {
  if (!usedOverrides.has(key)) {
    console.warn(`সতর্কতা: registry.overrides.json-এর "${key}" কোনো ঘরের সাথে মেলেনি`);
  }
}

registry.stats = review;
writeFileSync(join(root, "registry.json"), JSON.stringify(registry, null, 1), "utf8");

// পর্যালোচনা সারাংশ
const lines = ["পেজ | টেবিল | মোট ঘর | লেবেল | ইনপুট | মেটা | ডাইনামিক | সংখ্যা-থাকা-কিন্তু-ইনপুট-নয়"];
for (const r of review) {
  lines.push(`${r.page} | ${r.table} | ${r.total} | ${r.labels} | ${r.input} | ${r.meta} | ${r.dynamic} | ${r.numericNotInput.join(",") || "-"}`);
}
const flagged = Object.values(registry.pages).flat().filter((x) => x.flags?.length);
lines.push("", `ফ্ল্যাগযুক্ত ইনপুট: ${flagged.length}`);
const byFlag = {};
for (const f of flagged) for (const fl of f.flags) byFlag[fl] = (byFlag[fl] ?? 0) + 1;
lines.push(JSON.stringify(byFlag));
writeFileSync(join(root, "registry.review.txt"), lines.join("\n"), "utf8");
console.log(lines.join("\n"));