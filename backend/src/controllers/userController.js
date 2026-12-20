import { AppError } from '../utils/AppError.js';
import { successResponse } from '../utils/apiResponse.js';
import { User } from '../models/User.js';
import { serialize } from './controllerHelpers.js';

export const getCurrentUser = async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) {
    throw new AppError('User was not found.', 404);
  }

  return successResponse(res, serialize(user), 'Current user.');
};

export const updateCurrentUser = async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) {
    throw new AppError('User was not found.', 404);
  }

  for (const field of ['name', 'email', 'phone']) {
    if (req.body[field] !== undefined) {
      user[field] = req.body[field];
    }
  }
  await user.save();

  return successResponse(res, serialize(user), 'Profile updated.');
};
