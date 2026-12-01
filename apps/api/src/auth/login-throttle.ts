// apps/api/src/auth/login-throttle.ts
import { HttpException, HttpStatus, Injectable } from "@nestjs/common";

interface Entry {
  count: number;
  first: number;
  lockedUntil: number;
}

/** ব্রুট-ফোর্স ঠেকাতে: ১৫ মিনিটে ৫ বার ভুল হলে ১৫ মিনিট লক (ইন-মেমরি, PM2 একক প্রসেস) */
@Injectable()
export class LoginThrottle {
  private static readonly MAX = 5;
  private static readonly WINDOW_MS = 15 * 60_000;
  private static readonly LOCK_MS = 15 * 60_000;
  private readonly entries = new Map<string, Entry>();

  assertAllowed(key: string) {
    const e = this.entries.get(key);
    if (e && e.lockedUntil > Date.now()) {
      const mins = Math.ceil((e.lockedUntil - Date.now()) / 60_000);
      throw new HttpException(
        `অনেকবার ভুল চেষ্টা হয়েছে। ${mins} মিনিট পর আবার চেষ্টা করুন।`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  fail(key: string) {
    const now = Date.now();
    this.prune(now);
    const e = this.entries.get(key);
    if (!e || now - e.first > LoginThrottle.WINDOW_MS) {
      this.entries.set(key, { count: 1, first: now, lockedUntil: 0 });
      return;
    }
    e.count += 1;
    if (e.count >= LoginThrottle.MAX) e.lockedUntil = now + LoginThrottle.LOCK_MS;
  }

  success(key: string) {
    this.entries.delete(key);
  }

  private prune(now: number) {
    for (const [k, e] of this.entries) {
      if (e.lockedUntil < now && now - e.first > LoginThrottle.WINDOW_MS) this.entries.delete(k);
    }
  }
}