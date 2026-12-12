// packages/report-export/src/pdf.ts
//
// Chromium (Playwright) দিয়ে HTML থেকে PDF। ছাপার আগে ব্রাউজারে দুটি ছোট কাজ হয়:
//  ১. বসানো লেখা ঘরে না ধরলে ফন্ট একটু একটু ছোট করা (নিরাপদ সাইজ --n পর্যন্ত, দরকারে আরও)
//  ২. প্রচ্ছদের লেখা আগের মাঝখানেই রাখা (নাম লম্বা/ছোট হলেও)
import { existsSync } from "node:fs";
import { join } from "node:path";
import { chromium, type Browser } from "playwright-core";

/**
 * ব্রাউজারে চলে: লেখা ঘরে ধরানো ও প্রচ্ছদ মাঝখানে রাখা।
 * লেখা হিসেবে রাখা হয়েছে, যাতে কোনো বিল্ড-টুলের বাড়তি কোড ব্রাউজারে না যায়।
 */
export const PREPARE_SCRIPT = `(() => {
  const ptToPx = 96 / 72;
  const box = (el) => el.querySelector(".fx") || el;
  const fits = (el) => {
    const b = box(el);
    return b.scrollWidth <= b.clientWidth + 1 && b.scrollHeight <= b.clientHeight + 1;
  };
  for (const el of document.querySelectorAll("td[data-fill]")) {
    const cs = getComputedStyle(el);
    if (cs.writingMode.startsWith("vertical") || cs.writingMode.startsWith("sideways")) continue;
    if (fits(el)) continue;
    let size = parseFloat(cs.fontSize);
    const safe = parseFloat(cs.getPropertyValue("--n")) * ptToPx || size * 0.8;
    const floor = Math.min(safe, size) * 0.7;
    while (!fits(el) && size > floor) {
      size -= 0.25;
      el.style.fontSize = size + "px";
    }
  }
  const measure = (el, text) => {
    const keep = el.innerHTML;
    el.textContent = text;
    const w = el.getBoundingClientRect().width;
    el.innerHTML = keep;
    return w;
  };
  const centers = new Map();
  for (const el of document.querySelectorAll("[data-center]")) {
    const center = el.offsetLeft + measure(el, el.getAttribute("data-orig") || "") / 2;
    const cls = Array.from(el.classList).find((c) => /^cv-t\\d$/.test(c));
    if (cls) centers.set(cls, center);
    el.style.left = (center - el.getBoundingClientRect().width / 2) + "px";
  }
  for (const el of document.querySelectorAll("[data-center-with]")) {
    const c = centers.get(el.getAttribute("data-center-with") || "");
    if (c !== undefined) el.style.left = (c - el.getBoundingClientRect().width / 2) + "px";
  }
})()`;

export interface PdfOptions {
  /** Chromium/Chrome-এর পথ; না দিলে CHROMIUM_PATH, তারপর কম্পিউটারে থাকা Chrome/Edge/Chromium */
  executablePath?: string;
}

/** সাধারণ জায়গায় থাকা Chromium-ভিত্তিক ব্রাউজার (Linux, Windows, macOS) */
function installedBrowsers(): string[] {
  const pf = [process.env.PROGRAMFILES, process.env["PROGRAMFILES(X86)"], process.env.LOCALAPPDATA].filter(
    (x): x is string => Boolean(x),
  );
  const win = pf.flatMap((base) => [
    join(base, "Google", "Chrome", "Application", "chrome.exe"),
    join(base, "Microsoft", "Edge", "Application", "msedge.exe"),
    join(base, "Chromium", "Application", "chrome.exe"),
  ]);
  const list = [
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/snap/bin/chromium",
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/microsoft-edge",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    ...win,
  ];
  return list.filter((p) => existsSync(p));
}

let shared: Promise<Browser> | undefined;

async function launch(opts: PdfOptions): Promise<Browser> {
  const args = ["--no-sandbox", "--font-render-hinting=none"];
  const given = opts.executablePath ?? (process.env.CHROMIUM_PATH || undefined);
  if (given) {
    if (!existsSync(given)) throw new Error(`CHROMIUM_PATH-এ ব্রাউজার পাওয়া যায়নি: ${given}`);
    return chromium.launch({ executablePath: given, args });
  }
  const errors: string[] = [];
  // ১. playwright-core install chromium দিয়ে নামানো Chromium
  try {
    return await chromium.launch({ args });
  } catch (e) {
    errors.push((e as Error).message.split("\n")[0] ?? "");
  }
  // ২. কম্পিউটারে আগে থেকে থাকা Chrome/Edge/Chromium
  for (const path of installedBrowsers()) {
    try {
      return await chromium.launch({ executablePath: path, args });
    } catch (e) {
      errors.push(`${path}: ${(e as Error).message.split("\n")[0] ?? ""}`);
    }
  }
  throw new Error(`কোনো Chromium/Chrome/Edge চালু করা যায়নি। ${errors.join(" | ")}`);
}

async function browser(opts: PdfOptions): Promise<Browser> {
  shared ??= launch(opts).catch((e: unknown) => {
    shared = undefined;
    throw e;
  });
  const b = await shared;
  // ব্রাউজার কোনো কারণে বন্ধ হয়ে গেলে আবার চালু
  if (!b.isConnected()) {
    shared = undefined;
    return browser(opts);
  }
  return b;
}

/** HTML থেকে PDF (A4; পেজ ৪ ও ৫ আড়াআড়ি, মূল CSS অনুযায়ী) */
export async function renderPdf(html: string, opts: PdfOptions = {}): Promise<Buffer> {
  const b = await browser(opts);
  const page = await b.newPage();
  try {
    await page.setContent(html, { waitUntil: "load" });
    await page.evaluate("document.fonts.ready.then(() => true)");
    await page.evaluate(PREPARE_SCRIPT);
    const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true });
    return Buffer.from(pdf);
  } finally {
    await page.close();
  }
}

/** সার্ভার বন্ধের সময় ব্রাউজার বন্ধ */
export async function closePdfBrowser(): Promise<void> {
  const b = shared;
  shared = undefined;
  if (b) await (await b).close();
}
