// apps/api/src/users/users.module.ts
import { Module } from "@nestjs/common";
import { ThanasModule } from "../thanas/thanas.module";
import { UsersController } from "./users.controller";
import { UsersService } from "./users.service";

@Module({
  imports: [ThanasModule],
  controllers: [UsersController],
  providers: [UsersService],
})
export class UsersModule {}