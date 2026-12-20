import { validationMiddleware } from '../middleware/validationMiddleware.js';
import { SUPPORTED_ROLES } from '../middleware/roleMiddleware.js';
import validator from 'validator';
import {
  emailError,
  mongoIdError,
  objectErrors,
  optionalStringError,
  paginationErrors,
  requiredStringError,
} from './helpers.js';

export const validateUserId = validationMiddleware((req) => {
  const errors = objectErrors(req.params, 'params', ['userId']);
  if (errors.length > 0) {
    return errors;
  }

  const error = mongoIdError(req.params.userId, 'userId');
  return error ? [error] : [];
});

export const validateUpdateUser = validationMiddleware((req) => {
  const fields = ['name', 'email', 'phone'];
  const { body } = req;
  const errors = objectErrors(body, 'body', fields);
  if (errors.length > 0) {
    return errors;
  }

  if (!fields.some((field) => body[field] !== undefined)) {
    return ['body must include at least one supported field.'];
  }

  if (body.name !== undefined) {
    errors.push(requiredStringError(body.name, 'name', { min: 2, max: 80 }));
  }
  if (body.email !== undefined) {
    errors.push(emailError(body.email));
  }
  if (body.phone !== undefined) {
    errors.push(optionalStringError(body.phone, 'phone', { min: 7, max: 32 }));
    if (
      typeof body.phone === 'string' &&
      !validator.isMobilePhone(body.phone.trim(), 'any')
    ) {
      errors.push('phone must be a valid phone number.');
    }
  }

  return errors.filter(Boolean);
});

export const validateUserListQuery = validationMiddleware((req) => {
  const { query } = req;
  const errors = objectErrors(query, 'query', [
    'page',
    'limit',
    'search',
    'role',
  ]);
  if (errors.length > 0) {
    return errors;
  }

  errors.push(...paginationErrors(query));
  const searchError = optionalStringError(query.search, 'search', {
    min: 1,
    max: 100,
  });
  if (searchError) {
    errors.push(searchError);
  }
  if (
    query.role !== undefined &&
    !SUPPORTED_ROLES.includes(query.role)
  ) {
    errors.push('role must be customer or admin.');
  }

  return errors;
});
