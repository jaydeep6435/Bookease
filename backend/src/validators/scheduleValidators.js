import { validationMiddleware } from '../middleware/validationMiddleware.js';
import {
  isRecord,
  mongoIdError,
  objectErrors,
  paginationErrors,
} from './helpers.js';

const weekdays = new Set([
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
]);
const timePattern = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const scheduleFields = ['availableDays', 'timeSlots', 'isAvailable'];

const timeToMinutes = (time) => {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
};

const scheduleBodyErrors = (body, { partial = false } = {}) => {
  const errors = objectErrors(body, 'body', scheduleFields);
  if (errors.length > 0) {
    return errors;
  }

  if (
    partial &&
    !scheduleFields.some((field) => body[field] !== undefined)
  ) {
    return ['body must include at least one supported field.'];
  }

  if (!partial || body.availableDays !== undefined) {
    if (
      !Array.isArray(body.availableDays) ||
      body.availableDays.length === 0 ||
      body.availableDays.length > 7 ||
      body.availableDays.some(
        (day) => typeof day !== 'string' || !weekdays.has(day),
      ) ||
      new Set(body.availableDays).size !== body.availableDays.length
    ) {
      errors.push('availableDays must contain unique weekday names.');
    }
  }

  if (!partial || body.timeSlots !== undefined) {
    if (
      !Array.isArray(body.timeSlots) ||
      body.timeSlots.length === 0 ||
      body.timeSlots.length > 100
    ) {
      errors.push('timeSlots must be a non-empty array.');
    } else {
      const slots = [];

      for (const slot of body.timeSlots) {
        const slotErrors = objectErrors(
          slot,
          'time slot',
          ['startTime', 'endTime', 'isAvailable'],
        );
        if (slotErrors.length > 0) {
          errors.push(...slotErrors);
          continue;
        }

        if (
          typeof slot.startTime !== 'string' ||
          !timePattern.test(slot.startTime) ||
          typeof slot.endTime !== 'string' ||
          !timePattern.test(slot.endTime) ||
          timeToMinutes(slot.endTime) <= timeToMinutes(slot.startTime)
        ) {
          errors.push('Each time slot must have a valid start and end time.');
          continue;
        }
        if (
          slot.isAvailable !== undefined &&
          typeof slot.isAvailable !== 'boolean'
        ) {
          errors.push('time slot isAvailable must be a boolean.');
        }

        slots.push(slot);
      }

      const orderedSlots = [...slots].sort(
        (left, right) =>
          timeToMinutes(left.startTime) - timeToMinutes(right.startTime),
      );
      if (
        orderedSlots.some(
          (slot, index) =>
            index > 0 &&
            timeToMinutes(slot.startTime) <
              timeToMinutes(orderedSlots[index - 1].endTime),
        )
      ) {
        errors.push('timeSlots must not overlap.');
      }
    }
  }

  if (
    body.isAvailable !== undefined &&
    typeof body.isAvailable !== 'boolean'
  ) {
    errors.push('isAvailable must be a boolean.');
  }

  return errors;
};

export const validateScheduleId = validationMiddleware((req) => {
  const errors = objectErrors(req.params, 'params', ['scheduleId']);
  if (errors.length > 0) {
    return errors;
  }

  const error = mongoIdError(req.params.scheduleId, 'scheduleId');
  return error ? [error] : [];
});

export const validateCreateSchedule = validationMiddleware((req) =>
  scheduleBodyErrors(req.body),
);

export const validateUpdateSchedule = validationMiddleware((req) =>
  scheduleBodyErrors(req.body, { partial: true }),
);

export const validateScheduleListQuery = validationMiddleware((req) => {
  const { query } = req;
  const errors = objectErrors(query, 'query', [
    'provider',
    'day',
    'page',
    'limit',
  ]);
  if (errors.length > 0) {
    return errors;
  }

  errors.push(...paginationErrors(query));
  if (query.provider !== undefined) {
    const error = mongoIdError(query.provider, 'provider');
    if (error) {
      errors.push(error);
    }
  }
  if (query.day !== undefined && !weekdays.has(query.day)) {
    errors.push('day must be a valid weekday.');
  }

  return errors;
});
