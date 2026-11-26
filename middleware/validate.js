const { validationResult } = require("express-validator");
const AppError = require("../utils/AppError");
const logger = require("../utils/logger");
const { removeUploadedFile } = require("../utils/files");

// Runs after express-validator rules. On failure: delete any file that was
// just uploaded and respond 400 with a list of field errors.
async function validate(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  const errors = result.array({ onlyFirstError: true }).map((error) => ({
    field: error.path,
    message: error.msg
  }));

  await removeUploadedFile(req.file);

  logger.warn("Validation failed", {
    method: req.method,
    path: req.originalUrl,
    fields: errors.map((error) => error.field)
  });

  return next(new AppError(400, "Validation failed", errors));
}

module.exports = validate;
