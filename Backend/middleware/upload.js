const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const AppError = require('../utils/AppError');
const { env } = require('../config/env');

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);

// Resolve the persistent uploads root relative to the project root,
// not the current working directory, so it works from any launch path.
const UPLOADS_ROOT = path.resolve(__dirname, '..', 'uploads');

const getVehicleDir = (tenantId) => {
  const safe = String(tenantId || 'shared')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 100) || 'shared';
  return path.join(UPLOADS_ROOT, 'vehicles', safe);
};

const diskStorage = multer.diskStorage({
  destination(_req, _file, cb) {
    const tenantId = _req.tenantId || 'shared';
    const dir = getVehicleDir(tenantId);
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename(_req, file, cb) {
    const ext = ALLOWED_EXTENSIONS.has(
      path.extname(file.originalname).toLowerCase()
    )
      ? path.extname(file.originalname).toLowerCase()
      : '.jpg';
    cb(null, `${crypto.randomUUID()}${ext}`);
  },
});

const fileFilter = (_req, file, cb) => {
  const ext = path.extname(file.originalname || '').toLowerCase();
  if (!ALLOWED_MIME_TYPES.has(file.mimetype) || !ALLOWED_EXTENSIONS.has(ext)) {
    return cb(
      new AppError(
        'Only JPEG, PNG, and WebP images are allowed',
        400,
        'INVALID_FILE_TYPE'
      )
    );
  }
  return cb(null, true);
};

const uploadVehicleImages = multer({
  storage: diskStorage,
  fileFilter,
  limits: {
    fileSize: env.maxFileSizeBytes,
    files: 10,
  },
});

module.exports = { uploadVehicleImages };
