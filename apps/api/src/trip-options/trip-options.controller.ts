// apps/api/src/trip-options/trip-options.controller.ts
import { Body, Controller, Get, Param, Patch, Post } from "@nestjs/common";
import { Role } from "@repo/contracts";
import {
  createTripOptionSchema,
  idSchema,
  updateTripOptionSchema,
  type CreateTripOptionInput,
  type UpdateTripOptionInput,
} from "@repo/validation";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import { Roles } from "../common/decorators/roles.decorator";
import { ZodPipe } from "../common/pipes/zod.pipe";
import type { AuthUser } from "../common/types/auth-user";
import { TripOptionsService } from "./trip-options.service";

@Controller("trip-options")
export class TripOptionsController {
  constructor(private readonly options: TripOptionsService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.options.list(user);
  }

  @Roles(Role.SUPER_ADMIN, Role.BRANCH_ADMIN, Role.THANA_ADMIN)
  @Post()
  create(@CurrentUser() user: AuthUser, @Body(new ZodPipe(createTripOptionSchema)) body: CreateTripOptionInput) {
    return this.options.create(user, body);
  }

  @Roles(Role.SUPER_ADMIN, Role.BRANCH_ADMIN)
  @Patch(":id")
  update(
    @CurrentUser() user: AuthUser,
    @Param("id", new ZodPipe(idSchema)) id: string,
    @Body(new ZodPipe(updateTripOptionSchema)) body: UpdateTripOptionInput,
  ) {
    return this.options.update(user, id, body);
  }
}
