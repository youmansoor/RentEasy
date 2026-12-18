
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const AppError = require('../utils/AppError');
const { env } = require('../config/env');

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

const ALLOWED_EXTENSIONS = new Set([
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
]);

// Keep tenant folders separate in Vercel Blob.
const getTenantFolder = (tenantId) => {
  const safeTenantId = String(tenantId || 'shared')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 100);

  return safeTenantId || 'shared';
};

// Custom Multer storage engine.
// Files are uploaded directly to Vercel Blob instead of local disk.
const blobStorage = {
  _handleFile(req, file, cb) {
    const chunks = [];
    let settled = false;

    file.stream.on('data', (chunk) => {
      chunks.push(chunk);
    });

    file.stream.once('error', (error) => {
      if (settled) return;
      settled = true;
      cb(error);
    });

    file.stream.once('end', async () => {
      if (settled) return;

      if (file.stream.truncated) {
        settled = true;
        return cb(
          new multer.MulterError('LIMIT_FILE_SIZE', file.fieldname)
        );
      }

      try {
        const buffer = Buffer.concat(chunks);

        if (!buffer.length) {
          throw new AppError(
            'Uploaded image is empty',
            400,
            'EMPTY_FILE'
          );
        }

        const ext = path.extname(
          file.originalname || ''
        ).toLowerCase();

        const safeExt = ALLOWED_EXTENSIONS.has(ext)
          ? ext
          : '.jpg';

        const tenantFolder = getTenantFolder(req.tenantId);

        const pathname =
          `vehicles/${tenantFolder}/${crypto.randomUUID()}${safeExt}`;

        // Lazy import supports this CommonJS backend.
        const { put } = await import('@vercel/blob');

        const blob = await put(pathname, buffer, {
          access: 'public',
          addRandomSuffix: false,
          contentType: file.mimetype,
          cacheControlMaxAge: 60 * 60 * 24 * 30,
        });

        settled = true;

        // Keep familiar Multer properties while exposing the cloud URL.
        cb(null, {
          destination: 'vercel-blob',
          filename: path.basename(blob.pathname),
          path: blob.url,
          url: blob.url,
          pathname: blob.pathname,
          downloadUrl: blob.downloadUrl,
          size: buffer.length,
          contentType: blob.contentType,
        });
      } catch (error) {
        settled = true;
        cb(error);
      }
    });
  },

  // Remove an uploaded Blob if Multer needs to clean up.
  _removeFile(_req, file, cb) {
    if (!file.pathname) {
      return cb(null);
    }

    import('@vercel/blob')
      .then(({ del }) => del(file.pathname))
      .then(() => cb(null))
      .catch(cb);
  },
};

const fileFilter = (_req, file, cb) => {
  const ext = path.extname(
    file.originalname || ''
  ).toLowerCase();

  if (
    !ALLOWED_MIME_TYPES.has(file.mimetype) ||
    !ALLOWED_EXTENSIONS.has(ext)
  ) {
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
  storage: blobStorage,
  fileFilter,
  limits: {
    fileSize: env.maxFileSizeBytes,
    files: 10,
  },
});

module.exports = {
  uploadVehicleImages,
};
