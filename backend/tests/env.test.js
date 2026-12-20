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
  DNS_SERVERS: '',
};

function loadConfig(overrides = {}) {
  const environment = { ...testEnvironment, ...overrides };
  const script = `
    import { env } from ${JSON.stringify(envModuleUrl)};
    process.stdout.write(JSON.stringify({
      nodeEnv: env.NODE_ENV,
      origins: env.CORS_ORIGINS,
      dnsServers: env.DNS_SERVERS,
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
    const result = loadConfig({
      CORS_ORIGINS: 'https://bookease.example, https://admin.bookease.example/',
    });

    expect(result.status).toBe(0);
    expect(JSON.parse(result.stdout)).toEqual({
      nodeEnv: 'production',
      origins: [
        'https://bookease.example',
        'https://admin.bookease.example',
      ],
      dnsServers: [],
    });
  });

  it('requires explicit CORS origins in production', () => {
    const result = loadConfig({ CORS_ORIGINS: '' });

    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain(
      'Missing required environment variable: CORS_ORIGINS.',
    );
  });

  it('rejects insecure production origins and short JWT secrets', () => {
    const insecureOrigin = loadConfig({
      CORS_ORIGINS: 'http://bookease.example',
    });
    expect(insecureOrigin.status).not.toBe(0);
    expect(insecureOrigin.stderr).toContain(
      'production origins must use HTTPS.',
    );

    const shortSecret = loadConfig({
      CORS_ORIGINS: 'https://bookease.example',
      JWT_SECRET: 'too-short',
    });
    expect(shortSecret.status).not.toBe(0);
    expect(shortSecret.stderr).toContain(
      'production secrets must be at least 32 bytes.',
    );
  });

  it('accepts comma-separated IPv4 and IPv6 DNS server addresses', () => {
    const result = loadConfig({
      NODE_ENV: 'development',
      CORS_ORIGINS: 'http://localhost:5173',
      DNS_SERVERS: '8.8.8.8, 2001:4860:4860::8888',
    });

    expect(result.status).toBe(0);
    expect(JSON.parse(result.stdout).dnsServers).toEqual([
      '8.8.8.8',
      '2001:4860:4860::8888',
    ]);
  });

  it('rejects invalid DNS server values without echoing them', () => {
    const invalidValue = 'not-a-dns-server';
    const result = loadConfig({
      NODE_ENV: 'development',
      CORS_ORIGINS: 'http://localhost:5173',
      DNS_SERVERS: invalidValue,
    });

    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain(
      'Invalid DNS_SERVERS: provide comma-separated IPv4 or IPv6 addresses.',
    );
    expect(result.stderr).not.toContain(invalidValue);
  });
});
