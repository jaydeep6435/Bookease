import { AppError } from '../utils/AppError.js';

export const validationMiddleware = (validate) => {
  if (typeof validate !== 'function') {
    throw new TypeError('validationMiddleware requires a validation function.');
  }

  return (req, res, next) => {
    const errors = validate(req);

    if (!Array.isArray(errors)) {
      return next(
        new TypeError('Request validators must return an array of errors.'),
      );
    }

    if (errors.length > 0) {
      return next(new AppError(errors.join(' '), 400));
    }

    return next();
  };
};

export default validationMiddleware;
