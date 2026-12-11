import { toNodeHandler } from "better-auth/node";
import express, { type Express } from "express";
import helmet from "helmet";
import { auth } from "./config/auth.ts";
import { env } from "./config/env.ts";
import { corsMiddleware } from "./middlewares/cors.ts";
import { errorHandler, notFoundHandler } from "./middlewares/error-handler.ts";
import { requestLogger } from "./middlewares/request-logger.ts";
import type { HealthService } from "./modules/health/health.service.ts";
import { createRootRouter } from "./routes/index.ts";

export interface CreateAppOptions {
  healthService?: HealthService;
}

export function createApp(options?: CreateAppOptions): Express {
  const app = express();

  app.use(requestLogger);
  app.use(helmet());
  app.use(corsMiddleware);

  // Mount Better Auth BEFORE express.json() so it can read the raw request stream
  app.all("/api/auth/*splat", toNodeHandler(auth));

  app.use(express.json({ limit: env.BODY_LIMIT }));
  app.use(express.urlencoded({ extended: true, limit: env.BODY_LIMIT }));

  app.use(createRootRouter({ healthService: options?.healthService }));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
