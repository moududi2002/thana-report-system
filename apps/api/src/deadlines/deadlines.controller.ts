// apps/api/src/deadlines/deadlines.controller.ts
import { Body, Controller, Delete, Get, HttpCode, Put, Query } from "@nestjs/common";
import { Role } from "@repo/contracts";
import {
  deadlineKeyQuerySchema,
  deadlineYearQuerySchema,
  upsertDeadlineSchema,
  type DeadlineKeyQuery,
  type DeadlineYearQuery,
  type UpsertDeadlineInput,
} from "@repo/validation";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import { Roles } from "../common/decorators/roles.decorator";
import { ZodPipe } from "../common/pipes/zod.pipe";
import type { AuthUser } from "../common/types/auth-user";
import { DeadlinesService } from "./deadlines.service";

@Controller("deadlines")
export class DeadlinesController {
  constructor(private readonly deadlines: DeadlinesService) {}

  @Get()
  list(@CurrentUser() user: AuthUser, @Query(new ZodPipe(deadlineYearQuerySchema)) q: DeadlineYearQuery) {
    return this.deadlines.list(user, q.year);
  }

  @Roles(Role.SUPER_ADMIN, Role.BRANCH_ADMIN)
  @Put()
  upsert(@CurrentUser() user: AuthUser, @Body(new ZodPipe(upsertDeadlineSchema)) body: UpsertDeadlineInput) {
    return this.deadlines.upsert(user, body);
  }

  @Roles(Role.SUPER_ADMIN, Role.BRANCH_ADMIN)
  @Delete()
  @HttpCode(200)
  remove(@CurrentUser() user: AuthUser, @Query(new ZodPipe(deadlineKeyQuerySchema)) q: DeadlineKeyQuery) {
    return this.deadlines.remove(user, q.year, q.month);
  }
}
