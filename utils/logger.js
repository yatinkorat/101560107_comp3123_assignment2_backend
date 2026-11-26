const path = require("path");
const fs = require("fs");
const winston = require("winston");

const LOG_DIR = path.join(__dirname, "..", "logs");
fs.mkdirSync(LOG_DIR, { recursive: true });

// Keys that must never reach a log file, even by accident.
const SENSITIVE_KEYS = ["password", "token", "authorization", "jwt", "secret"];

const redact = winston.format((info) => {
  for (const key of Object.keys(info)) {
    if (SENSITIVE_KEYS.some((word) => key.toLowerCase().includes(word))) {
      info[key] = "[REDACTED]";
    }
  }
  return info;
});

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || "info",
  format: winston.format.combine(
    redact(),
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    // All events (info and above)
    new winston.transports.File({
      filename: path.join(LOG_DIR, "app.log"),
      maxsize: 5 * 1024 * 1024,
      maxFiles: 3
    }),
    // Errors only, for quick troubleshooting
    new winston.transports.File({
      filename: path.join(LOG_DIR, "error.log"),
      level: "error",
      maxsize: 5 * 1024 * 1024,
      maxFiles: 3
    }),
    new winston.transports.Console({
      format: winston.format.combine(
        redact(),
        winston.format.colorize(),
        winston.format.timestamp({ format: "HH:mm:ss" }),
        winston.format.printf(({ timestamp, level, message, ...meta }) => {
          const extra = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : "";
          return `${timestamp} ${level}: ${message}${extra}`;
        })
      )
    })
  ]
});

module.exports = logger;
