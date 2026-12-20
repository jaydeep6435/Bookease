import { validationMiddleware } from '../middleware/validationMiddleware.js';
import {
  dateTimeError,
  mongoIdError,
  objectErrors,
  optionalStringError,
  paginationErrors,
} from './helpers.js';

const appointmentStatuses = [
  'pending',
  'confirmed',
  'cancelled',
  'completed',
];

export const validateAppointmentId = validationMiddleware((req) => {
  const errors = objectErrors(req.params, 'params', ['appointmentId']);
  if (errors.length > 0) {
    return errors;
  }

  const error = mongoIdError(req.params.appointmentId, 'appointmentId');
  return error ? [error] : [];
});

export const validateCreateAppointment = validationMiddleware((req) => {
  const { body } = req;
  const errors = objectErrors(body, 'body', ['serviceId', 'startAt', 'notes']);
  if (errors.length > 0) {
    return errors;
  }

  const serviceIdError = mongoIdError(body.serviceId, 'serviceId');
  if (serviceIdError) {
    errors.push(serviceIdError);
  }

  const startAtError = dateTimeError(body.startAt, 'startAt', { future: true });
  if (startAtError) {
    errors.push(startAtError);
  }

  const notesError = optionalStringError(body.notes, 'notes', {
    min: 1,
    max: 1000,
  });
  if (notesError) {
    errors.push(notesError);
  }

  return errors;
});

export const validateRescheduleAppointment = validationMiddleware((req) => {
  const { body } = req;
  const errors = objectErrors(body, 'body', ['startAt']);
  if (errors.length > 0) {
    return errors;
  }

  const error = dateTimeError(body.startAt, 'startAt', { future: true });
  return error ? [error] : [];
});

export const validateUpdateAppointment = validationMiddleware((req) => {
  const { body } = req;
  const fields = ['status', 'notes'];
  const errors = objectErrors(body, 'body', fields);
  if (errors.length > 0) {
    return errors;
  }

  if (!fields.some((field) => body[field] !== undefined)) {
    return ['body must include at least one supported field.'];
  }
  if (
    body.status !== undefined &&
    !appointmentStatuses.includes(body.status)
  ) {
    errors.push('status must be pending, confirmed, cancelled, or completed.');
  }
  const notesError = optionalStringError(body.notes, 'notes', {
    min: 1,
    max: 1000,
  });
  if (notesError) {
    errors.push(notesError);
  }

  return errors;
});

export const validateAppointmentListQuery = validationMiddleware((req) => {
  const { query } = req;
  const errors = objectErrors(query, 'query', [
    'page',
    'limit',
    'status',
    'from',
    'to',
  ]);
  if (errors.length > 0) {
    return errors;
  }

  errors.push(...paginationErrors(query));
  if (
    query.status !== undefined &&
    !appointmentStatuses.includes(query.status)
  ) {
    errors.push('status is not a supported appointment status.');
  }

  for (const field of ['from', 'to']) {
    if (query[field] !== undefined) {
      const error = dateTimeError(query[field], field);
      if (error) {
        errors.push(error);
      }
    }
  }
  if (
    query.from !== undefined &&
    query.to !== undefined &&
    Date.parse(query.from) > Date.parse(query.to)
  ) {
    errors.push('from must not be later than to.');
  }

  return errors;
});
