// packages/validation/src/report-sections/page9.ts
import type { SectionDef } from "./types";

/**
 * পেজ ৯: মন্তব্য প্রতিবেদন।
 * ভূমিকার অনুচ্ছেদ ও সমাপনী লাইন স্থির (গত মাসের নাম ও শাখার নাম মেটাডেটা থেকে বসে);
 * থানা শুধু তিনটি তালিকা লেখে। প্রতি লাইন একটি পয়েন্ট; ছাপার সময় "১।, ২।…" ক্রম নিজে বসবে।
 */
export const page9: SectionDef = {
  id: "p9",
  page: 9,
  title: "মন্তব্য প্রতিবেদন",
  blocks: [],
  formulas: {},
  carry: [],
  first: [],
  last: [],
  features: ["lists"],
  lists: [
    { key: "9:9", label: "সমস্যা সমূহ", hint: "প্রতিটি সমস্যা আলাদা পয়েন্টে লিখুন" },
    { key: "9:10", label: "সম্ভাবনা সমূহ", hint: "প্রতিটি সম্ভাবনা আলাদা পয়েন্টে লিখুন" },
    { key: "9:11", label: "করণীয় সমূহ", hint: "প্রতিটি করণীয় আলাদা পয়েন্টে লিখুন" },
  ],
};
