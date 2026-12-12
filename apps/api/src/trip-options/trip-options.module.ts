// apps/api/src/trip-options/trip-options.module.ts
import { Module } from "@nestjs/common";
import { TripOptionsController } from "./trip-options.controller";
import { TripOptionsService } from "./trip-options.service";

@Module({
  controllers: [TripOptionsController],
  providers: [TripOptionsService],
})
export class TripOptionsModule {}
