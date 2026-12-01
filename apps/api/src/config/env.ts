// apps/api/src/config/env.ts
import "dotenv/config";
import { z } from "zod";

const schema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().int().default(4049),
  HOST: z.string().default("127.0.0.1"),
  DATABASE_URL: z.string().min(1),
  WEB_ORIGIN: z.string().url().default("http://localhost:3039"),
  SESSION_TTL_DAYS: z.coerce.number().int().min(1).max(60).default(7),
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
});

export const env = schema.parse(process.env);
export const isProd = env.NODE_ENV === "production";