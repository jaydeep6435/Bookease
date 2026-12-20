import { AppError } from '../utils/AppError.js';
import { errorResponse } from '../utils/apiResponse.js';

export const errorMiddleware = (error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  if (error?.type === 'entity.parse.failed') {
    return errorResponse(
      res,
      new AppError('Invalid JSON request body.', 400),
      400,
    );
  }

  const isClientError =
    error instanceof AppError &&
    error.isOperational &&
    Number.isInteger(error.statusCode) &&
    error.statusCode >= 400 &&
    error.statusCode < 500;

  if (isClientError) {
    return errorResponse(res, error, error.statusCode);
  }

  console.error('Unhandled request error.');
  return errorResponse(
    res,
    new AppError('Internal server error.', 500),
    500,
  );
};

export default errorMiddleware;
