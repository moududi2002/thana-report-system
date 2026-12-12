// apps/api/src/export/export.module.ts
import { Module } from "@nestjs/common";
import { BranchReportsModule } from "../branch-reports/branch-reports.module";
import { ReportsModule } from "../reports/reports.module";
import { ExportController } from "./export.controller";
import { ExportService } from "./export.service";

@Module({
  imports: [ReportsModule, BranchReportsModule],
  controllers: [ExportController],
  providers: [ExportService],
})
export class ExportModule {}
