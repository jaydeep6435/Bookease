import { describe, expect, it } from '@jest/globals';

const { default: express } = await import('express');
const { default: request } = await import('supertest');
const {
  validateAppointmentId,
  validateAppointmentListQuery,
  validateCreateAppointment,
  validateUpdateAppointment,
} = await import('../src/validators/appointmentValidators.js');
const { validateLogin, validateRegister } = await import(
  '../src/validators/authValidators.js'
);
const {
  validateCreateService,
  validateServiceId,
  validateServiceListQuery,
  validateUpdateService,
} = await import('../src/validators/serviceValidators.js');
const {
  validateUpdateUser,
  validateUserId,
  validateUserListQuery,
} = await import('../src/validators/userValidators.js');
const { errorMiddleware } = await import(
  '../src/middleware/errorMiddleware.js'
);

const createApp = () => {
  const app = express();
  app.use(express.json());
  app.post('/register', validateRegister, (req, res) => res.sendStatus(201));
  app.post('/login', validateLogin, (req, res) => res.sendStatus(200));
  app.get('/users', validateUserListQuery, (req, res) => res.sendStatus(200));
  app.patch(
    '/users/:userId',
    validateUserId,
    validateUpdateUser,
    (req, res) => res.sendStatus(200),
  );
  app.post('/services', validateCreateService, (req, res) =>
    res.sendStatus(201),
  );
  app.patch(
    '/services/:serviceId',
    validateServiceId,
    validateUpdateService,
    (req, res) => res.sendStatus(200),
  );
  app.get('/services', validateServiceListQuery, (req, res) =>
    res.sendStatus(200),
  );
  app.post('/appointments', validateCreateAppointment, (req, res) =>
    res.sendStatus(201),
  );
  app.patch(
    '/appointments/:appointmentId',
    validateAppointmentId,
    validateUpdateAppointment,
    (req, res) => res.sendStatus(200),
  );
  app.get('/appointments', validateAppointmentListQuery, (req, res) =>
    res.sendStatus(200),
  );
  app.use(errorMiddleware);
  return app;
};

describe('authentication and user validators', () => {
  it('rejects invalid registration data and does not echo password values', async () => {
    const password = 'top-secret-invalid-password';
    const response = await request(createApp())
      .post('/register')
      .send({ name: 'A', email: 'not-an-email', password, role: 'admin' })
      .expect(400);

    expect(response.body.message).toContain('unsupported fields');
    expect(JSON.stringify(response.body)).not.toContain(password);
  });

  it('validates login fields and blocks invalid user IDs and query values', async () => {
    await request(createApp())
      .post('/login')
      .send({ email: 'bad', password: '' })
      .expect(400);
    await request(createApp()).patch('/users/not-an-id').send({ name: 'Jamie' }).expect(400);
    await request(createApp()).get('/users?page=0&role=owner').expect(400);
  });

  it('accepts valid login and profile updates', async () => {
    const app = createApp();
    await request(app)
      .post('/login')
      .send({ email: 'customer@example.com', password: 'valid-password' })
      .expect(200);
    await request(app)
      .patch('/users/507f1f77bcf86cd799439011')
      .send({ name: 'Jamie Customer' })
      .expect(200);
  });
});

describe('service validators', () => {
  it('rejects invalid service fields and query ranges', async () => {
    await request(createApp())
      .post('/services')
      .send({
        name: 'Consultation',
        description: 'Initial session',
        duration: 2,
        price: -1,
      })
      .expect(400);
    await request(createApp())
      .get('/services?minPrice=90&maxPrice=10')
      .expect(400);
    await request(createApp())
      .patch('/services/not-an-id')
      .send({ price: 20 })
      .expect(400);
  });

  it('accepts valid service creation and updates', async () => {
    const app = createApp();
    await request(app)
      .post('/services')
      .send({
        name: 'Consultation',
        description: 'Initial consultation session',
        duration: 30,
        price: 25,
      })
      .expect(201);
    await request(app)
      .patch('/services/507f1f77bcf86cd799439011')
      .send({ price: 30 })
      .expect(200);
  });
});

describe('appointment validators', () => {
  it('rejects invalid appointment body, params, and query data', async () => {
    const app = createApp();
    await request(app)
      .post('/appointments')
      .send({ serviceId: 'invalid', startAt: 'yesterday' })
      .expect(400);
    await request(app)
      .patch('/appointments/not-an-id')
      .send({ status: 'approved' })
      .expect(400);
    await request(app)
      .get('/appointments?status=unknown')
      .expect(400);
  });

  it('accepts a future appointment and valid date-range query', async () => {
    const app = createApp();
    const start = new Date(Date.now() + 86400000);
    const end = new Date(start.getTime() + 86400000);

    await request(app)
      .post('/appointments')
      .send({
        serviceId: '507f1f77bcf86cd799439011',
        startAt: start.toISOString(),
      })
      .expect(201);
    await request(app)
      .get(
        `/appointments?from=${encodeURIComponent(start.toISOString())}&to=${encodeURIComponent(end.toISOString())}&limit=10`,
      )
      .expect(200);
  });
});
