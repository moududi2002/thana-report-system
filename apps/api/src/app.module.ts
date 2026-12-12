// apps/api/src/app.module.ts
import { Module } from "@nestjs/common";
import { AccessScopeModule } from "./common/access-scope.service";
import { AuditModule } from "./audit/audit.module";
import { AuthModule } from "./auth/auth.module";
import { BranchReportsModule } from "./branch-reports/branch-reports.module";
import { DeadlinesModule } from "./deadlines/deadlines.module";
import { ExportModule } from "./export/export.module";
import { HealthController } from "./health/health.controller";
import { PrismaModule } from "./prisma/prisma.module";
import { ReportsModule } from "./reports/reports.module";
import { ThanasModule } from "./thanas/thanas.module";
import { TripOptionsModule } from "./trip-options/trip-options.module";
import { UsersModule } from "./users/users.module";

@Module({
  imports: [
    PrismaModule,
    AccessScopeModule,
    AuditModule,
    AuthModule,
    ThanasModule,
    UsersModule,
    ReportsModule,
    TripOptionsModule,
    DeadlinesModule,
    BranchReportsModule,
    ExportModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}