import { afterEach, describe, expect, it } from "bun:test";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import express from "express";
import { createApp } from "../src/app.ts";
import { errorHandler } from "../src/middlewares/error-handler.ts";
import { requestLogger } from "../src/middlewares/request-logger.ts";
import {
  createHealthService,
  type DbPingFn,
} from "../src/modules/health/health.service.ts";
import { AppError } from "../src/utils/errors.ts";

let activeServer: Server | undefined;

async function startTestServer(options?: {
  pingDb?: DbPingFn;
  timeoutMs?: number;
}): Promise<string> {
  const healthService = createHealthService(options);
  const app = createApp({ healthService });

  await new Promise<void>((resolve) => {
    activeServer = app.listen(0, "127.0.0.1", () => resolve());
  });

  const address = activeServer?.address() as AddressInfo;
  return `http://127.0.0.1:${address.port}`;
}

afterEach(async () => {
  if (activeServer?.listening) {
    const serverToClose = activeServer;
    activeServer = undefined;
    await new Promise<void>((resolve, reject) => {
      serverToClose.close((err) => {
        if (err) reject(err);
        else resolve();
      });
    });
  }
});

describe("Health & Standard API Response Envelope", () => {
  it("GET /health/live returns 200 with standard { data, meta } envelope and no DB call", async () => {
    let pingCalls = 0;
    const baseUrl = await startTestServer({
      pingDb: async () => {
        pingCalls += 1;
      },
    });

    const res = await fetch(`${baseUrl}/health/live`);
    const body = (await res.json()) as {
      data: { status: string };
      meta: { timestamp: string; request_id?: string };
    };

    expect(res.status).toBe(200);
    expect(body.data).toEqual({ status: "ok" });
    expect(body.meta.request_id).toBe(res.headers.get("x-request-id") ?? undefined);
    expect(Number.isNaN(Date.parse(body.meta.timestamp))).toBe(false);
    expect(pingCalls).toBe(0);
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
  });

  it("GET /health/ready returns 200 with { data, meta } when the database check succeeds", async () => {
    const baseUrl = await startTestServer({
      pingDb: async () => [{ "?column?": 1 }],
    });

    const res = await fetch(`${baseUrl}/health/ready`);
    const body = (await res.json()) as {
      data: { status: string; checks: { database: string } };
      meta: { timestamp: string; request_id?: string };
    };

    expect(res.status).toBe(200);
    expect(body.data).toEqual({
      status: "ready",
      checks: { database: "ok" },
    });
    expect(body.meta.request_id).toBe(res.headers.get("x-request-id") ?? undefined);
    expect(Number.isNaN(Date.parse(body.meta.timestamp))).toBe(false);
  });

  it("GET /health/ready returns 503 with { error, meta } without leaking DB details", async () => {
    const baseUrl = await startTestServer({
      pingDb: async () => {
        throw new Error("FATAL: password authentication failed for postgresql://secret-host");
      },
    });

    const res = await fetch(`${baseUrl}/health/ready`);
    const rawText = await res.text();
    const body = JSON.parse(rawText) as {
      error: { code: string; message: string; details?: unknown };
      meta: { timestamp: string; request_id?: string };
    };

    expect(res.status).toBe(503);
    expect(body.error).toEqual({
      code: "SERVICE_UNAVAILABLE",
      message: "Database is not available.",
    });
    expect(body.error.details).toBeUndefined();
    expect(body.meta.request_id).toBe(res.headers.get("x-request-id") ?? undefined);
    expect(Number.isNaN(Date.parse(body.meta.timestamp))).toBe(false);
    expect(rawText).not.toContain("secret-host");
    expect(rawText).not.toContain("password authentication failed");
  });

  it("GET /health/ready returns 503 with { error, meta } when DB query exceeds timeout", async () => {
    const baseUrl = await startTestServer({
      pingDb: () => new Promise(() => {}),
      timeoutMs: 25,
    });

    const res = await fetch(`${baseUrl}/health/ready`);
    const body = (await res.json()) as {
      error: { code: string; message: string };
      meta: { timestamp: string; request_id?: string };
    };

    expect(res.status).toBe(503);
    expect(body.error).toEqual({
      code: "SERVICE_UNAVAILABLE",
      message: "Database is not available.",
    });
    expect(body.meta.request_id).toBe(res.headers.get("x-request-id") ?? undefined);
  });

  it("returns 404 with standard { error, meta } shape for unknown routes", async () => {
    const baseUrl = await startTestServer({
      pingDb: async () => 1,
    });

    const res = await fetch(`${baseUrl}/does-not-exist`);
    const body = (await res.json()) as {
      error: {
        code: string;
        message: string;
        details?: unknown;
        stack?: string;
      };
      meta: { timestamp: string; request_id?: string };
    };

    expect(res.status).toBe(404);
    expect(body.error).toEqual({
      code: "NOT_FOUND",
      message: "Route GET /does-not-exist not found",
    });
    expect(body.error.details).toBeUndefined();
    expect(body.error.stack).toBeUndefined();
    expect(body.meta.request_id).toBe(res.headers.get("x-request-id") ?? undefined);
    expect(Number.isNaN(Date.parse(body.meta.timestamp))).toBe(false);
  });

  it("preserves 4xx validation details and strips 5xx details in errorHandler", async () => {
    const testApp = express();
    testApp.use(requestLogger);
    testApp.get("/validation-error", (_req, _res, next) => {
      next(
        new AppError(400, "VALIDATION_ERROR", "One or more fields failed validation.", [
          { field: "email", issue: "Must be a valid email address." },
        ]),
      );
    });
    testApp.get("/internal-app-error", (_req, _res, next) => {
      next(
        new AppError(500, "INTERNAL_ERROR", "Internal error", [
          { field: "internal", issue: "should not leak" },
        ]),
      );
    });
    testApp.use(errorHandler);

    await new Promise<void>((resolve) => {
      activeServer = testApp.listen(0, "127.0.0.1", () => resolve());
    });
    const address = activeServer?.address() as AddressInfo;
    const baseUrl = `http://127.0.0.1:${address.port}`;

    const validationRes = await fetch(`${baseUrl}/validation-error`);
    const validationBody = (await validationRes.json()) as {
      error: {
        code: string;
        message: string;
        details?: Array<{ field: string; issue: string }>;
      };
      meta: { timestamp: string; request_id?: string };
    };

    expect(validationRes.status).toBe(400);
    expect(validationBody.error).toEqual({
      code: "VALIDATION_ERROR",
      message: "One or more fields failed validation.",
      details: [{ field: "email", issue: "Must be a valid email address." }],
    });
    expect(validationBody.meta.request_id).toBe(
      validationRes.headers.get("x-request-id") ?? undefined,
    );

    const internalRes = await fetch(`${baseUrl}/internal-app-error`);
    const internalBody = (await internalRes.json()) as {
      error: { code: string; message: string; details?: unknown };
      meta: { timestamp: string; request_id?: string };
    };

    expect(internalRes.status).toBe(500);
    expect(internalBody.error).toEqual({
      code: "INTERNAL_ERROR",
      message: "Internal error",
    });
    expect(internalBody.error.details).toBeUndefined();
  });

  it("mounts Better Auth handler under /api/auth", async () => {
    const baseUrl = await startTestServer({
      pingDb: async () => 1,
    });

    const res = await fetch(`${baseUrl}/api/auth/ok`);
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body).toEqual({ ok: true });
  });
});
