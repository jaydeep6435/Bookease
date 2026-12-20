import { afterEach, describe, expect, it, jest } from '@jest/globals';

process.env.MONGO_URI ||= 'mongodb://127.0.0.1:27017/bookease-test';
process.env.JWT_SECRET ||= 'middleware-test-secret-not-for-production';

const [{ default: express }, { default: request }, { default: jwt }, middleware] =
  await Promise.all([
    import('express'),
    import('supertest'),
    import('jsonwebtoken'),
    Promise.all([
      import('../src/middleware/asyncHandler.js'),
      import('../src/middleware/authMiddleware.js'),
      import('../src/middleware/errorMiddleware.js'),
      import('../src/middleware/roleMiddleware.js'),
    ]),
  ]).then(([expressModule, requestModule, jwtModule, modules]) => [
    expressModule,
    requestModule,
    jwtModule,
    modules,
  ]);

const [{ asyncHandler }, { authMiddleware }, { errorMiddleware }, { roleMiddleware }] =
  middleware;
const secret = process.env.JWT_SECRET;

const createApp = (handler = (req, res) => res.json({ id: req.user.id })) => {
  const app = express();
  app.get('/admin', authMiddleware, roleMiddleware('admin'), handler);
  app.get(
    '/customer',
    authMiddleware,
    roleMiddleware('customer'),
    handler,
  );
  app.get(
    '/async-error',
    asyncHandler(async () => {
      throw new Error('private database connection detail');
    }),
  );
  app.use(errorMiddleware);
  return app;
};

const tokenFor = (role = 'customer', options = {}) =>
  jwt.sign({ sub: '507f1f77bcf86cd799439011', role }, secret, {
    algorithm: 'HS256',
    expiresIn: '1h',
    ...options,
  });

afterEach(() => {
  jest.restoreAllMocks();
});

describe('authentication and authorization middleware', () => {
  it('rejects a missing token', async () => {
    const response = await request(createApp()).get('/admin').expect(401);
    expect(response.body.message).toBe('Authentication is required.');
  });

  it.each(['not-a-jwt', tokenFor('customer', { expiresIn: -1 })])(
    'rejects malformed or expired token',
    async (token) => {
      const response = await request(createApp())
        .get('/admin')
        .set('Authorization', `Bearer ${token}`)
        .expect(401);

      expect(response.body.message).toBe(
        'Invalid or expired authentication token.',
      );
    },
  );

  it('rejects tokens without an expiry and tokens signed with another algorithm', async () => {
    const unexpiredWithoutExpiry = jwt.sign(
      { sub: '507f1f77bcf86cd799439011', role: 'admin' },
      secret,
      { algorithm: 'HS256' },
    );
    const wrongAlgorithm = jwt.sign(
      { sub: '507f1f77bcf86cd799439011', role: 'admin' },
      secret,
      { algorithm: 'HS384', expiresIn: '1h' },
    );

    for (const token of [unexpiredWithoutExpiry, wrongAlgorithm]) {
      await request(createApp())
        .get('/admin')
        .set('Authorization', `Bearer ${token}`)
        .expect(401);
    }
  });

  it('rejects insufficient permissions and accepts an authorized admin', async () => {
    const app = createApp();

    await request(app)
      .get('/admin')
      .set('Authorization', `Bearer ${tokenFor('customer')}`)
      .expect(403);

    await request(app)
      .get('/customer')
      .set('Authorization', `Bearer ${tokenFor('customer')}`)
      .expect(200);

    const response = await request(app)
      .get('/admin')
      .set('Authorization', `Bearer ${tokenFor('admin')}`)
      .expect(200);
    expect(response.body.id).toBe('507f1f77bcf86cd799439011');
  });
});

describe('async and centralized error middleware', () => {
  it('passes async failures to error middleware without exposing details', async () => {
    const log = jest.spyOn(console, 'error').mockImplementation(() => {});
    const response = await request(createApp()).get('/async-error').expect(500);

    expect(response.body.message).toBe('Internal server error.');
    expect(JSON.stringify(response.body)).not.toContain(
      'private database connection detail',
    );
    expect(log).toHaveBeenCalledWith('Unhandled request error.');
  });

  it('returns a safe client error for malformed JSON', async () => {
    const app = express();
    app.use(express.json());
    app.post('/data', (req, res) => res.json(req.body));
    app.use(errorMiddleware);

    const response = await request(app)
      .post('/data')
      .set('Content-Type', 'application/json')
      .send('{"broken":')
      .expect(400);

    expect(response.body.message).toBe('Invalid JSON request body.');
  });
});
