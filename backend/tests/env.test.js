import { describe, expect, it } from '@jest/globals';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, resolve } from 'node:path';

const backendDirectory = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const envModuleUrl = pathToFileURL(
  resolve(backendDirectory, 'src/config/env.js'),
).href;
const testEnvironment = {
  ...process.env,
  MONGO_URI: 'mongodb://127.0.0.1:27017/bookease-env-test?replicaSet=rs0',
  JWT_SECRET: 'test-secret-with-more-than-thirty-two-bytes',
  NODE_ENV: 'production',
  PORT: '5000',
};

function loadProductionConfig(overrides = {}) {
  const environment = { ...testEnvironment, ...overrides };
  const script = `
    import { env } from ${JSON.stringify(envModuleUrl)};
    process.stdout.write(JSON.stringify({
      nodeEnv: env.NODE_ENV,
      origins: env.CORS_ORIGINS,
    }));
  `;

  return spawnSync(process.execPath, ['--input-type=module', '-e', script], {
    cwd: backendDirectory,
    encoding: 'utf8',
    env: environment,
  });
}

describe('production environment configuration', () => {
  it('accepts explicit HTTPS origins and exports normalized values', () => {
    const result = loadProductionConfig({
      CORS_ORIGINS: 'https://bookease.example, https://admin.bookease.example/',
    });

    expect(result.status).toBe(0);
    expect(JSON.parse(result.stdout)).toEqual({
      nodeEnv: 'production',
      origins: [
        'https://bookease.example',
        'https://admin.bookease.example',
      ],
    });
  });

  it('requires explicit CORS origins in production', () => {
    const result = loadProductionConfig({ CORS_ORIGINS: '' });

    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain(
      'Missing required environment variable: CORS_ORIGINS.',
    );
  });

  it('rejects insecure production origins and short JWT secrets', () => {
    const insecureOrigin = loadProductionConfig({
      CORS_ORIGINS: 'http://bookease.example',
    });
    expect(insecureOrigin.status).not.toBe(0);
    expect(insecureOrigin.stderr).toContain(
      'production origins must use HTTPS.',
    );

    const shortSecret = loadProductionConfig({
      CORS_ORIGINS: 'https://bookease.example',
      JWT_SECRET: 'too-short',
    });
    expect(shortSecret.status).not.toBe(0);
    expect(shortSecret.stderr).toContain(
      'production secrets must be at least 32 bytes.',
    );
  });
});
