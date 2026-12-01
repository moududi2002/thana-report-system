// apps/api/src/auth/cookies.ts
import type { CookieOptions } from "express";
import { isProd } from "../config/env";

export const sessionCookieOptions = (expires: Date): CookieOptions => ({
  httpOnly: true,
  secure: isProd,
  sameSite: "lax",
  path: "/",
  expires,
});

/** CSRF কুকি ওয়েব JS পড়বে (double-submit), তাই httpOnly নয় */
export const csrfCookieOptions = (expires: Date): CookieOptions => ({
  httpOnly: false,
  secure: isProd,
  sameSite: "lax",
  path: "/",
  expires,
});