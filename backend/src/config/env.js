import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';

dotenv.config({ path: fileURLToPath(new URL('../../.env', import.meta.url)) });

const requiredVariables = ['MONGO_URI', 'JWT_SECRET'];
const missingVariables = requiredVariables.filter((name) => {
  const value = process.env[name];
  return typeof value !== 'string' || value.trim() === '';
});

if (missingVariables.length > 0) {
  throw new Error(
    `Missing required environment variable(s): ${missingVariables.join(', ')}. ` +
      'Set them in backend/.env or your deployment environment.',
  );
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
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '1d',
  NODE_ENV: process.env.NODE_ENV || 'development',
};

export default {
  isTest: env.NODE_ENV === 'test',
  isDevelopment: env.NODE_ENV === 'development',
  isProduction: env.NODE_ENV === 'production',
};