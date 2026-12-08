import multer from 'multer';
import { HttpError } from '../utils/httpError.js';

// The first bytes of a file reveal its real type. The name and the
// Content-Type header are chosen by the client and cannot be trusted.
function detectType(buffer) {
  const hex = buffer.subarray(0, 12).toString('hex');
  if (hex.startsWith('ffd8ff')) return { ext: 'jpg', mime: 'image/jpeg' };
  if (hex.startsWith('89504e470d0a1a0a')) return { ext: 'png', mime: 'image/png' };
  if (hex.startsWith('47494638')) return { ext: 'gif', mime: 'image/gif' };
  if (hex.startsWith('52494646') && hex.slice(16) === '57454250') return { ext: 'webp', mime: 'image/webp' };
  if (hex.startsWith('25504446')) return { ext: 'pdf', mime: 'application/pdf' };
  return null;
}

const parser = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1 } });

export function singleFile(fieldName, { allowPdf = false, optional = false } = {}) {
  const check = (req, res, next) => {
    if (!req.file) {
      if (optional) return next();
      throw new HttpError(400, 'Choose a file to upload');
    }
    const type = detectType(req.file.buffer);
    if (!type || (type.ext === 'pdf' && !allowPdf)) {
      throw new HttpError(400, allowPdf ? 'Only JPG, PNG, GIF, WEBP or PDF files are allowed' : 'Only JPG, PNG, GIF or WEBP images are allowed');
    }
    req.file.detected = type;
    next();
  };
  return [parser.single(fieldName), check];
}
