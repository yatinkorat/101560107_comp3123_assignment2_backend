const config = require("./config/env");
const logger = require("./utils/logger");
const { connectToDatabase } = require("./config/db");
const app = require("./app");

async function start() {
  try {
    await connectToDatabase();
  } catch (error) {
    logger.error("Failed to connect to MongoDB", { error: error.message });
    process.exit(1);
  }

  const server = app.listen(config.port, () => {
    logger.info("Server started", {
      port: config.port,
      env: config.nodeEnv,
      corsOrigins: config.corsOrigins
    });
  });

  const shutdown = (signal) => {
    logger.info(`Received ${signal}, shutting down`);
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 10000).unref();
  };
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

process.on("unhandledRejection", (reason) => {
  logger.error("Unhandled promise rejection", { error: String(reason) });
});

start();
