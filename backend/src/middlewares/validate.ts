import type { RequestHandler, Response } from "express";
import type { z } from "zod";
import { AppError } from "../utils/errors.ts";
import type { ApiErrorDetail } from "../utils/response.ts";

export interface ValidationSchemas<
  TBody extends z.ZodType = z.ZodType,
  TQuery extends z.ZodType = z.ZodType,
  TParams extends z.ZodType = z.ZodType,
> {
  body?: TBody;
  query?: TQuery;
  params?: TParams;
}

export type ValidatedData<TSchemas extends ValidationSchemas> = {
  body: TSchemas["body"] extends z.ZodType ? z.infer<TSchemas["body"]> : unknown;
  query: TSchemas["query"] extends z.ZodType
    ? z.infer<TSchemas["query"]>
    : unknown;
  params: TSchemas["params"] extends z.ZodType
    ? z.infer<TSchemas["params"]>
    : unknown;
};

type RequestPart = "body" | "query" | "params";

const REQUEST_PARTS: readonly RequestPart[] = ["params", "query", "body"];

/**
 * Validates `req.params`, `req.query`, and `req.body` against Zod schemas.
 * Stores parsed values on `res.locals.validated` (Express 5 `req.query` is read-only)
 * and forwards schema failures as `AppError(400, "VALIDATION_ERROR", ..., details)`.
 */
export function validate<TSchemas extends ValidationSchemas>(
  schemas: TSchemas,
): RequestHandler {
  return (req, res, next) => {
    const details: ApiErrorDetail[] = [];
    const existing =
      (res.locals.validated as Record<string, unknown> | undefined) ?? {};
    const nextValidated: Record<string, unknown> = { ...existing };

    for (const part of REQUEST_PARTS) {
      const schema = schemas[part];
      if (!schema) continue;

      const result = schema.safeParse(req[part]);
      if (!result.success) {
        for (const item of result.error.issues) {
          details.push({
            field: item.path.length > 0 ? item.path.join(".") : part,
            issue: item.message,
          });
        }
        continue;
      }

      nextValidated[part] = result.data;
      if (part === "body") {
        req.body = result.data;
      }
    }

    if (details.length > 0) {
      next(
        new AppError(
          400,
          "VALIDATION_ERROR",
          "One or more fields failed validation.",
          details,
        ),
      );
      return;
    }

    res.locals.validated = nextValidated;
    next();
  };
}

export function getValidated<TSchemas extends ValidationSchemas>(
  res: Response,
  _schemas?: TSchemas,
): ValidatedData<TSchemas> {
  return (res.locals.validated ?? {}) as ValidatedData<TSchemas>;
}
