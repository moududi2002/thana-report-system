// apps/api/src/export/export.controller.ts
import { Controller, Get, Param, Query, StreamableFile } from "@nestjs/common";
import { exportQuerySchema, idSchema, type ExportQuery } from "@repo/validation";
import { BranchReportsService } from "../branch-reports/branch-reports.service";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import { ZodPipe } from "../common/pipes/zod.pipe";
import type { AuthUser } from "../common/types/auth-user";
import { ReportsService } from "../reports/reports.service";
import { ExportService, type ExportFile } from "./export.service";

/** বাংলা নামসহ ডাউনলোড (পুরোনো ব্রাউজারের জন্য ASCII নামও) */
function download(f: ExportFile): StreamableFile {
  const ascii = f.filename.replace(/[^\x20-\x7e]+/g, "").replace(/-+/g, "-").replace(/^-|-(?=\.)/g, "") || "report";
  return new StreamableFile(f.buffer, {
    type: f.mime,
    length: f.buffer.length,
    disposition: `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(f.filename)}`,
  });
}

/** PDF ও Excel: যার রিপোর্ট দেখার অনুমতি আছে, সে-ই নামাতে পারে */
@Controller()
export class ExportController {
  constructor(
    private readonly exporter: ExportService,
    private readonly reports: ReportsService,
    private readonly branchReports: BranchReportsService,
  ) {}

  @Get("reports/:id/export")
  async report(
    @CurrentUser() user: AuthUser,
    @Param("id", new ZodPipe(idSchema)) id: string,
    @Query(new ZodPipe(exportQuerySchema)) q: ExportQuery,
  ) {
    return download(await this.exporter.render(await this.reports.exportData(user, id), q.format));
  }

  @Get("branch-reports/:id/export")
  async branchReport(
    @CurrentUser() user: AuthUser,
    @Param("id", new ZodPipe(idSchema)) id: string,
    @Query(new ZodPipe(exportQuerySchema)) q: ExportQuery,
  ) {
    return download(await this.exporter.render(await this.branchReports.exportData(user, id), q.format));
  }
}
