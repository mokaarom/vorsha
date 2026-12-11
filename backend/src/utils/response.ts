import type { Request, Response } from "express";

export interface ResponseMeta {
  timestamp: string;
  request_id?: string;
  [key: string]: unknown;
}

export interface ApiErrorDetail {
  field: string;
  issue: string;
}

export interface ApiErrorBody {
  code: string;
  message: string;
  details?: ApiErrorDetail[] | unknown;
}

export interface ApiSuccessResponse<
  TData = Record<string, unknown>,
  TMeta extends ResponseMeta = ResponseMeta,
> {
  data: TData;
  meta: TMeta;
}

export interface ApiErrorResponse<TMeta extends ResponseMeta = ResponseMeta> {
  error: ApiErrorBody;
  meta: TMeta;
}

export function getRequestId(req: { id?: unknown }): string | undefined {
  if (typeof req.id === "string") return req.id;
  if (typeof req.id === "number") return String(req.id);
  return undefined;
}

export function buildMeta(
  req?: { id?: unknown },
  extraMeta?: Record<string, unknown>,
): ResponseMeta {
  const requestId = req ? getRequestId(req) : undefined;
  return {
    timestamp: new Date().toISOString(),
    ...(requestId !== undefined ? { request_id: requestId } : {}),
    ...extraMeta,
  };
}

export function buildSuccessResponse<TData>(
  data: TData,
  meta: ResponseMeta,
): ApiSuccessResponse<TData> {
  return { data, meta };
}

export function buildErrorResponse(
  error: ApiErrorBody,
  meta: ResponseMeta,
): ApiErrorResponse {
  const body: ApiErrorBody = {
    code: error.code,
    message: error.message,
  };

  if (error.details !== undefined) {
    body.details = error.details;
  }

  return { error: body, meta };
}

export function sendSuccess<TData>(
  req: Request,
  res: Response,
  data: TData,
  options?: { statusCode?: number; meta?: Record<string, unknown> },
): void {
  const statusCode = options?.statusCode ?? 200;
  res
    .status(statusCode)
    .json(buildSuccessResponse(data, buildMeta(req, options?.meta)));
}

export function sendError(
  req: Request,
  res: Response,
  error: ApiErrorBody,
  options?: { statusCode?: number; meta?: Record<string, unknown> },
): void {
  const statusCode = options?.statusCode ?? 500;
  res
    .status(statusCode)
    .json(buildErrorResponse(error, buildMeta(req, options?.meta)));
}
