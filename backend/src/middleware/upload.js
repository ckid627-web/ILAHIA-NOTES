import multer from 'multer';
import { env } from '../config/env.js';
import { AppError } from './errorHandler.js';

const PDF_MAGIC = Buffer.from('%PDF-');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: env.storage.maxPdfBytes,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const extOk = file.originalname.toLowerCase().endsWith('.pdf');
    if (!extOk) {
      return cb(new AppError(400, 'Only PDF files (.pdf) are allowed.'));
    }
    return cb(null, true);
  },
});

export const singlePdfUpload = upload.single('file');

/**
 * Verifies the actual file bytes start with "%PDF-" (does not trust filename or browser MIME alone).
 */
export function validatePdfContent(req, _res, next) {
  if (!req.file || !req.file.buffer) {
    return next(new AppError(400, 'A PDF file is required.'));
  }

  const { buffer, size } = req.file;
  if (size === 0 || buffer.length < PDF_MAGIC.length) {
    return next(new AppError(400, 'Uploaded file is empty or invalid.'));
  }

  if (!buffer.subarray(0, PDF_MAGIC.length).equals(PDF_MAGIC)) {
    return next(new AppError(400, 'File content is not a valid PDF document.'));
  }

  return next();
}
