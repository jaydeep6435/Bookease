import dns from 'node:dns';
import mongoose from 'mongoose';
import { env } from './env.js';

export const configureDns = () => {
  if (env.NODE_ENV === 'production' || env.DNS_SERVERS.length === 0) {
    return;
  }

  try {
    dns.setServers(env.DNS_SERVERS);
  } catch {
    throw new Error(
      'Invalid DNS_SERVERS: unable to configure development DNS servers.',
    );
  }
};

const getMongoErrorCause = (error) => {
  let cause = error;
  let informativeCause = error;
  const seen = new Set();

  while (
    cause &&
    typeof cause === 'object' &&
    cause.cause &&
    !seen.has(cause.cause)
  ) {
    seen.add(cause);
    cause = cause.cause;
    if (
      typeof cause === 'string' ||
      (typeof cause === 'object' &&
        (Boolean(cause.message) || cause.code !== undefined))
    ) {
      informativeCause = cause;
    }
  }

  return informativeCause;
};

const getSensitiveValues = (additionalSensitiveValues = []) => {
  const values = [
    env.MONGO_URI,
    env.JWT_SECRET,
    ...additionalSensitiveValues,
  ];

  try {
    const uri = new URL(env.MONGO_URI);
    values.push(uri.username, uri.password);

    for (const value of [uri.username, uri.password]) {
      if (value) {
        try {
          values.push(decodeURIComponent(value));
        } catch {
          values.push(value);
        }
      }
    }
  } catch {
    values.push(env.MONGO_URI);
  }

  return [...new Set(values.filter(Boolean))].sort(
    (first, second) => second.length - first.length,
  );
};

const sanitizeMongoMessage = (message, additionalSensitiveValues = []) => {
  let sanitized = String(message || 'Unknown MongoDB connection error.');

  for (const secret of getSensitiveValues(additionalSensitiveValues)) {
    sanitized = sanitized.split(secret).join('[REDACTED]');
  }

  return sanitized
    .replace(/mongodb(?:\+srv)?:\/\/[^\s"'<>]+/gi, '[REDACTED MONGODB URI]')
    .replace(
      /(password|passwd|pwd)\s*[:=]\s*(['"]?)[^\s,;'"`]+/gi,
      '$1=[REDACTED]',
    )
    .replace(/[\r\n]+/g, ' ')
    .slice(0, 500);
};

const getServerFailureSummaries = (error, additionalSensitiveValues) => {
  const servers = error?.reason?.servers;
  if (!(servers instanceof Map)) {
    return [];
  }

  const summaries = [...servers.values()]
    .map((server) => {
      if (!server?.error) {
        return null;
      }

      const cause = getMongoErrorCause(server.error);
      const name =
        typeof cause?.name === 'string' &&
        /^[A-Za-z][A-Za-z0-9_.-]{0,79}$/.test(cause.name)
          ? sanitizeMongoMessage(cause.name, additionalSensitiveValues)
          : 'Error';
      const code =
        typeof cause?.code === 'number' && Number.isFinite(cause.code)
          ? String(cause.code)
          : typeof cause?.code === 'string' &&
              /^[A-Za-z0-9_.-]{1,80}$/.test(cause.code)
            ? sanitizeMongoMessage(cause.code, additionalSensitiveValues)
            : 'N/A';

      return `${name} (code=${code}): ${sanitizeMongoMessage(cause?.message, additionalSensitiveValues)}`;
    })
    .filter(Boolean);

  return [...new Set(summaries)].slice(0, 3);
};

export const formatMongoConnectionError = (
  error,
  additionalSensitiveValues = [],
) => {
  const cause = getMongoErrorCause(error);
  const name =
    typeof cause?.name === 'string' &&
    /^[A-Za-z][A-Za-z0-9_.-]{0,79}$/.test(cause.name)
      ? sanitizeMongoMessage(cause.name, additionalSensitiveValues)
      : typeof cause === 'string'
        ? 'Error'
        : 'MongoDBError';
  const code =
    typeof cause?.code === 'number' && Number.isFinite(cause.code)
      ? String(cause.code)
      : typeof cause?.code === 'string' &&
          /^[A-Za-z0-9_.-]{1,80}$/.test(cause.code)
        ? sanitizeMongoMessage(cause.code, additionalSensitiveValues)
        : 'N/A';

  const message = typeof cause === 'string' ? cause : cause?.message;
  const serverFailures = getServerFailureSummaries(
    cause,
    additionalSensitiveValues,
  );
  const serverFailureSummary = serverFailures.length
    ? `; server failures: ${serverFailures.join(' | ')}`
    : '';

  return `MongoDB connection failed (name=${name}, code=${code}): ${sanitizeMongoMessage(message, additionalSensitiveValues)}${serverFailureSummary}`.slice(
    0,
    1200,
  );
};

export const connectDB = async () => {
  try {
    configureDns();
    await mongoose.connect(env.MONGO_URI);
    console.info(`MongoDB connected: ${mongoose.connection.host}`);
    return mongoose.connection;
  } catch (error) {
    throw new Error(
      'MongoDB connection failed. Check MONGO_URI and database availability.',
      { cause: error },
    );
  }
};

mongoose.connection.on('error', () => {
  console.error('MongoDB connection error.');
});

mongoose.connection.on('disconnected', () => {
  console.warn('MongoDB disconnected.');
});

export const disconnectDB = async () => {
  await mongoose.disconnect();
};

export default { connectDB, disconnectDB };