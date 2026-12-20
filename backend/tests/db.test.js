import dns from 'node:dns';
import mongoose from 'mongoose';
import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { env } from '../src/config/env.js';
import {
  configureDns,
  connectDB,
  formatMongoConnectionError,
} from '../src/config/db.js';

const originalNodeEnv = env.NODE_ENV;
const originalDnsServers = [...env.DNS_SERVERS];

afterEach(() => {
  env.NODE_ENV = originalNodeEnv;
  env.DNS_SERVERS = [...originalDnsServers];
  jest.restoreAllMocks();
});

describe('MongoDB connection error logging', () => {
  it('shows diagnostic details without exposing credentials or secrets', () => {
    const uri = new URL(env.MONGO_URI);
    const rootCause = new Error(
      `querySrv ETIMEOUT ${uri.hostname} ${env.MONGO_URI} username=${uri.username} password=${uri.password} jwt=${env.JWT_SECRET}`,
    );
    rootCause.code = 'ETIMEOUT';
    const error = new Error('MongoDB connection failed.', { cause: rootCause });

    const formatted = formatMongoConnectionError(error);
    const sensitiveValues = [
      env.MONGO_URI,
      env.JWT_SECRET,
      uri.username,
      uri.password,
    ].filter((value) => value.length > 4);

    expect(formatted).toContain('name=Error, code=ETIMEOUT');
    expect(formatted).toContain('querySrv ETIMEOUT');
    expect(formatted).toContain('password=[REDACTED]');
    expect(sensitiveValues.some((value) => formatted.includes(value))).toBe(
      false,
    );
  });

  it('keeps the useful MongoDB driver message when a nested cause is empty', () => {
    const driverError = new Error(
      'Could not connect to any servers in the MongoDB Atlas cluster.',
      { cause: {} },
    );
    driverError.name = 'MongooseServerSelectionError';

    const formatted = formatMongoConnectionError(
      new Error('MongoDB connection failed.', { cause: driverError }),
    );

    expect(formatted).toContain(
      'name=MongooseServerSelectionError, code=N/A',
    );
    expect(formatted).toContain(
      'Could not connect to any servers in the MongoDB Atlas cluster.',
    );
  });

  it('includes sanitized per-server failures from driver topology errors', () => {
    const networkError = new Error(
      `read ECONNRESET ${env.MONGO_URI} jwt=${env.JWT_SECRET}`,
    );
    networkError.code = 'ECONNRESET';
    const driverError = new Error('Could not connect to any MongoDB servers.');
    driverError.name = 'MongooseServerSelectionError';
    driverError.reason = {
      servers: new Map([['atlas-node', { error: networkError }]]),
    };

    const formatted = formatMongoConnectionError(driverError);

    expect(formatted).toContain(
      'Error (code=ECONNRESET): read ECONNRESET',
    );
    expect(
      [env.MONGO_URI, env.JWT_SECRET]
        .filter((value) => value.length > 4)
        .some((value) => formatted.includes(value)),
    ).toBe(false);
  });
});

describe('development DNS override', () => {
  it('applies configured DNS servers before starting the MongoDB connection', async () => {
    env.NODE_ENV = 'development';
    env.DNS_SERVERS = ['8.8.8.8', '8.8.4.4'];
    const calls = [];

    jest.spyOn(dns, 'setServers').mockImplementation((servers) => {
      calls.push(['dns', servers]);
    });
    jest.spyOn(mongoose, 'connect').mockImplementation(async () => {
      calls.push(['mongo']);
      return mongoose;
    });
    jest.spyOn(console, 'info').mockImplementation(() => {});

    await connectDB();

    expect(calls).toEqual([
      ['dns', ['8.8.8.8', '8.8.4.4']],
      ['mongo'],
    ]);
  });

  it('does not apply configured DNS servers in production', () => {
    env.NODE_ENV = 'production';
    env.DNS_SERVERS = ['8.8.8.8'];
    const setServers = jest.spyOn(dns, 'setServers');

    configureDns();

    expect(setServers).not.toHaveBeenCalled();
  });

  it('preserves the default resolver when DNS_SERVERS is absent', () => {
    env.NODE_ENV = 'development';
    env.DNS_SERVERS = [];
    const setServers = jest.spyOn(dns, 'setServers');

    configureDns();

    expect(setServers).not.toHaveBeenCalled();
  });
});
