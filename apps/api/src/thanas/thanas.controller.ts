// apps/api/src/thanas/thanas.controller.ts
import { Body, Controller, Get, Param, Patch, Post, Query } from "@nestjs/common";
import { Role } from "@repo/contracts";
import {
  createThanaSchema,
  idSchema,
  updateThanaSchema,
  type CreateThanaInput,
  type UpdateThanaInput,
} from "@repo/validation";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import { Roles } from "../common/decorators/roles.decorator";
import { ZodPipe } from "../common/pipes/zod.pipe";
import type { AuthUser } from "../common/types/auth-user";
import { ThanasService } from "./thanas.service";

@Controller("thanas")
export class ThanasController {
  constructor(private readonly thanas: ThanasService) {}

  @Get()
  list(@CurrentUser() user: AuthUser, @Query("includeInactive") includeInactive?: string) {
    return this.thanas.list(user, includeInactive === "true");
  }

  @Get(":id")
  get(@CurrentUser() user: AuthUser, @Param("id", new ZodPipe(idSchema)) id: string) {
    return this.thanas.get(user, id);
  }

  @Roles(Role.SUPER_ADMIN, Role.BRANCH_ADMIN)
  @Post()
  create(
    @CurrentUser() user: AuthUser,
    @Body(new ZodPipe(createThanaSchema)) body: CreateThanaInput,
  ) {
    return this.thanas.create(user, body);
  }

  @Roles(Role.SUPER_ADMIN, Role.BRANCH_ADMIN)
  @Patch(":id")
  update(
    @CurrentUser() user: AuthUser,
    @Param("id", new ZodPipe(idSchema)) id: string,
    @Body(new ZodPipe(updateThanaSchema)) body: UpdateThanaInput,
  ) {
    return this.thanas.update(user, id, body);
  }
}