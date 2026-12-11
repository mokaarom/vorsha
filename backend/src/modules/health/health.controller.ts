import type { RequestHandler } from "express";
import { sendError, sendSuccess } from "../../utils/response.ts";
import type { HealthService } from "./health.service.ts";

export function createHealthController(healthService: HealthService): {
  getLiveness: RequestHandler;
  getReadiness: RequestHandler;
} {
  return {
    getLiveness(req, res) {
      sendSuccess(req, res, { status: "ok" });
    },

    async getReadiness(req, res) {
      const { ready } = await healthService.checkReadiness();

      if (!ready) {
        sendError(
          req,
          res,
          {
            code: "SERVICE_UNAVAILABLE",
            message: "Database is not available.",
          },
          { statusCode: 503 },
        );
        return;
      }

      sendSuccess(req, res, {
        status: "ready",
        checks: { database: "ok" },
      });
    },
  };
}
