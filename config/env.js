require("dotenv").config();

// Central place for configuration so the rest of the code never reads
// process.env directly. Required values fail fast at startup.
function required(name) {
  const value = process.env[name];
  if (!value || !value.trim()) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value.trim();
}

function toInt(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

const config = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: toInt(process.env.PORT, 5000),
  mongodbUri: required("MONGODB_URI"),
  jwtSecret: required("JWT_SECRET"),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "1h",
  // Comma separated list of allowed frontend origins. No wildcard allowed.
  corsOrigins: required("CORS_ORIGIN")
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean),
  authRateLimitMax: toInt(process.env.AUTH_RATE_LIMIT_MAX, 10),
  authRateLimitWindowMinutes: toInt(process.env.AUTH_RATE_LIMIT_WINDOW_MINUTES, 15),
  apiRateLimitMax: toInt(process.env.API_RATE_LIMIT_MAX, 300),
  maxUploadMb: toInt(process.env.MAX_UPLOAD_MB, 2),
  logLevel: process.env.LOG_LEVEL || "info"
};

if (config.corsOrigins.includes("*")) {
  throw new Error("CORS_ORIGIN must list explicit origins; '*' is not allowed");
}

if (config.jwtSecret.length < 32) {
  throw new Error("JWT_SECRET must be at least 32 characters long");
}

module.exports = config;
