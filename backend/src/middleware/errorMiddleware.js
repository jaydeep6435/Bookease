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

  if (error?.code === 11000) {
    return errorResponse(
      res,
      new AppError('A record with these values already exists.', 409),
      409,
    );
  }

  if (error?.name === 'ValidationError' || error?.name === 'CastError') {
    return errorResponse(
      res,
      new AppError('Request data failed validation.', 400),
      400,
    );
  }

  const isClientError =
    error instanceof AppError &&
    error.isOperational &&
    Number.isInteger(error.statusCode) &&
    error.statusCode >= 400 &&
    error.statusCode < 500;
  const isExposedServiceError =
    error instanceof AppError &&
    error.isOperational &&
    error.expose === true &&
    error.statusCode === 503;

  if (isClientError || isExposedServiceError) {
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
