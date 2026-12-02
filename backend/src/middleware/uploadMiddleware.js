const path = require("path");
const fs = require("fs");
const multer = require("multer");
const { v4: uuidv4 } = require("uuid");
const appConfig = require("../config/appConfig");
const environment = require("../config/environment");
const { AppError } = require("../utils/apiResponse");

const uploadRoot = path.resolve(process.cwd(), appConfig.uploadDir);
if (!fs.existsSync(uploadRoot)) {
  fs.mkdirSync(uploadRoot, { recursive: true });
}

const storage = multer.diskStorage({
  destination(_req, _file, cb) {
    cb(null, uploadRoot);
  },
  filename(_req, file, cb) {
    const ext = path.extname(file.originalname || "").toLowerCase();
    cb(null, `${uuidv4()}${ext}`);
  },
});

function fileFilter(_req, file, cb) {
  const extension = path.extname(file.originalname || "").toLowerCase();
  if (appConfig.allowedUploadMimeTypes.includes(file.mimetype) && [".txt", ".pdf", ".docx"].includes(extension)) {
    return cb(null, true);
  }
  return cb(new AppError("Upload a TXT, PDF, or DOCX document.", 400, "invalid_file_type"));
}

const uploadDocument = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: environment.storage.maxFileSizeMb * 1024 * 1024,
  },
});

module.exports = { uploadDocument };

