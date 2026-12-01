// apps/api/src/common/pipes/zod.pipe.ts
import { BadRequestException, Injectable, PipeTransform } from "@nestjs/common";
import type { z, ZodType } from "zod";

@Injectable()
export class ZodPipe<T extends ZodType> implements PipeTransform {
  constructor(private readonly schema: T) {}

  transform(value: unknown): z.output<T> {
    const result = this.schema.safeParse(value);
    if (!result.success) {
      throw new BadRequestException({
        message: "ইনপুট সঠিক নয়",
        issues: result.error.issues.map((i) => ({
          path: i.path.map(String).join("."),
          message: i.message,
        })),
      });
    }
    return result.data;
  }
}