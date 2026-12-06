import multer from 'multer';
import { AppError } from '../utils/errors.js';

const storage = multer.memoryStorage();

const fileFilter = (_req, file, next) => {
  const allowed = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowed.includes(file.mimetype)) {
    return next(new AppError('INVALID_FILE_TYPE', 'Envie uma imagem JPEG, PNG ou WebP.', 422));
  }
  next(null, true);
};

export const uploadAvatar = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024, files: 1 }
});
