import { describe, expect, it } from '@jest/globals';
import mongoose from 'mongoose';
import { Appointment } from '../src/models/Appointment.js';
import { Schedule } from '../src/models/Schedule.js';
import { Service } from '../src/models/Service.js';
import { User } from '../src/models/User.js';

const userId = () => new mongoose.Types.ObjectId();

const getValidationError = async (document) => {
  try {
    await document.validate();
  } catch (error) {
    return error;
  }

  throw new Error('Expected document validation to fail.');
};

describe('User model', () => {
  it('validates required fields, roles, and unique email index', async () => {
    const invalidUser = new User({
      name: 'A',
      email: 'not-an-email',
      password: 'short',
      role: 'provider',
    });
    const error = await getValidationError(invalidUser);

    expect(error.errors.name).toBeDefined();
    expect(error.errors.email).toBeDefined();
    expect(error.errors.password).toBeDefined();
    expect(error.errors.role).toBeDefined();

    const emailIndex = User.schema.indexes().find(
      ([keys]) => keys.email === 1,
    );
    expect(emailIndex?.[1].unique).toBe(true);
  });

  it('hashes passwords on save, compares passwords, and omits the hash from JSON', async () => {
    const user = new User({
      name: 'Avery Customer',
      email: 'AVERY@example.com',
      password: 'correct horse battery',
      role: 'customer',
    });
    const originalInsertOne = User.collection.insertOne;

    User.collection.insertOne = async (document) => ({
      acknowledged: true,
      insertedId: document._id,
    });

    try {
      await user.save();

      expect(user.password).not.toBe('correct horse battery');
      expect(await user.comparePassword('correct horse battery')).toBe(true);
      expect(await user.comparePassword('wrong password')).toBe(false);
      expect(JSON.stringify(user)).not.toContain(user.password);
      expect(user.email).toBe('avery@example.com');
    } finally {
      User.collection.insertOne = originalInsertOne;
    }
  });

  it('rejects password updates that bypass the save hook', async () => {
    await expect(
      User.updateOne(
        { _id: userId() },
        { $set: { password: 'plaintext-password' } },
      ).exec(),
    ).rejects.toThrow('Password changes must be saved through a User document.');
    await expect(
      User.findOneAndUpdate(
        { _id: userId() },
        { $set: { password: 'plaintext-password' } },
      ).exec(),
    ).rejects.toThrow('Password changes must be saved through a User document.');
  });

  it('hashes insertMany passwords and rejects bulk password writes', async () => {
    const originalInsertMany = User.collection.insertMany;
    let insertedDocuments;

    User.collection.insertMany = async (documents) => {
      insertedDocuments = documents;
      return {
        acknowledged: true,
        insertedCount: documents.length,
        insertedIds: Object.fromEntries(
          documents.map((document, index) => [index, document._id]),
        ),
      };
    };

    try {
      const users = await User.insertMany([
        {
          name: 'Jordan Customer',
          email: 'jordan@example.com',
          password: 'another secure password',
        },
      ]);

      expect(insertedDocuments[0].password).not.toBe(
        'another secure password',
      );
      expect(
        await users[0].comparePassword('another secure password'),
      ).toBe(true);
    } finally {
      User.collection.insertMany = originalInsertMany;
    }

    await expect(
      User.bulkWrite([
        {
          updateOne: {
            filter: { _id: userId() },
            update: { $set: { password: 'plaintext-password' } },
          },
        },
      ]),
    ).rejects.toThrow('Password writes must use document save or insertMany.');
  });
});

describe('Service model', () => {
  const validService = () => ({
    name: 'Consultation',
    description: 'Initial consultation session',
    duration: 30,
    price: 25,
    provider: userId(),
  });

  it('validates service constraints and provider reference', async () => {
    const service = new Service({
      ...validService(),
      duration: 2,
      price: -1,
    });
    const error = await getValidationError(service);

    expect(error.errors.duration).toBeDefined();
    expect(error.errors.price).toBeDefined();
    expect(Service.schema.path('provider').options.ref).toBe('User');
  });

  it('defaults services to active and applies search indexes', async () => {
    const service = new Service(validService());
    await service.validate();

    expect(service.isActive).toBe(true);
    expect(
      Service.schema
        .indexes()
        .some(([keys]) => keys.isActive === 1 && keys.category === 1),
    ).toBe(true);
  });
});

describe('Schedule model', () => {
  const validSchedule = () => ({
    provider: userId(),
    availableDays: ['monday', 'wednesday'],
    timeSlots: [
      { startTime: '09:00', endTime: '12:00' },
      { startTime: '13:00', endTime: '17:00' },
    ],
  });

  it('validates weekdays, time ranges, and availability defaults', async () => {
    const schedule = new Schedule(validSchedule());
    await schedule.validate();
    expect(schedule.isAvailable).toBe(true);
    expect(schedule.timeSlots[0].isAvailable).toBe(true);

    const invalid = new Schedule({
      ...validSchedule(),
      availableDays: ['funday'],
      timeSlots: [
        { startTime: '11:00', endTime: '12:00' },
        { startTime: '11:30', endTime: '13:00' },
      ],
    });
    const error = await getValidationError(invalid);
    expect(error.errors['availableDays.0']).toBeDefined();
    expect(error.errors.timeSlots).toBeDefined();
  });

  it('rejects empty days and reversed slot times', async () => {
    const invalid = new Schedule({
      ...validSchedule(),
      availableDays: [],
      timeSlots: [{ startTime: '15:00', endTime: '09:00' }],
    });
    const error = await getValidationError(invalid);

    expect(error.errors.availableDays).toBeDefined();
    expect(error.errors['timeSlots.0.endTime']).toBeDefined();
  });
});

describe('Appointment model', () => {
  const validAppointment = () => ({
    customer: userId(),
    service: userId(),
    provider: userId(),
    startAt: new Date('2030-01-01T10:00:00.000Z'),
    endAt: new Date('2030-01-01T10:30:00.000Z'),
  });

  it('requires related records, valid dates, and a valid booking status', async () => {
    const invalid = new Appointment({
      ...validAppointment(),
      endAt: new Date('2030-01-01T09:30:00.000Z'),
      status: 'approved',
    });
    const error = await getValidationError(invalid);

    expect(error.errors.endAt).toBeDefined();
    expect(error.errors.status).toBeDefined();
    expect(Appointment.schema.path('customer').options.ref).toBe('User');
    expect(Appointment.schema.path('service').options.ref).toBe('Service');
  });

  it('defaults new bookings to pending and indexes provider time ranges', async () => {
    const appointment = new Appointment(validAppointment());
    await appointment.validate();

    expect(appointment.status).toBe('pending');
    expect(
      Appointment.schema.indexes().some(
        ([keys]) =>
          keys.provider === 1 &&
          keys.status === 1 &&
          keys.startAt === 1 &&
          keys.endAt === 1,
      ),
    ).toBe(true);
  });

  it('rejects invalid date values', async () => {
    const invalid = new Appointment({
      ...validAppointment(),
      startAt: 'not-a-date',
    });
    const error = await getValidationError(invalid);

    expect(error.errors.startAt).toBeDefined();
  });
});
