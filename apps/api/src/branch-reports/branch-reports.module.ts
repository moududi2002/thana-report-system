// apps/api/src/branch-reports/branch-reports.module.ts
import { Module } from "@nestjs/common";
import { ReportsModule } from "../reports/reports.module";
import { BranchReportsController } from "./branch-reports.controller";
import { BranchReportsService } from "./branch-reports.service";

@Module({
  imports: [ReportsModule],
  controllers: [BranchReportsController],
  providers: [BranchReportsService],
  exports: [BranchReportsService],
})
export class BranchReportsModule {}
