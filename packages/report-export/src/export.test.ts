// packages/report-export/src/export.test.ts
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import ExcelJS from "exceljs";
import { parse } from "node-html-parser";
import { buildHtml, STAFF_ROWS_PER_PAGE, TRIP_ROWS_PER_PAGE } from "./html";
import { renderPdf, closePdfBrowser } from "./pdf";
import { sampleData } from "./sample";
import { renderXlsx } from "./xlsx";
import type { ExportData } from "./types";

const cell = (html: string, key: string) => {
  const [p, k] = key.split(":");
  return parse(html).querySelector(`[data-p="${p}"][data-k="${k}"]`);
};

function big(): ExportData {
  const d = sampleData();
  d.staffEntries = Array.from({ length: 40 }, (_, i) => ({ ...d.staffEntries[i % 2]!, name: `কর্মী ${i + 1}` }));
  d.tripEntries = [...d.tripEntries, ...d.tripEntries.slice(0, 5)];
  d.expenseItems = [
    { label: "বিদ্যুৎ বিল", amount: "500" },
    { label: "ইন্টারনেট", amount: "250" },
  ];
  return d;
}

describe("HTML (PDF-এর ভিত্তি)", () => {
  it("ঘরে মান বসে, অঙ্ক বাংলায়", () => {
    const d = sampleData();
    d.values["1:29"] = "17";
    const html = buildHtml(d);
    assert.equal(cell(html, "1:29")?.text.trim(), "১৭");
    assert.equal(cell(html, "1:3")?.text.trim(), "প্রাইম ইনস্টিটিউট");
    assert.equal(cell(html, "1:7")?.text.trim(), "মার্চ");
    assert.equal(cell(html, "1:5")?.text.trim(), "২০২৪");
    assert.match(cell(html, "8:3")?.text ?? "", /সেশনঃ ২০২৪/);
  });

  it("ফাঁকা মানে ঘর ফাঁকা (নমুনার সংখ্যা থাকে না)", () => {
    const d = sampleData();
    d.values = {};
    const html = buildHtml(d);
    assert.equal(cell(html, "1:29")?.text.trim(), "");
    assert.equal(cell(html, "6:15")?.text.trim(), "");
    assert.equal(cell(html, "6:148")?.text.trim(), "মন্তব্য :");
  });

  it("পেজ ৯: পয়েন্টে ১।, ২। ক্রম ও আগের মাসের নাম", () => {
    const html = buildHtml(sampleData());
    const t = cell(html, "9:9")?.innerHTML ?? "";
    assert.match(t, /সমস্যা সমূহঃ/);
    assert.match(t, /<u>১।<\/u> সকল সেক্রেটারিয়েটের/);
    assert.match(t, /<u>৪।<\/u>/);
    assert.match(cell(html, "9:6")?.text ?? "", /বিদায় নিল ফেব্রুয়ারি/);
    const jan = sampleData();
    jan.periodIndex = 1;
    assert.match(cell(buildHtml(jan), "9:6")?.text ?? "", /বিদায় নিল ডিসেম্বর/);
  });

  it("কর্মী, সফর ও অতিরিক্ত ব্যয় বেশি হলে পরের পাতা", () => {
    const root = parse(buildHtml(big()));
    assert.ok(root.querySelector("#page7-2"), "কর্মী তালিকার দ্বিতীয় পাতা");
    assert.ok(root.querySelector("#page8-2"), "সফরের দ্বিতীয় পাতা");
    assert.ok(root.querySelector("#page6x-1"), "অতিরিক্ত ব্যয়ের পাতা");
    const staffRows = (id: string) =>
      root.querySelector(id)!.querySelectorAll("table.p7").at(-1)!.querySelectorAll("tr").length - 2;
    assert.equal(staffRows("#page7"), STAFF_ROWS_PER_PAGE);
    assert.equal(staffRows("#page7-2"), 40 - STAFF_ROWS_PER_PAGE);
    // দ্বিতীয় পাতার ক্রম চলমান
    assert.match(root.querySelector("#page7-2")!.text, new RegExp(`কর্মী ${STAFF_ROWS_PER_PAGE + 1}`));
    const p8 = root.querySelector("#page8-2")!.text;
    assert.ok(p8.includes("থানা সভাপতি") === false || TRIP_ROWS_PER_PAGE < 17);
    assert.match(root.querySelector("#page6x-1")!.text, /মোট অতিরিক্ত ব্যয়/);
    assert.match(root.querySelector("#page6x-1")!.text, /৭৫০/);
  });

  it("শাখার ষাণ্মাসিক: প্রচ্ছদ, শিরোনাম ও থানা সংখ্যা", () => {
    const d = sampleData();
    Object.assign(d, { isBranch: true, periodType: "HALF_YEARLY", year: 2024, periodIndex: 1, thanaCount: { total: 17, included: 15 } });
    d.unitName = "প্রাইম ইনস্টিটিউট";
    const html = buildHtml(d);
    const root = parse(html);
    assert.equal(root.querySelector(".cv-t2")?.text, "ষাণ্মাসিক রিপোর্ট ২০২৪");
    assert.equal(root.querySelector(".cv-t3")?.text, "মাসঃ ডিসেম্বর–মে");
    assert.equal(root.querySelector(".cv-t4")?.text, "সালঃ ২০২৩–২০২৪ ইং");
    assert.match(root.querySelector(".cv-t5")?.text ?? "", /থানা সংখ্যা: ১৭ \(রিপোর্ট জমা: ১৫\)/);
    assert.equal(cell(html, "1:1")?.text, "ষাণ্মাসিক রিপোর্ট");
    assert.match(cell(html, "9:7")?.text ?? "", /মাসগুলো।/);
  });

  it("লেখার HTML বিশেষ চিহ্ন নিরাপদে বসে", () => {
    const d = sampleData();
    d.staffEntries[0]!.name = '<script>alert("x")</script>';
    const html = buildHtml(d);
    assert.ok(!html.includes('<script>alert("x")</script>'));
    assert.ok(html.includes("&lt;script&gt;"));
  });
});

describe("Excel", () => {
  it("প্রচ্ছদসহ ১০টি শিট, মান ও কর্মী তালিকা", async () => {
    const buf = await renderXlsx(big());
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buf as unknown as ArrayBuffer);
    assert.equal(wb.worksheets.length, 10);
    const texts = (name: string) => {
      const out: string[] = [];
      wb.getWorksheet(name)!.eachRow((r) => r.eachCell((c) => out.push(String(c.value ?? ""))));
      return out;
    };
    assert.ok(texts("পেজ ১").includes("প্রাইম ইনস্টিটিউট"));
    assert.ok(texts("পেজ ১").includes("মাসিক রিপোর্ট"));
    assert.ok(texts("পেজ ৬").includes("মোট অতিরিক্ত ব্যয়"));
    const staff = texts("পেজ ৭");
    assert.ok(staff.includes("কর্মী 1") && staff.includes("কর্মী 40"));
    assert.ok(texts("পেজ ৮").includes("থানা সাহিত্য সম্পাদক"));
    assert.ok(texts("পেজ ৯").some((t) => t.includes("১। সকল সেক্রেটারিয়েটের")));
    const p4 = wb.getWorksheet("পেজ ৪")!;
    assert.equal(p4.pageSetup.orientation, "landscape");
  });
});

describe("PDF", { skip: !process.env.CHROMIUM_PATH && "CHROMIUM_PATH দেওয়া নেই" }, () => {
  it("নমুনা ১০ পাতা, বড় রিপোর্টে বাড়তি পাতা", async () => {
    const count = (b: Buffer) => (b.toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? []).length;
    try {
      assert.equal(count(await renderPdf(buildHtml(sampleData()))), 10);
      assert.equal(count(await renderPdf(buildHtml(big()))), 13);
    } finally {
      await closePdfBrowser();
    }
  });
});
