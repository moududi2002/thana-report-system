// apps/api/src/users/users.controller.ts
import { Body, Controller, Get, HttpCode, Param, Patch, Post } from "@nestjs/common";
import { Role } from "@repo/contracts";
import {
  createUserSchema,
  idSchema,
  resetPasswordSchema,
  updateUserSchema,
  type CreateUserInput,
  type ResetPasswordInput,
  type UpdateUserInput,
} from "@repo/validation";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import { Roles } from "../common/decorators/roles.decorator";
import { ZodPipe } from "../common/pipes/zod.pipe";
import type { AuthUser } from "../common/types/auth-user";
import { UsersService } from "./users.service";

@Roles(Role.SUPER_ADMIN, Role.BRANCH_ADMIN)
@Controller("users")
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.users.list(user);
  }

  @Post()
  create(
    @CurrentUser() user: AuthUser,
    @Body(new ZodPipe(createUserSchema)) body: CreateUserInput,
  ) {
    return this.users.create(user, body);
  }

  @Patch(":id")
  update(
    @CurrentUser() user: AuthUser,
    @Param("id", new ZodPipe(idSchema)) id: string,
    @Body(new ZodPipe(updateUserSchema)) body: UpdateUserInput,
  ) {
    return this.users.update(user, id, body);
  }

  @Post(":id/reset-password")
  @HttpCode(200)
  resetPassword(
    @CurrentUser() user: AuthUser,
    @Param("id", new ZodPipe(idSchema)) id: string,
    @Body(new ZodPipe(resetPasswordSchema)) body: ResetPasswordInput,
  ) {
    return this.users.resetPassword(user, id, body.newPassword);
  }
}