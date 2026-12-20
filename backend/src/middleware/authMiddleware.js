import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { SUPPORTED_ROLES } from './roleMiddleware.js';

const invalidTokenError = () =>
  new AppError('Invalid or expired authentication token.', 401);

export const authMiddleware = (req, res, next) => {
  const authorization = req.get('authorization');
  const match =
    typeof authorization === 'string'
      ? /^Bearer\s+([^\s]+)$/i.exec(authorization)
      : null;

  if (!authorization) {
    return next(new AppError('Authentication is required.', 401));
  }

  if (!match) {
    return next(invalidTokenError());
  }

  try {
    const payload = jwt.verify(match[1], env.JWT_SECRET, {
      algorithms: ['HS256'],
    });

    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      return next(invalidTokenError());
    }

    const userId = payload.sub || payload.id || payload._id || payload.userId;
    if (
      typeof userId !== 'string' ||
      userId.trim() === '' ||
      !SUPPORTED_ROLES.includes(payload.role) ||
      !Number.isInteger(payload.exp)
    ) {
      return next(invalidTokenError());
    }

    req.user = { ...payload, id: userId };
    return next();
  } catch {
    return next(invalidTokenError());
  }
};

export default authMiddleware;
