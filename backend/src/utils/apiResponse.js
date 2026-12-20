export const successResponse = (res, data, message, statusCode = 200) => {
  res.status(statusCode).json({
    success: true,
    data,
    message,
  });
};

export const errorResponse = (
  res,
  error,
  statusCode = error.statusCode || 500,
) => {
  res.status(statusCode).json({
    success: false,
    error: error.message || 'Internal Server Error',
    message: error.message || 'Something went wrong',
  });
};

export const notFoundResponse = (res, message = 'Not Found') => {
  res.status(404).json({
    success: false,
    message,
  });
};

export const createdResponse = (res, data, message = 'Created successfully') => {
  res.status(201).json({
    success: true,
    data,
    message,
  });
};