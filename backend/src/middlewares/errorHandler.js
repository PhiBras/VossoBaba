import { AppError } from '../utils/errors.js';

export function notFound(req, _res, next) {
  const error = new Error(`Rota não encontrada: ${req.method} ${req.originalUrl}`);
  error.status = 404;
  error.code = 'NOT_FOUND';
  next(error);
}

export function errorHandler(error, _req, res, _next) {
  const isMulterError = error.name === 'MulterError';
  const status = isMulterError
    ? (error.code === 'LIMIT_FILE_SIZE' ? 413 : 400)
    : (error.status || error.statusCode || 500);
  let code = isMulterError
    ? (error.code === 'LIMIT_FILE_SIZE' ? 'FILE_TOO_LARGE' : 'INVALID_UPLOAD')
    : (error.code || 'INTERNAL_ERROR');
  let safeMessage = error.message;

  if (isMulterError) {
    safeMessage = error.code === 'LIMIT_FILE_SIZE'
      ? error.field === 'avatar'
        ? 'A foto de perfil deve ter no máximo 5 MB.'
        : 'Cada foto deve ter no máximo 8 MB.'
      : 'O envio das fotos excede os limites permitidos.';
  }
  if (error instanceof SyntaxError && 'body' in error) {
    code = 'INVALID_JSON';
    safeMessage = 'O corpo da requisição não é um JSON válido.';
  }

  const message = status >= 500 && !(error instanceof AppError)
    ? 'Ocorreu um erro interno.'
    : (safeMessage || 'Não foi possível concluir a operação.');

  res.status(status).json({
    error: {
      code,
      message,
      ...(error.details ? { details: error.details } : {})
    }
  });
}
