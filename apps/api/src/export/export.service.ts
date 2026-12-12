// apps/api/src/export/export.service.ts
import { Injectable, Logger, OnModuleDestroy, ServiceUnavailableException } from "@nestjs/common";
import { monthNameBn } from "@repo/contracts";
import { buildHtml, closePdfBrowser, renderPdf, renderXlsx, type ExportData } from "@repo/report-export";

export type ExportFormat = "pdf" | "xlsx";

export interface ExportFile {
  buffer: Buffer;
  filename: string;
  mime: string;
}

const MIME: Record<ExportFormat, string> = {
  pdf: "application/pdf",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
};

/** একসাথে কতগুলো PDF তৈরি হবে (Chromium-এর মেমরি সীমিত রাখতে) */
const MAX_PARALLEL_PDF = 2;

@Injectable()
export class ExportService implements OnModuleDestroy {
  private readonly logger = new Logger(ExportService.name);
  private running = 0;
  private readonly waiting: (() => void)[] = [];

  private async slot<T>(job: () => Promise<T>): Promise<T> {
    if (this.running >= MAX_PARALLEL_PDF) await new Promise<void>((r) => this.waiting.push(r));
    this.running++;
    try {
      return await job();
    } finally {
      this.running--;
      this.waiting.shift()?.();
    }
  }

  /** ফাইলের নাম: "মাসিক-রিপোর্ট-আদর্শ-থানা-মার্চ-2024.pdf" ধরনের */
  private filename(d: ExportData, format: ExportFormat): string {
    const kind = d.periodType === "MONTHLY" ? "মাসিক" : d.periodType === "HALF_YEARLY" ? "ষাণ্মাসিক" : "বার্ষিক";
    const when =
      d.periodType === "MONTHLY"
        ? `${monthNameBn[d.periodIndex - 1]}-${d.year}`
        : d.periodType === "HALF_YEARLY"
          ? `${d.periodIndex === 1 ? "ডিসেম্বর-মে" : "জুন-নভেম্বর"}-সেশন-${d.year}`
          : `সেশন-${d.year}`;
    const name = `${kind} রিপোর্ট ${d.unitName} ${when}`.replace(/[\\/:*?"<>|]+/g, "").replace(/\s+/g, "-");
    return `${name}.${format}`;
  }

  async render(d: ExportData, format: ExportFormat): Promise<ExportFile> {
    const filename = this.filename(d, format);
    if (format === "xlsx") return { buffer: await renderXlsx(d), filename, mime: MIME.xlsx };
    try {
      const buffer = await this.slot(() => renderPdf(buildHtml(d)));
      return { buffer, filename, mime: MIME.pdf };
    } catch (e) {
      const reason = (e as Error).message;
      this.logger.error(`PDF তৈরি ব্যর্থ: ${reason}`);
      const noBrowser = /Chromium|Chrome|Edge|Executable|browserType\.launch/i.test(reason);
      throw new ServiceUnavailableException(
        noBrowser
          ? "PDF তৈরির জন্য সার্ভারে Chrome/Chromium পাওয়া যায়নি। Chrome বা Edge ইনস্টল করুন, অথবা apps/api/.env-এ CHROMIUM_PATH দিন।"
          : "PDF তৈরি করা যায়নি; সার্ভারের লগ দেখুন।",
      );
    }
  }

  async onModuleDestroy() {
    await closePdfBrowser();
  }
}
