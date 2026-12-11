import { Router } from "express";
import { createHealthController } from "./health.controller.ts";
import { createHealthService, type HealthService } from "./health.service.ts";

export function createHealthRouter(
  healthService: HealthService = createHealthService(),
): Router {
  const router = Router();
  const controller = createHealthController(healthService);

  router.get("/live", controller.getLiveness);
  router.get("/ready", controller.getReadiness);

  return router;
}
