// apps/api/src/types/express.d.ts
import type { AuthUser } from "../common/types/auth-user";

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
      sessionId?: string;
    }
  }
}

export {};