import multer from 'multer';
import { AppError } from '../utils/errors.js';

const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);

const uploader = multer({
  storage: multer.memoryStorage(),
  fileFilter(_req, file, callback) {
    if (!allowedTypes.has(file.mimetype)) {
      return callback(new AppError('INVALID_FILE_TYPE', 'Envie fotos JPEG, PNG ou WebP.', 422));
    }
    return callback(null, true);
  },
  limits: {
    fileSize: 8 * 1024 * 1024,
    files: 6
  }
});

export function uploadVenuePhotos(req, res, next) {
  uploader.fields([
    { name: 'photos', maxCount: 6 },
    { name: 'photos[]', maxCount: 6 }
  ])(req, res, (error) => {
    if (error) return next(error);
    const files = [...(req.files?.photos || []), ...(req.files?.['photos[]'] || [])];
    if (files.length > 6) {
      return next(new AppError('TOO_MANY_PHOTOS', 'Envie no máximo 6 fotos.', 422));
    }
    req.venuePhotos = files;
    return next();
  });
}
