// apps/api/prisma/seed.ts
import "dotenv/config";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import argon2 from "argon2";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

// পেজ ৮-এর ডিফল্ট ড্রপডাউন তালিকা (পরে যে কোনো থানা বাড়াতে পারবে)
const TRIP_ROLES = [
  "মুহতারাম, জেলা সভাপতি",
  "সম্মানিত, জেলা সেক্রেটারি",
  "জেলা H.R.D সম্পাদক",
  "জেলা সাহিত্য সম্পাদক",
  "জেলা বিজ্ঞান ও ছাত্র আন্দোলন সম্পাদক",
  "জেলা মাদ্রাসা সম্পাদক",
  "থানা সভাপতি",
  "থানা সেক্রেটারি",
  "থানা সাংগঠনিক সম্পাদক",
  "থানা অফিস সম্পাদক",
  "থানা অর্থ সম্পাদক",
  "থানা সাহিত্য সম্পাদক",
];

const TRIP_PURPOSES = [
  "প্রোগ্রাম বাস্তবায়ন",
  "যোগাযোগ ও প্রোগ্রাম বাস্তবায়ন",
  "সার্বিক যোগাযোগ ও প্রোগ্রাম বাস্তবায়ন",
  "সার্বিক যোগাযোগ ও অর্থ কালেকশন",
];

async function main() {
  const branchName = process.env.SEED_BRANCH_NAME ?? "মূল শাখা";
  const username = process.env.SEED_ADMIN_USERNAME ?? "superadmin";
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!password) throw new Error("SEED_ADMIN_PASSWORD সেট করুন");

  // একটাই মূল শাখা
  const existing = await prisma.branch.findFirst();
  const branch =
    existing ?? (await prisma.branch.create({ data: { name: branchName } }));

  // Super Admin
  await prisma.user.upsert({
    where: { username },
    update: {},
    create: {
      branchId: branch.id,
      username,
      name: "Super Admin",
      role: "SUPER_ADMIN",
      passwordHash: await argon2.hash(password),
    },
  });

  // Template রেজিস্টার (ফাইলের sha256 সহ)
  const templateFile = resolve(
    __dirname,
    "../../../packages/report-template/monthly_report_template.json",
  );
  const sha256 = createHash("sha256").update(readFileSync(templateFile)).digest("hex");
  await prisma.reportTemplate.upsert({
    where: { key_version: { key: "monthly-report", version: 1 } },
    update: {},
    create: {
      key: "monthly-report",
      version: 1,
      sha256,
      filePath: "packages/report-template/monthly_report_template.json",
    },
  });

  // সফরের ডিফল্ট ড্রপডাউন
  const options = [
    ...TRIP_ROLES.map((label, i) => ({ kind: "ROLE" as const, label, sortOrder: i })),
    ...TRIP_PURPOSES.map((label, i) => ({ kind: "PURPOSE" as const, label, sortOrder: i })),
  ];
  for (const o of options) {
    await prisma.tripOption.upsert({
      where: { branchId_kind_label: { branchId: branch.id, kind: o.kind, label: o.label } },
      update: {},
      create: { branchId: branch.id, ...o },
    });
  }

  // নমুনা থানা (পরে ওয়েব থেকে বদলানো/মোছা যাবে)
  await prisma.thana.upsert({
    where: { branchId_code: { branchId: branch.id, code: 5 } },
    update: {},
    create: { branchId: branch.id, code: 5, name: "প্রাইম ইনস্টিটিউট" },
  });

  console.log("Seed সম্পন্ন");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());