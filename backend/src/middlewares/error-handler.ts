import type { ErrorRequestHandler, RequestHandler } from "express";
import { logger } from "../config/logger.ts";
import { AppError } from "../utils/errors.ts";
import { getRequestId, sendError } from "../utils/response.ts";

interface BodyParserError extends Error {
  type?: string;
  status?: number;
  statusCode?: number;
}

export const notFoundHandler: RequestHandler = (req, _res, next) => {
  next(
    new AppError(
      404,
      "NOT_FOUND",
      `Route ${req.method} ${req.originalUrl} not found`,
    ),
  );
};

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  const requestId = getRequestId(req);
  const reqLogger = req.log ?? logger;

  if (res.headersSent) {
    reqLogger.error({ err, requestId }, "Error after headers were already sent");
    return;
  }

  if (err instanceof AppError) {
    if (err.statusCode >= 500) {
      reqLogger.error({ err, requestId }, err.message);
    } else {
      reqLogger.warn({ err, requestId }, err.message);
    }

    sendError(
      req,
      res,
      {
        code: err.code,
        message: err.message,
        // Preserve structured 4xx details (e.g. validation errors); never expose 5xx details
        details: err.statusCode < 500 ? err.details : undefined,
      },
      { statusCode: err.statusCode },
    );
    return;
  }

  const bodyErr = err as BodyParserError;
  if (bodyErr?.type === "entity.too.large") {
    reqLogger.warn({ err, requestId }, "Request payload exceeded body limit");
    sendError(
      req,
      res,
      {
        code: "PAYLOAD_TOO_LARGE",
        message: "Request payload too large",
      },
      { statusCode: 413 },
    );
    return;
  }

  if (
    bodyErr instanceof SyntaxError &&
    (bodyErr.status === 400 || bodyErr.statusCode === 400)
  ) {
    reqLogger.warn({ err, requestId }, "Malformed JSON payload");
    sendError(
      req,
      res,
      {
        code: "INVALID_JSON",
        message: "Malformed JSON request body",
      },
      { statusCode: 400 },
    );
    return;
  }

  reqLogger.error({ err, requestId }, "Unhandled server error");
  sendError(
    req,
    res,
    {
      code: "INTERNAL_SERVER_ERROR",
      message: "Internal server error",
    },
    { statusCode: 500 },
  );
};
