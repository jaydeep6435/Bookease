import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { createdResponse, successResponse } from '../utils/apiResponse.js';
import { User } from '../models/User.js';
import { serialize } from './controllerHelpers.js';

const createToken = (user) =>
  jwt.sign(
    { role: user.role },
    env.JWT_SECRET,
    {
      algorithm: 'HS256',
      subject: String(user._id),
      expiresIn: env.JWT_EXPIRES_IN,
    },
  );

export const register = async (req, res) => {
  const user = await User.create({
    name: req.body.name,
    email: req.body.email,
    password: req.body.password,
    phone: req.body.phone,
  });

  return createdResponse(
    res,
    { user: serialize(user), token: createToken(user) },
    'Account created successfully.',
  );
};

export const login = async (req, res) => {
  const user = await User.findOne({
    email: req.body.email.trim().toLowerCase(),
  }).select('+password');

  if (!user || !(await user.comparePassword(req.body.password))) {
    throw new AppError('Email or password is incorrect.', 401);
  }

  return successResponse(
    res,
    { user: serialize(user), token: createToken(user) },
    'Authenticated successfully.',
  );
};

export const getCurrentUser = async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) {
    throw new AppError('Authentication is no longer valid.', 401);
  }

  return successResponse(res, serialize(user), 'Current user.');
};
