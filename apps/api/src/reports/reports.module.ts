// apps/api/src/reports/reports.module.ts
import { Module } from "@nestjs/common";
import { DeadlinesModule } from "../deadlines/deadlines.module";
import { ReportEngineService } from "./report-engine.service";
import { ReportWorkflowController } from "./report-workflow.controller";
import { ReportWorkflowService } from "./report-workflow.service";
import { ReportsController } from "./reports.controller";
import { ReportsService } from "./reports.service";

@Module({
  imports: [DeadlinesModule],
  controllers: [ReportsController, ReportWorkflowController],
  providers: [ReportsService, ReportEngineService, ReportWorkflowService],
  exports: [ReportsService, ReportEngineService],
})
export class ReportsModule {}
