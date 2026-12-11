import cors from "cors";
import { env } from "../config/env.ts";
import { AppError } from "../utils/errors.ts";

const allowedOrigins = new Set(env.CORS_ORIGINS);

export const corsMiddleware = cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin)) {
      callback(null, true);
      return;
    }
    callback(new AppError(403, "CORS_ORIGIN_DENIED", "Origin not allowed by CORS"));
  },
  credentials: true,
});
