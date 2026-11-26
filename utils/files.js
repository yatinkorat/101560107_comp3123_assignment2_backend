const fs = require("fs/promises");
const path = require("path");
const logger = require("./logger");

const UPLOAD_DIR = path.join(__dirname, "..", "uploads");
const PUBLIC_PREFIX = "/uploads/";

// Public URL path stored in MongoDB for an uploaded file.
function toPublicPath(filename) {
  return `${PUBLIC_PREFIX}${filename}`;
}

// Delete a previously uploaded picture. Accepts either the stored public path
// ("/uploads/abc.png") or a multer file object. Only files directly inside
// the uploads folder can be removed, which blocks path traversal.
async function removeUploadedFile(fileOrPath) {
  if (!fileOrPath) return;

  const name =
    typeof fileOrPath === "string"
      ? fileOrPath.startsWith(PUBLIC_PREFIX)
        ? fileOrPath.slice(PUBLIC_PREFIX.length)
        : null
      : fileOrPath.filename;

  if (!name || name !== path.basename(name)) return;

  const fullPath = path.join(UPLOAD_DIR, name);
  try {
    await fs.unlink(fullPath);
    logger.info("Uploaded file removed", { file: name });
  } catch (error) {
    if (error.code !== "ENOENT") {
      logger.warn("Could not remove uploaded file", { file: name, error: error.message });
    }
  }
}

module.exports = { UPLOAD_DIR, toPublicPath, removeUploadedFile };
