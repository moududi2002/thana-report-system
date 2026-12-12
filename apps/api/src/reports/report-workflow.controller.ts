// apps/api/src/reports/report-workflow.controller.ts
import { Body, Controller, Get, HttpCode, Param, Post, Req } from "@nestjs/common";
import { Role, WorkflowAction } from "@repo/contracts";
import { idSchema, reopenSchema, reviewSchema, type ReopenInput, type ReviewInput } from "@repo/validation";
import type { Request } from "express";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import { Roles } from "../common/decorators/roles.decorator";
import { ZodPipe } from "../common/pipes/zod.pipe";
import type { AuthUser } from "../common/types/auth-user";
import { ReportWorkflowService } from "./report-workflow.service";
import { ReportsService } from "./reports.service";

@Controller("reports")
export class ReportWorkflowController {
  constructor(
    private readonly workflow: ReportWorkflowService,
    private readonly reports: ReportsService,
  ) {}

  // জমা শুধু থানা দেয়; শাখা জমা নেয় (review/reopen)
  @Roles(Role.THANA_ADMIN)
  @Post(":id/submit")
  @HttpCode(200)
  submit(@CurrentUser() user: AuthUser, @Param("id", new ZodPipe(idSchema)) id: string, @Req() req: Request) {
    return this.workflow.perform(user, id, WorkflowAction.SUBMIT, undefined, req.ip ?? null);
  }

  @Roles(Role.SUPER_ADMIN, Role.BRANCH_ADMIN)
  @Post(":id/review")
  @HttpCode(200)
  review(
    @CurrentUser() user: AuthUser,
    @Param("id", new ZodPipe(idSchema)) id: string,
    @Body(new ZodPipe(reviewSchema)) body: ReviewInput,
    @Req() req: Request,
  ) {
    return this.workflow.perform(user, id, body.action, body.note, req.ip ?? null);
  }

  @Roles(Role.SUPER_ADMIN, Role.BRANCH_ADMIN)
  @Post(":id/reopen")
  @HttpCode(200)
  reopen(
    @CurrentUser() user: AuthUser,
    @Param("id", new ZodPipe(idSchema)) id: string,
    @Body(new ZodPipe(reopenSchema)) body: ReopenInput,
    @Req() req: Request,
  ) {
    return this.workflow.perform(user, id, WorkflowAction.REOPEN, body.note, req.ip ?? null);
  }

  @Get(":id/history")
  history(@CurrentUser() user: AuthUser, @Param("id", new ZodPipe(idSchema)) id: string) {
    return this.reports.history(user, id);
  }
}
