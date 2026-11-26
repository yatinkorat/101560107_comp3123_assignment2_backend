const logger = require("../utils/logger");
const AppError = require("../utils/AppError");
const { removeUploadedFile } = require("../utils/files");

// 404 for any route that does not exist.
function notFound(req, res, next) {
  next(new AppError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

// Central error handler. Every error response has the same JSON shape:
// { status: "error", message, errors? }. Stack traces are never sent.
// eslint-disable-next-line no-unused-vars
async function errorHandler(err, req, res, next) {
  // A file may have been saved before the error happened.
  await removeUploadedFile(req.file);

  let statusCode = err.statusCode || 500;
  let message = err.message;
  let errors = err.errors && err instanceof AppError ? err.errors : undefined;

  if (err.type === "entity.parse.failed") {
    statusCode = 400;
    message = "Malformed JSON in request body.";
  } else if (err.type === "entity.too.large") {
    statusCode = 413;
    message = "Request body is too large.";
  } else if (err.name === "ValidationError") {
    statusCode = 400;
    message = "Validation failed";
    errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
  } else if (err.name === "CastError") {
    statusCode = 400;
    message = `Invalid value for ${err.path}.`;
  } else if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyPattern || {}).find((key) => key !== "user") || "field";
    message = `A record with this ${field} already exists.`;
  } else if (err.message && err.message.startsWith("CORS")) {
    statusCode = 403;
  }

  if (statusCode >= 500) {
    logger.error("Unhandled server error", {
      method: req.method,
      path: req.originalUrl,
      error: err.message,
      stack: err.stack
    });
    message = "Something went wrong on the server. Please try again later.";
    errors = undefined;
  }

  const body = { status: "error", message };
  if (errors) body.errors = errors;
  res.status(statusCode).json(body);
}

module.exports = { notFound, errorHandler };
