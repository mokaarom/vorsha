import { Router } from "express";
import { createHealthRouter } from "../modules/health/health.routes.ts";
import type { HealthService } from "../modules/health/health.service.ts";

export function createRootRouter(options?: {
  healthService?: HealthService;
}): Router {
  const router = Router();

  router.use("/health", createHealthRouter(options?.healthService));

  return router;
}
