// apps/api/src/main.ts
import "reflect-metadata";
import { env, isProd } from "./config/env";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import cookieParser from "cookie-parser";
import type { NextFunction, Request, Response } from "express";
import { AppModule } from "./app.module";

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  app.set("trust proxy", env.TRUST_PROXY);
  app.useBodyParser("json", { limit: "2mb" });
  app.use(cookieParser());

  // নিরাপত্তা হেডার (HTTPS/HSTS Nginx-এ সেট হবে)
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("Cache-Control", "no-store");
    res.removeHeader("X-Powered-By");
    next();
  });

  app.enableCors({
    origin: env.WEB_ORIGIN,
    credentials: true,
    methods: ["GET", "POST", "PATCH", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type", "X-CSRF-Token"],
  });

  app.setGlobalPrefix("api");
  app.enableShutdownHooks();

  await app.listen(env.PORT, env.HOST);
  console.log(`API চালু: http://${env.HOST}:${env.PORT}/api (${isProd ? "production" : "development"})`);
}

void bootstrap();