import validator from 'validator';

export const isRecord = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

export const objectErrors = (value, source, allowedFields) => {
  if (!isRecord(value)) {
    return [`${source} must be an object.`];
  }

  if (Object.keys(value).some((field) => !allowedFields.includes(field))) {
    return [`${source} contains unsupported fields.`];
  }

  return [];
};

export const requiredStringError = (
  value,
  field,
  { min = 1, max = 255, trim = true } = {},
) => {
  if (typeof value !== 'string') {
    return `${field} must be a string.`;
  }

  const candidate = trim ? value.trim() : value;
  if (candidate.length < min || candidate.length > max) {
    return `${field} must be between ${min} and ${max} characters.`;
  }

  return null;
};

export const optionalStringError = (value, field, options) =>
  value === undefined ? null : requiredStringError(value, field, options);

export const emailError = (value, field = 'email') => {
  const stringError = requiredStringError(value, field, { max: 254 });
  if (stringError) {
    return stringError;
  }

  return validator.isEmail(value.trim()) ? null : `${field} must be valid.`;
};

export const mongoIdError = (value, field) =>
  typeof value === 'string' && validator.isMongoId(value)
    ? null
    : `${field} must be a valid ID.`;

export const paginationErrors = (query) => {
  const errors = [];

  for (const [field, min, max] of [
    ['page', 1, 1000000],
    ['limit', 1, 100],
  ]) {
    if (
      query[field] !== undefined &&
      (typeof query[field] !== 'string' ||
        !validator.isInt(query[field], { min, max }))
    ) {
      errors.push(`${field} must be an integer between ${min} and ${max}.`);
    }
  }

  return errors;
};

export const queryNumberError = (value, field) => {
  if (
    typeof value !== 'string' ||
    !validator.isFloat(value, { min: 0 }) ||
    !Number.isFinite(Number(value))
  ) {
    return `${field} must be a non-negative number.`;
  }

  return null;
};

export const dateTimeError = (value, field, { future = false } = {}) => {
  const hasTimezone =
    typeof value === 'string' && /(?:Z|[+-]\d{2}:\d{2})$/i.test(value);

  if (
    !hasTimezone ||
    !validator.isISO8601(value, { strict: true, strictSeparator: true })
  ) {
    return `${field} must be an ISO-8601 date-time with a timezone.`;
  }

  if (future && Date.parse(value) <= Date.now()) {
    return `${field} must be in the future.`;
  }

  return null;
};
