// An error that carries an HTTP status code. Thrown from controllers and
// middleware, turned into a JSON response by the central error handler.
class AppError extends Error {
  constructor(statusCode, message, errors) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    if (errors) this.errors = errors;
  }
}

module.exports = AppError;
