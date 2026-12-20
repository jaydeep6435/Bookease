import { validationMiddleware } from '../middleware/validationMiddleware.js';
import {
  mongoIdError,
  objectErrors,
  optionalStringError,
  paginationErrors,
  queryNumberError,
  requiredStringError,
} from './helpers.js';

const serviceFields = ['name', 'description', 'duration', 'price', 'category'];

const serviceFieldErrors = (body, { partial = false } = {}) => {
  const errors = [];
  const required = (field) => !partial || body[field] !== undefined;

  if (required('name')) {
    errors.push(
      partial
        ? optionalStringError(body.name, 'name', { min: 2, max: 120 })
        : requiredStringError(body.name, 'name', { min: 2, max: 120 }),
    );
  }
  if (required('description')) {
    errors.push(
      partial
        ? optionalStringError(body.description, 'description', {
            min: 1,
            max: 2000,
          })
        : requiredStringError(body.description, 'description', {
            min: 1,
            max: 2000,
          }),
    );
  }
  if (required('duration')) {
    if (!Number.isInteger(body.duration) || body.duration < 5 || body.duration > 1440) {
      errors.push('duration must be an integer between 5 and 1440 minutes.');
    }
  }
  if (required('price')) {
    if (
      typeof body.price !== 'number' ||
      !Number.isFinite(body.price) ||
      body.price < 0
    ) {
      errors.push('price must be a non-negative number.');
    }
  }
  if (body.category !== undefined) {
    errors.push(
      optionalStringError(body.category, 'category', { min: 1, max: 80 }),
    );
  }

  return errors.filter(Boolean);
};

export const validateServiceId = validationMiddleware((req) => {
  const errors = objectErrors(req.params, 'params', ['serviceId']);
  if (errors.length > 0) {
    return errors;
  }

  const error = mongoIdError(req.params.serviceId, 'serviceId');
  return error ? [error] : [];
});

export const validateCreateService = validationMiddleware((req) => {
  const errors = objectErrors(req.body, 'body', serviceFields);
  if (errors.length > 0) {
    return errors;
  }

  return serviceFieldErrors(req.body);
});

export const validateUpdateService = validationMiddleware((req) => {
  const errors = objectErrors(req.body, 'body', serviceFields);
  if (errors.length > 0) {
    return errors;
  }

  if (!serviceFields.some((field) => req.body[field] !== undefined)) {
    return ['body must include at least one supported field.'];
  }

  return serviceFieldErrors(req.body, { partial: true });
});

export const validateServiceListQuery = validationMiddleware((req) => {
  const { query } = req;
  const errors = objectErrors(query, 'query', [
    'page',
    'limit',
    'search',
    'category',
    'minPrice',
    'maxPrice',
  ]);
  if (errors.length > 0) {
    return errors;
  }

  errors.push(...paginationErrors(query));
  for (const field of ['search', 'category']) {
    const error = optionalStringError(query[field], field, {
      min: 1,
      max: field === 'search' ? 100 : 80,
    });
    if (error) {
      errors.push(error);
    }
  }
  for (const field of ['minPrice', 'maxPrice']) {
    if (query[field] !== undefined) {
      const error = queryNumberError(query[field], field);
      if (error) {
        errors.push(error);
      }
    }
  }
  if (
    query.minPrice !== undefined &&
    query.maxPrice !== undefined &&
    Number(query.minPrice) > Number(query.maxPrice)
  ) {
    errors.push('minPrice must not exceed maxPrice.');
  }

  return errors;
});
