import { validationMiddleware } from '../middleware/validationMiddleware.js';
import {
  emailError,
  objectErrors,
  optionalStringError,
  requiredStringError,
} from './helpers.js';

const registrationFields = ['name', 'email', 'password', 'phone'];

export const validateRegister = validationMiddleware((req) => {
  const { body } = req;
  const errors = objectErrors(body, 'body', registrationFields);
  if (errors.length > 0) {
    return errors;
  }

  errors.push(
    requiredStringError(body.name, 'name', { min: 2, max: 80 }),
    emailError(body.email),
  );

  const passwordError = requiredStringError(body.password, 'password', {
    min: 8,
    max: 128,
    trim: false,
  });
  if (passwordError && typeof body.password === 'string') {
    errors.push(
      body.password.trim()
        ? passwordError
        : 'password is required.',
    );
  } else if (passwordError) {
    errors.push(passwordError);
  }

  const phoneError = optionalStringError(body.phone, 'phone', {
    min: 7,
    max: 32,
  });
  if (phoneError) {
    errors.push(phoneError);
  }

  return errors.filter(Boolean);
});

export const validateLogin = validationMiddleware((req) => {
  const { body } = req;
  const errors = objectErrors(body, 'body', ['email', 'password']);
  if (errors.length > 0) {
    return errors;
  }

  errors.push(
    emailError(body.email),
    requiredStringError(body.password, 'password', {
      min: 1,
      max: 128,
      trim: false,
    }),
  );

  return errors.filter(Boolean);
});
