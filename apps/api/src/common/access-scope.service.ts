// apps/api/src/common/access-scope.service.ts
import { ForbiddenException, Global, Injectable, Module } from "@nestjs/common";
import type { AuthUser } from "./types/auth-user";

/**
 * ডেটা-অ্যাক্সেস সীমা:
 * - থানা অ্যাডমিন (বা থানা-নির্দিষ্ট ভিউয়ার): শুধু নিজের থানা
 * - বাকিরা: শাখার সব থানা
 */
@Injectable()
export class AccessScopeService {
  isThanaScoped(user: AuthUser): boolean {
    return user.thanaId !== null;
  }

  thanaWhere(user: AuthUser): { branchId: string; id?: string } {
    return user.thanaId
      ? { branchId: user.branchId, id: user.thanaId }
      : { branchId: user.branchId };
  }

  assertThanaAccess(user: AuthUser, thanaId: string): void {
    if (user.thanaId && user.thanaId !== thanaId) {
      throw new ForbiddenException("এই থানার ডেটায় আপনার অনুমতি নেই");
    }
  }
}

@Global()
@Module({ providers: [AccessScopeService], exports: [AccessScopeService] })
export class AccessScopeModule {}