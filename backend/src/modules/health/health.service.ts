import { env } from "../../config/env.ts";
import { logger } from "../../config/logger.ts";
import { prisma } from "../../config/prisma.ts";

export type DbPingFn = () => Promise<unknown>;

export interface HealthService {
  checkReadiness(): Promise<{ ready: boolean }>;
}

export function createHealthService(options?: {
  pingDb?: DbPingFn;
  timeoutMs?: number;
}): HealthService {
  const pingDb = options?.pingDb ?? (() => prisma.$queryRaw`SELECT 1`);
  const timeoutMs = options?.timeoutMs ?? env.HEALTH_DB_TIMEOUT_MS;

  return {
    async checkReadiness(): Promise<{ ready: boolean }> {
      let timer: ReturnType<typeof setTimeout> | undefined;

      try {
        await Promise.race([
          Promise.resolve().then(() => pingDb()),
          new Promise<never>((_, reject) => {
            timer = setTimeout(() => {
              reject(new Error(`Database readiness check timed out after ${timeoutMs}ms`));
            }, timeoutMs);
          }),
        ]);
        return { ready: true };
      } catch (err) {
        logger.warn({ err }, "Database readiness check failed");
        return { ready: false };
      } finally {
        if (timer !== undefined) {
          clearTimeout(timer);
        }
      }
    },
  };
}
