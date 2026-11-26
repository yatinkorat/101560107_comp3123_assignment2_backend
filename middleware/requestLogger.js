const logger = require("../utils/logger");

// Logs one line per request: method, path, status, duration and user id.
// Headers and bodies are never logged, so tokens and passwords stay out.
function requestLogger(req, res, next) {
  const start = process.hrtime.bigint();

  res.on("finish", () => {
    const durationMs = Number(process.hrtime.bigint() - start) / 1e6;
    const level = res.statusCode >= 500 ? "error" : res.statusCode >= 400 ? "warn" : "info";

    logger.log(level, "HTTP request", {
      method: req.method,
      path: req.originalUrl,
      status: res.statusCode,
      durationMs: Math.round(durationMs),
      userId: req.user?.id,
      ip: req.ip
    });
  });

  next();
}

module.exports = requestLogger;
