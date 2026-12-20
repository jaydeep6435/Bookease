import { afterEach, describe, expect, it, jest } from '@jest/globals';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';

process.env.MONGO_URI ||= 'mongodb://127.0.0.1:27017/bookease-api-test';
process.env.JWT_SECRET ||= 'api-test-secret-not-for-production';

const { default: request } = await import('supertest');
const { default: app } = await import('../src/app.js');
const { User } = await import('../src/models/User.js');
const { Service } = await import('../src/models/Service.js');
const { Schedule } = await import('../src/models/Schedule.js');
const { Appointment } = await import('../src/models/Appointment.js');

const userId = '507f1f77bcf86cd799439011';
const otherUserId = '507f1f77bcf86cd799439012';
const serviceId = '507f1f77bcf86cd799439013';
const scheduleId = '507f1f77bcf86cd799439014';
const appointmentId = '507f1f77bcf86cd799439015';

const tokenFor = (role = 'customer', subject = userId) =>
  jwt.sign({ role }, process.env.JWT_SECRET, {
    algorithm: 'HS256',
    subject,
    expiresIn: '1h',
  });

const queryFor = (value) => {
  const query = {
    sort: jest.fn(() => query),
    skip: jest.fn(() => query),
    limit: jest.fn(() => query),
    select: jest.fn(() => query),
    lean: jest.fn().mockResolvedValue(value),
    session: jest.fn().mockResolvedValue(value),
  };
  return query;
};

const documentFor = (id, fields = {}) => ({
  _id: id,
  ...fields,
  toJSON() {
    return { _id: id, ...fields };
  },
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('CORS policy', () => {
  it('allows the configured local frontend to preflight bearer API requests', async () => {
    const response = await request(app)
      .options('/api/v1/appointments')
      .set('Origin', 'http://localhost:5173')
      .set('Access-Control-Request-Method', 'POST')
      .set(
        'Access-Control-Request-Headers',
        'authorization,content-type',
      )
      .expect(204);

    expect(response.headers['access-control-allow-origin']).toBe(
      'http://localhost:5173',
    );
    expect(response.headers['access-control-allow-methods']).toContain('POST');
    expect(response.headers['access-control-allow-headers']).toContain(
      'Authorization',
    );
    expect(response.headers['access-control-allow-headers']).toContain(
      'Content-Type',
    );
  });

  it('rejects unconfigured origins without reflecting them', async () => {
    const response = await request(app)
      .get('/api/v1/services')
      .set('Origin', 'https://untrusted.example')
      .expect(403);

    expect(response.body.message).toBe(
      'Origin is not allowed by the CORS policy.',
    );
    expect(response.headers['access-control-allow-origin']).toBeUndefined();
  });
});

describe('authentication and profile API workflows', () => {
  it('registers a customer, returns a verifiable token, and serves both current-user routes', async () => {
    const user = documentFor(userId, {
      name: 'Taylor Customer',
      email: 'taylor@example.com',
      role: 'customer',
    });
    const create = jest.spyOn(User, 'create').mockResolvedValue(user);
    jest.spyOn(User, 'findById').mockResolvedValue(user);

    const registration = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'Taylor Customer',
        email: 'taylor@example.com',
        password: 'valid-customer-password',
      })
      .expect(201);

    expect(create).toHaveBeenCalledWith({
      name: 'Taylor Customer',
      email: 'taylor@example.com',
      password: 'valid-customer-password',
      phone: undefined,
    });
    expect(jwt.verify(registration.body.data.token, process.env.JWT_SECRET).role)
      .toBe('customer');

    const authorization = `Bearer ${registration.body.data.token}`;
    await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', authorization)
      .expect(200);
    await request(app)
      .get('/api/v1/users/me')
      .set('Authorization', authorization)
      .expect(200);
  });

  it('authenticates using the stored password hash and updates only the current profile', async () => {
    const user = {
      ...documentFor(userId, {
        name: 'Taylor Customer',
        email: 'taylor@example.com',
        role: 'customer',
      }),
      comparePassword: jest.fn().mockResolvedValue(true),
    };
    const save = jest.fn().mockResolvedValue(user);
    user.save = save;

    const findOne = jest
      .spyOn(User, 'findOne')
      .mockReturnValue({ select: jest.fn().mockResolvedValue(user) });
    jest.spyOn(User, 'findById').mockResolvedValue(user);

    const login = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'TAYLOR@example.com', password: 'valid-customer-password' })
      .expect(200);
    expect(findOne).toHaveBeenCalledWith({ email: 'taylor@example.com' });
    expect(user.comparePassword).toHaveBeenCalledWith(
      'valid-customer-password',
    );

    await request(app)
      .patch('/api/v1/users/me')
      .set('Authorization', `Bearer ${login.body.data.token}`)
      .send({ name: 'Taylor Updated' })
      .expect(200);
    expect(user.name).toBe('Taylor Updated');
    expect(save).toHaveBeenCalledTimes(1);
  });

  it('maps duplicate account errors to a safe conflict response', async () => {
    jest.spyOn(User, 'create').mockRejectedValue(
      Object.assign(new Error('duplicate key includes email details'), {
        code: 11000,
      }),
    );

    const response = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'Taylor Customer',
        email: 'taylor@example.com',
        password: 'valid-customer-password',
      })
      .expect(409);

    expect(response.body.message).toBe(
      'A record with these values already exists.',
    );
    expect(JSON.stringify(response.body)).not.toContain('email details');
  });
});

describe('service and schedule API workflows', () => {
  it('lists public active services and only allows admins to create services', async () => {
    jest.spyOn(Service, 'find').mockReturnValue(queryFor([{ _id: serviceId }]));
    jest.spyOn(Service, 'countDocuments').mockResolvedValue(1);
    const response = await request(app)
      .get('/api/v1/services?search=consult')
      .expect(200);
    expect(response.body.data.items).toHaveLength(1);

    const create = jest
      .spyOn(Service, 'create')
      .mockResolvedValue(
        documentFor(serviceId, {
          name: 'Consultation',
          provider: userId,
        }),
      );
    const body = {
      name: 'Consultation',
      description: 'Initial consultation session',
      duration: 30,
      price: 25,
    };

    await request(app)
      .post('/api/v1/services')
      .set('Authorization', `Bearer ${tokenFor('admin')}`)
      .send({ ...body, provider: otherUserId })
      .expect(400);

    await request(app)
      .post('/api/v1/services')
      .set('Authorization', `Bearer ${tokenFor('customer')}`)
      .send(body)
      .expect(403);
    expect(create).not.toHaveBeenCalled();

    await request(app)
      .post('/api/v1/services')
      .set('Authorization', `Bearer ${tokenFor('admin')}`)
      .send(body)
      .expect(201);
    expect(create).toHaveBeenCalledWith({ ...body, provider: userId });
  });

  it('assigns admin identity to a new schedule and rejects client provider IDs', async () => {
    const create = jest.spyOn(Schedule, 'create').mockResolvedValue(
      documentFor(scheduleId, {
        provider: userId,
        availableDays: ['monday'],
        timeSlots: [{ startTime: '09:00', endTime: '10:00' }],
      }),
    );
    const scheduleBody = {
      availableDays: ['monday'],
      timeSlots: [{ startTime: '09:00', endTime: '10:00' }],
    };

    await request(app)
      .post('/api/v1/schedules')
      .set('Authorization', `Bearer ${tokenFor('admin')}`)
      .send({ ...scheduleBody, provider: otherUserId })
      .expect(400);

    await request(app)
      .post('/api/v1/schedules')
      .set('Authorization', `Bearer ${tokenFor('admin')}`)
      .send(scheduleBody)
      .expect(201);
    expect(create).toHaveBeenCalledWith({
      ...scheduleBody,
      provider: userId,
    });
  });
});

describe('appointment ownership and booking workflows', () => {
  it('limits customer lists and detail access to their own appointments', async () => {
    const find = jest
      .spyOn(Appointment, 'find')
      .mockReturnValue(queryFor([{ _id: appointmentId, customer: userId }]));
    jest.spyOn(Appointment, 'countDocuments').mockResolvedValue(1);

    await request(app)
      .get('/api/v1/appointments')
      .set('Authorization', `Bearer ${tokenFor('customer')}`)
      .expect(200);
    expect(find).toHaveBeenCalledWith({ customer: userId });

    jest
      .spyOn(Appointment, 'findById')
      .mockReturnValue(queryFor({ _id: appointmentId, customer: otherUserId }));
    await request(app)
      .get(`/api/v1/appointments/${appointmentId}`)
      .set('Authorization', `Bearer ${tokenFor('customer')}`)
      .expect(404);
  });

  it('only cancels appointments belonging to the requesting customer', async () => {
    const appointment = documentFor(appointmentId, {
      customer: userId,
      status: 'cancelled',
    });
    const update = jest
      .spyOn(Appointment, 'findOneAndUpdate')
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(appointment);

    await request(app)
      .patch(`/api/v1/appointments/${appointmentId}/cancel`)
      .set('Authorization', `Bearer ${tokenFor('customer', otherUserId)}`)
      .expect(404);
    expect(update).toHaveBeenLastCalledWith(
      expect.objectContaining({ customer: otherUserId }),
      expect.any(Object),
      expect.any(Object),
    );

    await request(app)
      .patch(`/api/v1/appointments/${appointmentId}/cancel`)
      .set('Authorization', `Bearer ${tokenFor('customer')}`)
      .expect(200);
  });

  it('creates appointments from server-owned service data and detects conflicts', async () => {
    const startAt = new Date();
    startAt.setUTCDate(startAt.getUTCDate() + 1);
    startAt.setUTCHours(10, 0, 0, 0);
    const weekday = new Intl.DateTimeFormat('en-US', {
      weekday: 'long',
      timeZone: 'UTC',
    })
      .format(startAt)
      .toLowerCase();
    const session = {
      withTransaction: async (operation) => operation(),
      endSession: jest.fn(),
    };
    jest.spyOn(mongoose, 'startSession').mockResolvedValue(session);
    jest.spyOn(Service, 'findOne').mockReturnValue(
      queryFor({
        _id: serviceId,
        provider: otherUserId,
        duration: 30,
      }),
    );
    jest.spyOn(Schedule, 'updateMany').mockResolvedValue({ matchedCount: 1 });
    jest.spyOn(Schedule, 'find').mockReturnValue(
      queryFor([
        {
          timeSlots: [
            { startTime: '09:00', endTime: '17:00', isAvailable: true },
          ],
        },
      ]),
    );
    const conflict = jest.spyOn(Appointment, 'exists').mockReturnValue(
      queryFor(null),
    );
    const save = jest
      .spyOn(Appointment.prototype, 'save')
      .mockImplementation(async function () {
        return this;
      });

    const bookingResponse = await request(app)
      .post('/api/v1/appointments')
      .set('Authorization', `Bearer ${tokenFor('customer')}`)
      .send({
        serviceId,
        startAt: startAt.toISOString(),
        notes: 'First visit',
      })
      .expect(201);

    expect(bookingResponse.body.data.customer).toBe(userId);
    expect(bookingResponse.body.data.provider).toBe(otherUserId);
    expect(bookingResponse.body.data.endAt).toBe(
      new Date(startAt.getTime() + 30 * 60000).toISOString(),
    );
    expect(save).toHaveBeenCalledTimes(1);
    expect(conflict).toHaveBeenCalledWith(
      expect.objectContaining({
        provider: otherUserId,
        startAt: { $lt: new Date(startAt.getTime() + 30 * 60000) },
        endAt: { $gt: startAt },
      }),
    );
    expect(Schedule.updateMany).toHaveBeenCalledWith(
      { provider: otherUserId },
      { $inc: { __v: 1 } },
      expect.objectContaining({ session, timestamps: false }),
    );

    await request(app)
      .post('/api/v1/appointments')
      .set('Authorization', `Bearer ${tokenFor('customer')}`)
      .send({
        serviceId,
        startAt: startAt.toISOString(),
        price: 1,
      })
      .expect(400);

    conflict.mockReturnValue(queryFor({ _id: appointmentId }));
    await request(app)
      .post('/api/v1/appointments')
      .set('Authorization', `Bearer ${tokenFor('customer')}`)
      .send({ serviceId, startAt: startAt.toISOString() })
      .expect(409);
    expect(save).toHaveBeenCalledTimes(1);
    expect(session.endSession).toHaveBeenCalledTimes(2);
    expect(weekday).toBeTruthy();
  });

  it('reschedules an owned appointment under the same conflict checks', async () => {
    const startAt = new Date();
    startAt.setUTCDate(startAt.getUTCDate() + 2);
    startAt.setUTCHours(11, 0, 0, 0);
    const booking = new Appointment({
      customer: userId,
      service: serviceId,
      provider: otherUserId,
      startAt: new Date('2030-01-01T10:00:00.000Z'),
      endAt: new Date('2030-01-01T10:30:00.000Z'),
      status: 'confirmed',
    });
    const save = jest
      .spyOn(booking, 'save')
      .mockImplementation(async function () {
        return this;
      });
    const session = {
      withTransaction: async (operation) => operation(),
      endSession: jest.fn(),
    };
    jest.spyOn(mongoose, 'startSession').mockResolvedValue(session);
    jest
      .spyOn(Appointment, 'findById')
      .mockReturnValue(queryFor(booking));
    jest.spyOn(Service, 'findById').mockReturnValue(
      queryFor({ duration: 30 }),
    );
    jest.spyOn(Schedule, 'updateMany').mockResolvedValue({ matchedCount: 1 });
    jest.spyOn(Schedule, 'find').mockReturnValue(
      queryFor([
        {
          timeSlots: [
            { startTime: '09:00', endTime: '17:00', isAvailable: true },
          ],
        },
      ]),
    );
    jest.spyOn(Appointment, 'exists').mockReturnValue(queryFor(null));

    const response = await request(app)
      .patch(`/api/v1/appointments/${appointmentId}/reschedule`)
      .set('Authorization', `Bearer ${tokenFor('customer')}`)
      .send({ startAt: startAt.toISOString() })
      .expect(200);

    expect(save).toHaveBeenCalledTimes(1);
    expect(booking.startAt.toISOString()).toBe(startAt.toISOString());
    expect(response.body.data.endAt).toBe(
      new Date(startAt.getTime() + 30 * 60000).toISOString(),
    );
  });

  it('returns a safe service-unavailable response when transactions are unsupported', async () => {
    const session = {
      withTransaction: async () => {
        throw Object.assign(new Error('transaction details'), { code: 20 });
      },
      endSession: jest.fn(),
    };
    jest.spyOn(mongoose, 'startSession').mockResolvedValue(session);

    const startAt = new Date(Date.now() + 86400000).toISOString();
    const response = await request(app)
      .post('/api/v1/appointments')
      .set('Authorization', `Bearer ${tokenFor('customer')}`)
      .send({ serviceId, startAt })
      .expect(503);

    expect(response.body.message).toBe(
      'Appointment booking requires MongoDB transaction support.',
    );
    expect(JSON.stringify(response.body)).not.toContain('transaction details');
    expect(session.endSession).toHaveBeenCalledTimes(1);
  });
});
