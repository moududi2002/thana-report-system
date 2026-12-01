// apps/api/src/audit/audit.interceptor.ts
import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from "@nestjs/common";
import type { Request, Response } from "express";
import { Observable, tap } from "rxjs";
import { SAFE_METHODS } from "../common/constants";
import { AuditService } from "./audit.service";

/** লগইন করা ইউজারের প্রতিটি সফল পরিবর্তনমূলক অনুরোধ (POST/PATCH/PUT/DELETE) রেকর্ড করে। বডি লগ হয় না। */
@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(private readonly audit: AuditService) {}

  intercept(ctx: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = ctx.switchToHttp();
    const req = http.getRequest<Request>();
    if (SAFE_METHODS.has(req.method)) return next.handle();

    return next.handle().pipe(
      tap(() => {
        if (!req.user) return;
        const res = http.getResponse<Response>();
        const path = typeof req.route?.path === "string" ? req.route.path : req.path;
        void this.audit.log({
          userId: req.user.id,
          action: `HTTP_${req.method}`,
          entity: path,
          entityId: typeof req.params?.id === "string" ? req.params.id : null,
          meta: { status: res.statusCode },
          ip: req.ip ?? null,
        });
      }),
    );
  }
}