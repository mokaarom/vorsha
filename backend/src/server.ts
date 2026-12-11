import type { Server } from "node:http";
import { env } from "./config/env.ts";
import { logger } from "./config/logger.ts";
import { disconnectDatabase } from "./config/prisma.ts";
import { createApp } from "./app.ts";

const app = createApp();

const server: Server = app.listen(env.PORT, () => {
  logger.info({ port: env.PORT, env: env.NODE_ENV }, "Server listening");
});

let isShuttingDown = false;

async function shutdown(signal: string, exitCode = 0): Promise<void> {
  if (isShuttingDown) {
    return;
  }
  isShuttingDown = true;

  logger.info({ signal }, "Shutting down gracefully");

  const forceExitTimer = setTimeout(() => {
    logger.error(
      { timeoutMs: env.SHUTDOWN_TIMEOUT_MS },
      "Graceful shutdown timed out; forcing exit",
    );
    process.exit(1);
  }, env.SHUTDOWN_TIMEOUT_MS);
  forceExitTimer.unref();

  let finalExitCode = exitCode;

  if (server.listening) {
    try {
      await new Promise<void>((resolve, reject) => {
        server.close((err) => {
          if (err) reject(err);
          else resolve();
        });
      });
    } catch (err) {
      logger.error({ err }, "Error while closing HTTP server");
      finalExitCode = 1;
    }
  }

  try {
    await disconnectDatabase();
  } catch (err) {
    logger.error({ err }, "Error while disconnecting database");
    finalExitCode = 1;
  }

  clearTimeout(forceExitTimer);
  logger.info({ exitCode: finalExitCode }, "Shutdown complete");
  process.exit(finalExitCode);
}

server.on("error", (err) => {
  logger.fatal({ err }, "HTTP server error");
  void shutdown("serverError", 1);
});

process.on("SIGTERM", () => {
  void shutdown("SIGTERM", 0);
});

process.on("SIGINT", () => {
  void shutdown("SIGINT", 0);
});

process.on("uncaughtException", (err) => {
  logger.fatal({ err }, "Uncaught exception");
  void shutdown("uncaughtException", 1);
});

process.on("unhandledRejection", (reason) => {
  logger.fatal({ err: reason }, "Unhandled promise rejection");
  void shutdown("unhandledRejection", 1);
});
