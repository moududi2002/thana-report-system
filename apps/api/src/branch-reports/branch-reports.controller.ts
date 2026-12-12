// apps/api/src/branch-reports/branch-reports.controller.ts
import { Body, Controller, Get, HttpCode, Param, Patch, Post, Query } from "@nestjs/common";
import { Role } from "@repo/contracts";
import {
  generateBranchReportSchema,
  idSchema,
  listBranchReportsQuerySchema,
  saveBranchExtrasSchema,
  type GenerateBranchReportInput,
  type ListBranchReportsQuery,
  type SaveBranchExtrasInput,
} from "@repo/validation";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import { Roles } from "../common/decorators/roles.decorator";
import { ZodPipe } from "../common/pipes/zod.pipe";
import type { AuthUser } from "../common/types/auth-user";
import { BranchReportsService } from "./branch-reports.service";

@Controller("branch-reports")
export class BranchReportsController {
  constructor(private readonly branchReports: BranchReportsService) {}

  @Get()
  list(
    @CurrentUser() user: AuthUser,
    @Query(new ZodPipe(listBranchReportsQuerySchema)) q: ListBranchReportsQuery,
  ) {
    return this.branchReports.list(user, q);
  }

  @Roles(Role.SUPER_ADMIN, Role.BRANCH_ADMIN)
  @Post("generate")
  @HttpCode(200)
  generate(
    @CurrentUser() user: AuthUser,
    @Body(new ZodPipe(generateBranchReportSchema)) body: GenerateBranchReportInput,
  ) {
    return this.branchReports.generate(user, body);
  }

  @Get(":id")
  get(@CurrentUser() user: AuthUser, @Param("id", new ZodPipe(idSchema)) id: string) {
    return this.branchReports.get(user, id);
  }

  @Roles(Role.SUPER_ADMIN, Role.BRANCH_ADMIN)
  @Patch(":id/extras")
  saveExtras(
    @CurrentUser() user: AuthUser,
    @Param("id", new ZodPipe(idSchema)) id: string,
    @Body(new ZodPipe(saveBranchExtrasSchema)) body: SaveBranchExtrasInput,
  ) {
    return this.branchReports.saveExtras(user, id, body);
  }
}
