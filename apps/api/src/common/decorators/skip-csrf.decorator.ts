// apps/api/src/common/decorators/skip-csrf.decorator.ts
import { SetMetadata } from "@nestjs/common";

export const SKIP_CSRF = "skipCsrf";
export const SkipCsrf = () => SetMetadata(SKIP_CSRF, true);