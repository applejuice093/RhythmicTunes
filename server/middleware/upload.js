const multer = require("multer");
const path = require("path");
const fs = require("fs");

const uploadDir = path.join(__dirname, "..", "uploads");
const audioDir = path.join(uploadDir, "audio");
const coverDir = path.join(uploadDir, "covers");

[uploadDir, audioDir, coverDir].forEach((dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

// Saved files get a server-generated name (timestamp + random number) plus the
// original extension, so client-supplied names never reach the filesystem.
const createStorage = (destinationDir) =>
  multer.diskStorage({
    destination: (req, file, cb) => cb(null, destinationDir),
    filename: (req, file, cb) => {
      const unique = Date.now() + "-" + Math.round(Math.random() * 1e6);
      const ext = path.extname(file.originalname).toLowerCase();
      cb(null, `${unique}${ext}`);
    },
  });

const audioStorage = createStorage(audioDir);
const coverStorage = createStorage(coverDir);

const unsupportedFormatError = (message) => {
  const error = new Error(message);
  error.status = 400;
  return error;
};

const AUDIO_EXTENSIONS = [".mp3", ".wav", ".ogg", ".m4a", ".flac", ".aac", ".webm"];
const IMAGE_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp", ".gif"];

const audioFilter = (req, file, cb) => {
  const allowed = AUDIO_EXTENSIONS;
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowed.includes(ext)) {
    cb(null, true);
  } else {
    cb(unsupportedFormatError(`Audio format '${ext}' not supported. Use: ${allowed.join(", ")}`));
  }
};

const imageFilter = (req, file, cb) => {
  const allowed = IMAGE_EXTENSIONS;
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowed.includes(ext)) {
    cb(null, true);
  } else {
    cb(unsupportedFormatError(`Image format '${ext}' not supported. Use: ${allowed.join(", ")}`));
  }
};

const uploadAudio = multer({
  storage: audioStorage,
  fileFilter: audioFilter,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50 MB
});

const uploadCover = multer({
  storage: coverStorage,
  fileFilter: imageFilter,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
});

module.exports = {
  AUDIO_EXTENSIONS,
  IMAGE_EXTENSIONS,
  audioFilter,
  imageFilter,
  uploadAudio,
  uploadCover,
};
