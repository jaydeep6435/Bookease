import { AppError } from '../utils/AppError.js';

export const SUPPORTED_ROLES = Object.freeze(['customer', 'admin']);

export const roleMiddleware = (...allowedRoles) => {
  if (
    allowedRoles.length === 0 ||
    allowedRoles.some((role) => !SUPPORTED_ROLES.includes(role))
  ) {
    throw new TypeError(
      'roleMiddleware requires one or more supported roles: customer, admin.',
    );
  }

  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication is required.', 401));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError('You do not have permission to do this.', 403));
    }

    return next();
  };
};

export default roleMiddleware;
