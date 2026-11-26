const path = require("path");
const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const config = require("./config/env");
const { isDatabaseConnected, DB_NAME } = require("./config/db");
const logger = require("./utils/logger");
const requestLogger = require("./middleware/requestLogger");
const { apiLimiter } = require("./middleware/rateLimiters");
const { notFound, errorHandler } = require("./middleware/errorHandler");
const { UPLOAD_DIR } = require("./utils/files");
const userRoutes = require("./routes/userRoutes");
const employeeRoutes = require("./routes/employeeRoutes");

const app = express();
app.disable("x-powered-by");

// --- Security headers ----------------------------------------------------
app.use(helmet());

// --- CORS: only the configured frontend origin(s), never "*" ----------------
app.use(
  cors({
    origin(origin, callback) {
      // Requests with no Origin header (Postman, curl, server-to-server) are allowed.
      if (!origin || config.corsOrigins.includes(origin)) return callback(null, true);
      logger.warn("CORS blocked request", { origin });
      return callback(null, false);
    },
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    exposedHeaders: ["RateLimit", "RateLimit-Policy", "Retry-After"],
    maxAge: 600
  })
);

app.use(requestLogger);
app.use(express.json({ limit: "100kb" }));

// --- Uploaded profile pictures ---------------------------------------------
// Helmet's default Cross-Origin-Resource-Policy is "same-origin", which would
// stop the React app (another origin) from showing the images. Relax it only
// for /uploads.
app.use(
  "/uploads",
  (req, res, next) => {
    res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    res.setHeader("Cache-Control", "public, max-age=86400");
    next();
  },
  express.static(UPLOAD_DIR, { index: false, dotfiles: "deny", fallthrough: true })
);

// --- Health & info ---------------------------------------------------------
app.get("/", (req, res) => {
  res.status(200).json({
    status: "success",
    message: "COMP3123 Assignment 2 Employee Management API is running",
    health: "/health"
  });
});

app.get("/health", (req, res) => {
  const connected = isDatabaseConnected();
  res.status(connected ? 200 : 503).json({
    status: connected ? "ok" : "unavailable",
    database: connected ? "connected" : "disconnected",
    databaseName: DB_NAME,
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString()
  });
});

// --- API ---------------------------------------------------------------
app.use("/api", apiLimiter);
app.use("/api/v1/user", userRoutes);
app.use("/api/v1/emp", employeeRoutes);

// --- Errors ------------------------------------------------------------
app.use(notFound);
app.use(errorHandler);

module.exports = app;
