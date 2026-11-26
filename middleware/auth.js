const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const config = require("../config/env");
const logger = require("../utils/logger");
const AppError = require("../utils/AppError");

// Verifies "Authorization: Bearer <jwt>" and puts the user identity on req.user.
function authenticateToken(req, res, next) {
  const header = req.headers.authorization || "";
  const [scheme, token] = header.split(" ");

  if (scheme !== "Bearer" || !token) {
    logger.warn("Auth failed: missing token", { method: req.method, path: req.originalUrl });
    return next(new AppError(401, "Authentication required. Please log in."));
  }

  try {
    const decoded = jwt.verify(token, config.jwtSecret);

    if (!mongoose.isValidObjectId(decoded.userId)) {
      throw new jwt.JsonWebTokenError("Invalid token payload");
    }

    req.user = { id: decoded.userId, username: decoded.username };
    return next();
  } catch (error) {
    const expired = error.name === "TokenExpiredError";
    logger.warn(`Auth failed: ${expired ? "expired" : "invalid"} token`, {
      method: req.method,
      path: req.originalUrl
    });
    return next(
      new AppError(
        401,
        expired ? "Your session has expired. Please log in again." : "Invalid authentication token."
      )
    );
  }
}

module.exports = authenticateToken;
