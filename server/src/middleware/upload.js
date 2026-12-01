const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const env = require('../config/env');
const ApiError = require('../utils/apiError');

const UPLOADS_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), 'cvsu-leave-uploads')
  : path.resolve(__dirname, '../../uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const ALLOWED_EXTENSIONS = new Set(['.pdf', '.jpg', '.jpeg', '.png']);
const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png',
]);

function detectFileSignature(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 4) {
    return null;
  }
  // PDF: %PDF (0x25 0x50 0x44 0x46)
  if (
    buffer[0] === 0x25 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x44 &&
    buffer[3] === 0x46
  ) {
    return { mime: 'application/pdf', ext: '.pdf' };
  }
  // JPEG: 0xFF 0xD8 0xFF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mime: 'image/jpeg', ext: '.jpg' };
  }
  // PNG: 0x89 0x50 0x4E 0x47 0x0D 0x0A 0x1A 0x0A
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { mime: 'image/png', ext: '.png' };
  }
  return null;
}

const multerInstance = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: env.maxUploadMb * 1024 * 1024,
    files: 1,
  },
});

function uploadSupportingDocument(fieldName = 'document') {
  const singleUpload = multerInstance.single(fieldName);

  return function handleDocumentUpload(req, res, next) {
    singleUpload(req, res, (err) => {
      if (err) {
        if (err instanceof multer.MulterError) {
          if (err.code === 'LIMIT_FILE_SIZE') {
            return next(
              new ApiError(
                413,
                `Uploaded file exceeds the maximum allowed size of ${env.maxUploadMb} MB.`,
                [
                  {
                    field: fieldName,
                    message: `File size must not exceed ${env.maxUploadMb} MB.`,
                  },
                ]
              )
            );
          }
          return next(
            new ApiError(400, `File upload error: ${err.message}`, [
              { field: fieldName, message: err.message },
            ])
          );
        }
        return next(err);
      }

      if (!req.file) {
        return next();
      }

      const originalName = path.basename(String(req.file.originalname || 'document'));
      const ext = path.extname(originalName).toLowerCase();
      const mime = String(req.file.mimetype || '').toLowerCase();

      if (!ALLOWED_EXTENSIONS.has(ext) || !ALLOWED_MIME_TYPES.has(mime)) {
        return next(
          new ApiError(
            415,
            'Unsupported file type. Only PDF, JPG, JPEG, and PNG files are allowed.',
            [
              {
                field: fieldName,
                message: 'Only PDF, JPG, JPEG, and PNG documents are accepted.',
              },
            ]
          )
        );
      }

      const signature = detectFileSignature(req.file.buffer);
      if (!signature) {
        return next(
          new ApiError(
            415,
            'File content does not match a valid PDF, JPEG, or PNG file signature.',
            [
              {
                field: fieldName,
                message:
                  'Invalid file signature (magic bytes). Please upload a genuine PDF, JPG, or PNG file.',
              },
            ]
          )
        );
      }

      const isPdfMatch = signature.ext === '.pdf' && ext === '.pdf';
      const isJpgMatch =
        signature.ext === '.jpg' && (ext === '.jpg' || ext === '.jpeg');
      const isPngMatch = signature.ext === '.png' && ext === '.png';

      if (!isPdfMatch && !isJpgMatch && !isPngMatch) {
        return next(
          new ApiError(
            415,
            'File extension does not match the actual file content signature.',
            [
              {
                field: fieldName,
                message: 'File extension and content signature mismatch.',
              },
            ]
          )
        );
      }

      const randomFilename = `${crypto.randomUUID()}${signature.ext}`;
      const destinationPath = path.join(UPLOADS_DIR, randomFilename);
      fs.writeFileSync(destinationPath, req.file.buffer);

      req.uploadedDocument = {
        filename: randomFilename,
        originalName: originalName.slice(0, 180),
        mimeType: signature.mime,
        size: req.file.size,
      };

      return next();
    });
  };
}

function removeUploadedFileIfExists(filename) {
  if (!filename || filename === 'seed-sample-supporting-document.pdf') {
    return;
  }
  const safeBasename = path.basename(filename);
  const fullPath = path.join(UPLOADS_DIR, safeBasename);
  try {
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
    }
  } catch (_err) {
    // Ignore file cleanup errors
  }
}

module.exports = {
  UPLOADS_DIR,
  uploadSupportingDocument,
  removeUploadedFileIfExists,
  detectFileSignature,
};
