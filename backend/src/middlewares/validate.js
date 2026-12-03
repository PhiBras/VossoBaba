import { AppError } from '../utils/errors.js';

export function validate(schema) {
  return (req, _res, next) => {
    const parsed = schema.safeParse({
      body: req.body,
      params: req.params,
      query: req.query
    });

    if (!parsed.success) {
      return next(new AppError(
        'VALIDATION_ERROR',
        'Os dados enviados são inválidos.',
        422,
        parsed.error.flatten()
      ));
    }

    req.validated = parsed.data;
    return next();
  };
}
