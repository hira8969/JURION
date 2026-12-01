const app = require("./app");
const environment = require("./config/environment");
const { connectDatabase, disconnectDatabase } = require("./config/database");
const { ensureDefaultTariffsAndPackages } = require("./services/creditService");
const { ensureSeedAdmin } = require("./utils/seedData");
const { startReservationCleanupJob, stopReservationCleanupJob } = require("./jobs/reservationCleanupJob");
const logger = require("./utils/logger");
const { getRedisClient } = require("./utils/redisClient");

async function startServer() {
  await connectDatabase();
  await ensureDefaultTariffsAndPackages();
  if (environment.nodeEnv === "development" && environment.devSeedAdmin) {
    await ensureSeedAdmin();
  }
  const cleanupTimer = startReservationCleanupJob();

  const server = app.listen(environment.port, "0.0.0.0", () => {
    logger.info("server_started", {
      port: environment.port,
      env: environment.nodeEnv,
      apiPrefix: environment.apiPrefix,
    });
  });

  server.on("error", (err) => {
    if (err.code === "EADDRINUSE") {
      logger.error("server_port_in_use", {
        port: environment.port,
        message: `Port ${environment.port} is already in use by another process. Stop the existing process and try again.`,
      });
      process.exit(1);
    }
    logger.error("server_error", { message: err.message, code: err.code });
    process.exit(1);
  });

  let shuttingDown = false;
  const shutdown = async (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info("server_shutting_down", { signal });
    stopReservationCleanupJob(cleanupTimer);
    const timeout = setTimeout(() => {
      logger.error("server_shutdown_timeout", { signal });
      server.closeAllConnections?.();
    }, 10000);
    timeout.unref();
    server.close(async (closeError) => {
      try {
        if (closeError) throw closeError;
      } catch (error) {
        logger.error("server_http_shutdown_failed", { message: error.message });
      }

      try {
        const redis = getRedisClient();
        if (redis) await redis.quit().catch(() => redis.disconnect());
        await disconnectDatabase();
        clearTimeout(timeout);
        process.exitCode = closeError ? 1 : 0;
      } catch (error) {
        clearTimeout(timeout);
        logger.error("server_shutdown_failed", { message: error.message });
        process.exitCode = 1;
      }
    });
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

startServer().catch((err) => {
  logger.error("server_boot_failed", { message: err.message });
  process.exit(1);
});

