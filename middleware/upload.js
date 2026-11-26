const crypto = require("crypto");
const fs = require("fs/promises");
const multer = require("multer");
const config = require("../config/env");
const AppError = require("../utils/AppError");
const logger = require("../utils/logger");
const { UPLOAD_DIR, removeUploadedFile } = require("../utils/files");

// Allowed image types. The extension is chosen by us from the MIME type,
// never copied from the client's file name.
const ALLOWED_TYPES = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp"
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  // Random unique name: no user input in the path, so no traversal or overwrite.
  filename: (req, file, cb) => cb(null, `${crypto.randomUUID()}${ALLOWED_TYPES[file.mimetype]}`)
});

const multerUpload = multer({
  storage,
  limits: {
    fileSize: config.maxUploadMb * 1024 * 1024,
    files: 1,
    fields: 20
  },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_TYPES[file.mimetype]) {
      return cb(new AppError(400, "Profile picture must be a JPEG, PNG, or WebP image."));
    }
    return cb(null, true);
  }
}).single("profile_picture");

// Check the first bytes of the saved file so a renamed .exe or .html with a
// fake image MIME type is rejected.
async function hasImageSignature(filePath) {
  const handle = await fs.open(filePath, "r");
  try {
    const buffer = Buffer.alloc(12);
    await handle.read(buffer, 0, 12, 0);
    const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    const isPng = buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    const isWebp =
      buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
      buffer.subarray(8, 12).toString("ascii") === "WEBP";
    return isJpeg || isPng || isWebp;
  } finally {
    await handle.close();
  }
}

// Wraps multer so its errors become friendly 400 responses.
function uploadProfilePicture(req, res, next) {
  multerUpload(req, res, async (error) => {
    if (error) {
      if (error instanceof multer.MulterError) {
        const message =
          error.code === "LIMIT_FILE_SIZE"
            ? `Profile picture must be ${config.maxUploadMb} MB or smaller.`
            : error.code === "LIMIT_UNEXPECTED_FILE"
              ? "Only one file is allowed, in the 'profile_picture' field."
              : "Invalid file upload.";
        logger.warn("Upload rejected", { reason: error.code, userId: req.user?.id });
        return next(new AppError(400, message));
      }
      logger.warn("Upload rejected", { reason: error.message, userId: req.user?.id });
      return next(error);
    }

    if (req.file) {
      try {
        if (!(await hasImageSignature(req.file.path))) {
          await removeUploadedFile(req.file);
          logger.warn("Upload rejected: content is not a real image", { userId: req.user?.id });
          return next(new AppError(400, "Uploaded file is not a valid JPEG, PNG, or WebP image."));
        }
      } catch (checkError) {
        await removeUploadedFile(req.file);
        return next(checkError);
      }
    }

    return next();
  });
}

module.exports = { uploadProfilePicture, ALLOWED_TYPES };
