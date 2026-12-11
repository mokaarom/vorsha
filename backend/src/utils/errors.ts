import type { ApiErrorDetail } from "./response.ts";

/** Operational application error mapped to a consistent HTTP JSON response. */
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: ApiErrorDetail[] | unknown;

  constructor(
    statusCode: number,
    code: string,
    message: string,
    details?: ApiErrorDetail[] | unknown,
  ) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}
