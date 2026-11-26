const rateLimit = require("express-rate-limit");
const config = require("../config/env");
const logger = require("../utils/logger");

function limitHandler(message) {
  return (req, res, next, options) => {
    logger.warn("Rate limit exceeded", { method: req.method, path: req.originalUrl, ip: req.ip });
    res.status(options.statusCode).json({ status: "error", message });
  };
}

const windowMs = config.authRateLimitWindowMinutes * 60 * 1000;
const minutes = config.authRateLimitWindowMinutes;

// Login: only failed attempts count, so brute forcing is slowed down while a
// user who logs in successfully is not punished.
const loginLimiter = rateLimit({
  windowMs,
  limit: config.authRateLimitMax,
  skipSuccessfulRequests: true,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: limitHandler(`Too many login attempts. Please try again in ${minutes} minutes.`)
});

// Signup: every attempt counts, to stop mass account creation.
const signupLimiter = rateLimit({
  windowMs,
  limit: config.authRateLimitMax,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: limitHandler(`Too many signup attempts. Please try again in ${minutes} minutes.`)
});

// General limit for all /api routes.
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: config.apiRateLimitMax,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: limitHandler("Too many requests. Please slow down and try again later.")
});

module.exports = { loginLimiter, signupLimiter, apiLimiter };
