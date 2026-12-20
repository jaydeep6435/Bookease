import dotenv from 'dotenv';
import { isIP } from 'node:net';
import { fileURLToPath } from 'node:url';

dotenv.config({ path: fileURLToPath(new URL('../../.env', import.meta.url)) });

const requiredVariables = ['MONGO_URI', 'JWT_SECRET'];
const missingVariables = requiredVariables.filter((name) => {
  const value = process.env[name];
  return typeof value !== 'string' || value.trim() === '';
});

const nodeEnv = process.env.NODE_ENV || 'development';
const configuredCorsOrigins = process.env.CORS_ORIGINS?.trim();
const configuredDnsServers = process.env.DNS_SERVERS?.trim();
const defaultCorsOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
];
const DNS_SERVERS = configuredDnsServers
  ? configuredDnsServers.split(',').map((server) => server.trim())
  : [];

if (DNS_SERVERS.some((server) => isIP(server) === 0)) {
  throw new Error(
    'Invalid DNS_SERVERS: provide comma-separated IPv4 or IPv6 addresses.',
  );
}

if (missingVariables.length > 0) {
  throw new Error(
    `Missing required environment variable(s): ${missingVariables.join(', ')}. ` +
      'Set them in backend/.env or your deployment environment.',
  );
}

if (nodeEnv === 'production' && !configuredCorsOrigins) {
  throw new Error(
    'Missing required environment variable: CORS_ORIGINS. ' +
      'Set the exact HTTPS frontend origin(s) in your deployment environment.',
  );
}

if (
  nodeEnv === 'production' &&
  Buffer.byteLength(process.env.JWT_SECRET.trim(), 'utf8') < 32
) {
  throw new Error(
    'Invalid JWT_SECRET: production secrets must be at least 32 bytes.',
  );
}

const corsOriginValues = configuredCorsOrigins
  ? configuredCorsOrigins.split(',').map((origin) => origin.trim())
  : defaultCorsOrigins;

const CORS_ORIGINS = corsOriginValues.map((origin) => {
  let parsedOrigin;

  try {
    parsedOrigin = new URL(origin);
  } catch {
    throw new Error(
      'Invalid CORS_ORIGINS: provide comma-separated HTTP(S) origins without paths.',
    );
  }

  if (
    !['http:', 'https:'].includes(parsedOrigin.protocol) ||
    parsedOrigin.username ||
    parsedOrigin.password ||
    parsedOrigin.pathname !== '/' ||
    parsedOrigin.search ||
    parsedOrigin.hash ||
    !origin
  ) {
    throw new Error(
      'Invalid CORS_ORIGINS: provide comma-separated HTTP(S) origins without paths.',
    );
  }

  if (nodeEnv === 'production' && parsedOrigin.protocol !== 'https:') {
    throw new Error('Invalid CORS_ORIGINS: production origins must use HTTPS.');
  }

  return parsedOrigin.origin;
});

if (new Set(CORS_ORIGINS).size !== CORS_ORIGINS.length) {
  throw new Error('Invalid CORS_ORIGINS: duplicate origins are not allowed.');
}

const portValue = process.env.PORT || '5000';
const port = Number(portValue);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('Invalid PORT: expected an integer between 1 and 65535.');
}

export const env = {
  MONGO_URI: process.env.MONGO_URI.trim(),
  PORT: port,
  JWT_SECRET: process.env.JWT_SECRET,
  CORS_ORIGINS,
  DNS_SERVERS,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '1d',
  NODE_ENV: nodeEnv,
};

export default {
  isTest: nodeEnv === 'test',
  isDevelopment: nodeEnv === 'development',
  isProduction: nodeEnv === 'production',
};