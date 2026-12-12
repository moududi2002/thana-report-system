// apps/api/src/reports/reports.controller.ts
import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from "@nestjs/common";
import { Role } from "@repo/contracts";
import {
  createReportSchema,
  idSchema,
  listReportsQuerySchema,
  saveReportSchema,
  type CreateReportInput,
  type ListReportsQuery,
  type SaveReportInput,
} from "@repo/validation";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import { Roles } from "../common/decorators/roles.decorator";
import { ZodPipe } from "../common/pipes/zod.pipe";
import type { AuthUser } from "../common/types/auth-user";
import { ReportsService } from "./reports.service";

@Controller("reports")
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  @Get()
  list(@CurrentUser() user: AuthUser, @Query(new ZodPipe(listReportsQuerySchema)) q: ListReportsQuery) {
    return this.reports.list(user, q);
  }

  // থানার রিপোর্ট তৈরি, সম্পাদনা ও মোছা শুধু থানা অ্যাডমিনের; শাখা শুধু দেখে ও পর্যালোচনা করে
  @Roles(Role.THANA_ADMIN)
  @Post()
  create(@CurrentUser() user: AuthUser, @Body(new ZodPipe(createReportSchema)) body: CreateReportInput) {
    return this.reports.create(user, body);
  }

  @Get(":id")
  get(@CurrentUser() user: AuthUser, @Param("id", new ZodPipe(idSchema)) id: string) {
    return this.reports.get(user, id);
  }

  @Roles(Role.THANA_ADMIN)
  @Patch(":id")
  save(
    @CurrentUser() user: AuthUser,
    @Param("id", new ZodPipe(idSchema)) id: string,
    @Body(new ZodPipe(saveReportSchema)) body: SaveReportInput,
  ) {
    return this.reports.save(user, id, body);
  }

  @Roles(Role.THANA_ADMIN)
  @Delete(":id")
  @HttpCode(200)
  remove(@CurrentUser() user: AuthUser, @Param("id", new ZodPipe(idSchema)) id: string) {
    return this.reports.remove(user, id);
  }
}