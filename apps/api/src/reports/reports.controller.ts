// apps/api/src/reports/reports.controller.ts
import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from "@nestjs/common";
import { Role } from "@repo/contracts";
import {
  createReportSchema,
  createReportsBulkSchema,
  idSchema,
  listReportsQuerySchema,
  saveReportSchema,
  type CreateReportInput,
  type CreateReportsBulkInput,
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

  // তৈরি ও মোছা: শাখা (মাস ও সাল শাখা ঠিক করে)। লেখা ও জমা: শুধু থানা।
  @Roles(Role.SUPER_ADMIN, Role.BRANCH_ADMIN)
  @Post()
  create(@CurrentUser() user: AuthUser, @Body(new ZodPipe(createReportSchema)) body: CreateReportInput) {
    return this.reports.create(user, body);
  }

  @Roles(Role.SUPER_ADMIN, Role.BRANCH_ADMIN)
  @Post("bulk")
  createForAll(@CurrentUser() user: AuthUser, @Body(new ZodPipe(createReportsBulkSchema)) body: CreateReportsBulkInput) {
    return this.reports.createForAll(user, body);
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

  @Roles(Role.SUPER_ADMIN, Role.BRANCH_ADMIN)
  @Delete(":id")
  @HttpCode(200)
  remove(@CurrentUser() user: AuthUser, @Param("id", new ZodPipe(idSchema)) id: string) {
    return this.reports.remove(user, id);
  }
}