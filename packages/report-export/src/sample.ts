// packages/report-export/src/sample.ts
//
// আপনার index.html-এর নমুনা মান (registry-র sample) দিয়ে একটি রিপোর্ট।
// টেস্টে মূল HTML-এর ছাপার সাথে মিলিয়ে দেখতে কাজে লাগে।
import { loadRegistry } from "@repo/report-template";
import type { ExportData } from "./types";

const toEn = (s: string) => s.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)));

export function sampleData(): ExportData {
  const reg = loadRegistry();
  const values: Record<string, string> = {};
  for (const list of Object.values(reg.pages)) {
    for (const c of list) {
      if (c.kind !== "input" || c.valueType === "longtext") continue;
      values[c.key] = c.valueType === "text" ? c.sample : toEn(c.sample);
    }
  }
  values["9:9"] = [
    "সকল সেক্রেটারিয়েটের ময়দানে সময় না দেয়।",
    "জনশক্তিদের কাজের প্রতি অনিহা।",
    "জনশক্তিদের আনুগত্যহীনতা।",
    "জনশক্তিদের ক্যারিয়ার আসক্তি।",
  ].join("\n");
  values["9:10"] = ["নতুন জনশক্তিদের কাজের প্রতি আগ্রহ প্রকাশ।", "ক্যাম্পাস গুলায় নতুন ছাত্রের আগমন।"].join("\n");
  values["9:11"] = [
    "নতুন ছাত্রদের মাঝে বেশি বেশি দাওয়াতি কাজ করা।",
    "জনশক্তিদের ত্যাগ কুরবানির প্রতি উৎসাহিত করা।",
    "ব্যক্তিগত যোগাযোগ বৃদ্ধি করা।",
    "নতুন দায়িত্বশীল তৈরি করা।",
  ].join("\n");
  values["6:148"] =
    "উদ্বৃত্ত টাকার ১১৭৩ টাকা বর্তমান অর্থ সম্পাদক এর নিকট রয়েছে বাকি ১৬৫০ টাকা সাবেক দায়িত্বশীলদের নিকট রয়েছে।";
  const staff = (name: string, subject: string, upazila: string, blood: string, sub: string) => ({
    name,
    thanaCode: 5,
    instCategory: "বিশ্ববিদ্যালয়",
    instSubCategory: "বিশ্ববিদ্যালয় সরকারি",
    classYear: "১ম",
    subject,
    responsibility: "উপশাখার কর্মী",
    workerSince: "05-03-24",
    sector: "ইঞ্জিনিয়ার",
    subSector: sub,
    bloodGroup: blood,
    district: upazila === "ডুলিপাড়া" ? "কুমিল্লা" : "সাতক্ষীরা",
    upazila,
  });
  const role = (r: string, p: string, days: number, times: number) => ({ role: r, purpose: p, days, times });
  const sp = "সার্বিক যোগাযোগ ও প্রোগ্রাম বাস্তবায়ন";
  return {
    unitName: "প্রাইম ইনস্টিটিউট",
    isBranch: false,
    periodType: "MONTHLY",
    year: 2024,
    periodIndex: 3,
    sessionLabel: "2024",
    values,
    expenseItems: [],
    staffEntries: [
      staff("সাকিব হোসাইন", "টেক্সটাইল ইঞ্জিনিয়ারিং", "ডুলিপাড়া", "AB+", "টেক্সটাইল"),
      staff("মোঃ রাফি", "ইন্ড্রাস্ট্রিয়াল এন্ড প্রডাকশন ইঞ্জিনিয়ারিং", "সাতক্ষীরা সদর", "A+", "আইপিই"),
    ],
    tripEntries: [
      role("মুহতারাম, জেলা সভাপতি", "প্রোগ্রাম বাস্তবায়ন", 0, 0),
      role("সম্মানিত, জেলা সেক্রেটারি", "যোগাযোগ ও প্রোগ্রাম বাস্তবায়ন", 0, 0),
      role("জেলা H.R.D সম্পাদক", "প্রোগ্রাম বাস্তবায়ন", 0, 0),
      role("জেলা সাহিত্য সম্পাদক", "প্রোগ্রাম বাস্তবায়ন", 1, 1),
      role("জেলা বিজ্ঞান ও ছাত্র আন্দোলন সম্পাদক", sp, 1, 1),
      role("জেলা মাদ্রাসা সম্পাদক", "প্রোগ্রাম বাস্তবায়ন", 7, 8),
      role("থানা সভাপতি", sp, 25, 30),
      role("থানা সেক্রেটারি", sp, 30, 45),
      role("থানা সাংগঠনিক  সম্পাদক", sp, 4, 6),
      role("থানা অফিস সম্পাদক", sp, 10, 15),
      role("থানা অর্থ সম্পাদক", "সার্বিক যোগাযোগ ও অর্থ কালেকশন", 25, 40),
      role("থানা সাহিত্য সম্পাদক", sp, 3, 5),
    ],
  };
}
