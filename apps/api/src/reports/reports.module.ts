// apps/api/src/reports/reports.module.ts
import { Module } from "@nestjs/common";
import { ReportEngineService } from "./report-engine.service";
import { ReportsController } from "./reports.controller";
import { ReportsService } from "./reports.service";

@Module({
  controllers: [ReportsController],
  providers: [ReportsService, ReportEngineService],
  exports: [ReportsService, ReportEngineService],
})
export class ReportsModule {}