import { afterEach, describe, expect, it } from "bun:test";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import express from "express";
import { z } from "zod";
import { errorHandler } from "../src/middlewares/error-handler.ts";
import { requestLogger } from "../src/middlewares/request-logger.ts";
import { getValidated, validate } from "../src/middlewares/validate.ts";
import { sendSuccess } from "../src/utils/response.ts";

let activeServer: Server | undefined;

const createItemSchemas = {
  params: z.object({
    orgId: z.string().min(3),
  }),
  query: z.object({
    limit: z.coerce.number().int().min(1).max(100).default(20),
  }),
  body: z.object({
    email: z.email("Must be a valid email address."),
    address: z
      .object({
        zip: z.string().min(5, "ZIP code must be at least 5 characters."),
      })
      .optional(),
  }),
};

const paramsOnlySchemas = {
  params: z.object({
    orgId: z.string().min(3),
  }),
};

const bodyOnlySchemas = {
  body: z.object({
    name: z.string().min(1),
  }),
};

async function startValidationTestServer(): Promise<string> {
  const app = express();
  app.use(requestLogger);
  app.use(express.json());

  app.post("/orgs/:orgId/items", validate(createItemSchemas), (req, res) => {
    const validated = getValidated(res, createItemSchemas);
    sendSuccess(req, res, validated, { statusCode: 201 });
  });

  app.post(
    "/orgs/:orgId/layered",
    validate(paramsOnlySchemas),
    validate(bodyOnlySchemas),
    (req, res) => {
      const { params } = getValidated(res, paramsOnlySchemas);
      const { body } = getValidated(res, bodyOnlySchemas);
      sendSuccess(req, res, { params, body });
    },
  );

  app.use(errorHandler);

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

describe("Zod Request Validation Middleware", () => {
  it("parses params, coerced query, and body while stripping unknown fields", async () => {
    const baseUrl = await startValidationTestServer();

    const res = await fetch(`${baseUrl}/orgs/org_1/items?limit=15`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email: "user@example.com",
        extraIgnoredField: "should-be-stripped",
      }),
    });
    const body = (await res.json()) as {
      data: {
        params: { orgId: string };
        query: { limit: number };
        body: { email: string; extraIgnoredField?: string };
      };
      meta: { timestamp: string; request_id?: string };
    };

    expect(res.status).toBe(201);
    expect(body.data).toEqual({
      params: { orgId: "org_1" },
      query: { limit: 15 },
      body: { email: "user@example.com" },
    });
    expect(body.data.body.extraIgnoredField).toBeUndefined();
    expect(body.meta.request_id).toBe(res.headers.get("x-request-id") ?? undefined);
  });

  it("returns 400 VALIDATION_ERROR with { field, issue } details for invalid body", async () => {
    const baseUrl = await startValidationTestServer();

    const res = await fetch(`${baseUrl}/orgs/org_1/items`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email: "not-an-email",
        address: { zip: "123" },
      }),
    });
    const body = (await res.json()) as {
      error: {
        code: string;
        message: string;
        details: Array<{ field: string; issue: string }>;
      };
      meta: { timestamp: string; request_id?: string };
    };

    expect(res.status).toBe(400);
    expect(body.error.code).toBe("VALIDATION_ERROR");
    expect(body.error.message).toBe("One or more fields failed validation.");
    expect(body.error.details).toEqual([
      { field: "email", issue: "Must be a valid email address." },
      { field: "address.zip", issue: "ZIP code must be at least 5 characters." },
    ]);
    expect(body.meta.request_id).toBe(res.headers.get("x-request-id") ?? undefined);
    expect(Number.isNaN(Date.parse(body.meta.timestamp))).toBe(false);
  });

  it("uses part name 'body' when root request body is missing", async () => {
    const baseUrl = await startValidationTestServer();

    const res = await fetch(`${baseUrl}/orgs/org_1/items`, {
      method: "POST",
    });
    const body = (await res.json()) as {
      error: {
        code: string;
        message: string;
        details: Array<{ field: string; issue: string }>;
      };
    };

    expect(res.status).toBe(400);
    expect(body.error.code).toBe("VALIDATION_ERROR");
    expect(body.error.details.length).toBe(1);
    expect(body.error.details[0]?.field).toBe("body");
  });

  it("aggregates validation errors across params, query, and body in one response", async () => {
    const baseUrl = await startValidationTestServer();

    const res = await fetch(`${baseUrl}/orgs/ab/items?limit=999`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "bad" }),
    });
    const body = (await res.json()) as {
      error: {
        code: string;
        details: Array<{ field: string; issue: string }>;
      };
    };

    expect(res.status).toBe(400);
    expect(body.error.code).toBe("VALIDATION_ERROR");
    expect(body.error.details.map((d) => d.field)).toEqual([
      "orgId",
      "limit",
      "email",
    ]);
  });

  it("preserves previously validated parts across layered validate() middlewares", async () => {
    const baseUrl = await startValidationTestServer();

    const res = await fetch(`${baseUrl}/orgs/org_42/layered`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "Widget" }),
    });
    const body = (await res.json()) as {
      data: { params: { orgId: string }; body: { name: string } };
    };

    expect(res.status).toBe(200);
    expect(body.data).toEqual({
      params: { orgId: "org_42" },
      body: { name: "Widget" },
    });
  });
});
