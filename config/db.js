const mongoose = require("mongoose");
const config = require("./env");
const logger = require("../utils/logger");

const DB_NAME = "comp3123_assignment2";

async function connectToDatabase() {
  // dbName forces the required database name even if the URI names another.
  await mongoose.connect(config.mongodbUri, { dbName: DB_NAME });
  logger.info("MongoDB connected", { database: DB_NAME });

  mongoose.connection.on("disconnected", () => logger.warn("MongoDB disconnected"));
  mongoose.connection.on("reconnected", () => logger.info("MongoDB reconnected"));
  mongoose.connection.on("error", (error) =>
    logger.error("MongoDB connection error", { error: error.message })
  );
}

function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}

module.exports = { connectToDatabase, isDatabaseConnected, DB_NAME };
