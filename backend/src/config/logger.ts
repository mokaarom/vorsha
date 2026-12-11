import pino from "pino";
import { env } from "./env.ts";

export const logger = pino({
  level: env.LOG_LEVEL,
  redact: {
    paths: [
      "req.headers.authorization",
      "req.headers.cookie",
      'res.headers["set-cookie"]',
      "password",
      "token",
      "secret",
      "*.password",
      "*.token",
      "*.secret",
      "req.body.password",
      "req.body.token",
      "req.body.secret",
    ],
    censor: "[REDACTED]",
  },
});
