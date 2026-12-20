import mongoose from 'mongoose';
import { AppError } from '../utils/AppError.js';
import {
  createdResponse,
  successResponse,
} from '../utils/apiResponse.js';
import { Appointment } from '../models/Appointment.js';
import { Schedule } from '../models/Schedule.js';
import { Service } from '../models/Service.js';
import {
  paginationData,
  paginationFromQuery,
  serialize,
} from './controllerHelpers.js';

const activeStatuses = ['pending', 'confirmed'];

const referenceId = (reference) =>
  String(reference?._id ?? reference);

const buildAppointmentFilter = (query) => {
  const filter = {};
  if (query.status) {
    filter.status = query.status;
  }
  if (query.from || query.to) {
    filter.startAt = {};
    if (query.from) {
      filter.startAt.$gte = new Date(query.from);
    }
    if (query.to) {
      filter.startAt.$lte = new Date(query.to);
    }
  }
  return filter;
};

const isTransactionUnsupported = (error) =>
  error?.code === 20 ||
  error?.codeName === 'IllegalOperation' ||
  /transaction numbers are only allowed|transactions are not supported/i.test(
    error?.message || '',
  );

const withBookingTransaction = async (operation) => {
  const session = await mongoose.startSession();

  try {
    return await session.withTransaction(() => operation(session));
  } catch (error) {
    if (isTransactionUnsupported(error)) {
      const unavailableError = new AppError(
        'Appointment booking requires MongoDB transaction support.',
        503,
      );
      unavailableError.expose = true;
      throw unavailableError;
    }
    throw error;
  } finally {
    await session.endSession();
  }
};

const dateMinutes = (date) =>
  date.getUTCHours() * 60 +
  date.getUTCMinutes() +
  date.getUTCSeconds() / 60 +
  date.getUTCMilliseconds() / 60000;

const lockAndCheckAvailability = async (
  provider,
  startAt,
  endAt,
  session,
) => {
  const lockResult = await Schedule.updateMany(
    { provider },
    { $inc: { __v: 1 } },
    { session, timestamps: false },
  );

  if (!lockResult.matchedCount) {
    throw new AppError('No provider availability for this appointment.', 409);
  }

  if (startAt.toISOString().slice(0, 10) !== endAt.toISOString().slice(0, 10)) {
    throw new AppError('Appointment must fit within one available day.', 409);
  }

  const weekday = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    timeZone: 'UTC',
  })
    .format(startAt)
    .toLowerCase();
  const schedules = await Schedule.find({
    provider,
    isAvailable: true,
    availableDays: weekday,
  }).session(session);
  const appointmentStart = dateMinutes(startAt);
  const appointmentEnd = dateMinutes(endAt);
  const hasAvailableSlot = schedules.some((schedule) =>
    schedule.timeSlots.some(
      (slot) =>
        slot.isAvailable &&
        dateMinutesFromTime(slot.startTime) <= appointmentStart &&
        dateMinutesFromTime(slot.endTime) >= appointmentEnd,
    ),
  );

  if (!hasAvailableSlot) {
    throw new AppError('No provider availability for this appointment.', 409);
  }
};

const dateMinutesFromTime = (time) => {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
};

const assertNoProviderConflict = async (
  provider,
  startAt,
  endAt,
  session,
  excludingAppointmentId,
) => {
  const filter = {
    provider,
    status: { $in: activeStatuses },
    startAt: { $lt: endAt },
    endAt: { $gt: startAt },
  };
  if (excludingAppointmentId) {
    filter._id = { $ne: excludingAppointmentId };
  }

  const conflict = await Appointment.exists(filter).session(session);
  if (conflict) {
    throw new AppError('Requested appointment time is already booked.', 409);
  }
};

const customerFilter = (user) =>
  user.role === 'admin' ? {} : { customer: user.id };

export const listAppointments = async (req, res) => {
  const { page, limit, skip } = paginationFromQuery(req.query);
  const filter = {
    ...buildAppointmentFilter(req.query),
    ...customerFilter(req.user),
  };
  const [appointments, totalItems] = await Promise.all([
    Appointment.find(filter)
      .sort({ startAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Appointment.countDocuments(filter),
  ]);

  return successResponse(
    res,
    {
      items: appointments,
      pagination: paginationData(page, limit, totalItems),
    },
    'Appointments retrieved.',
  );
};

export const getAppointment = async (req, res) => {
  const appointment = await Appointment.findById(
    req.params.appointmentId,
  ).lean();

  if (
    !appointment ||
    (req.user.role !== 'admin' &&
      referenceId(appointment.customer) !== req.user.id)
  ) {
    throw new AppError('Appointment was not found.', 404);
  }

  return successResponse(res, appointment, 'Appointment retrieved.');
};

export const createAppointment = async (req, res) => {
  const startAt = new Date(req.body.startAt);
  const appointment = await withBookingTransaction(async (session) => {
    const service = await Service.findOne({
      _id: req.body.serviceId,
      isActive: true,
    })
      .select('duration provider')
      .session(session);

    if (!service) {
      throw new AppError('Service was not found.', 404);
    }

    const endAt = new Date(startAt.getTime() + service.duration * 60000);
    await lockAndCheckAvailability(service.provider, startAt, endAt, session);
    await assertNoProviderConflict(
      service.provider,
      startAt,
      endAt,
      session,
    );

    const booking = new Appointment({
      customer: req.user.id,
      service: service._id,
      provider: service.provider,
      startAt,
      endAt,
      notes: req.body.notes,
    });
    await booking.save({ session });
    return booking;
  });

  return createdResponse(
    res,
    serialize(appointment),
    'Appointment booked.',
  );
};

export const cancelAppointment = async (req, res) => {
  const filter = {
    _id: req.params.appointmentId,
    status: { $in: activeStatuses },
    ...customerFilter(req.user),
  };
  const appointment = await Appointment.findOneAndUpdate(
    filter,
    { $set: { status: 'cancelled' } },
    { new: true, runValidators: true },
  );

  if (!appointment) {
    throw new AppError('Appointment was not found or cannot be cancelled.', 404);
  }

  return successResponse(res, serialize(appointment), 'Appointment cancelled.');
};

export const rescheduleAppointment = async (req, res) => {
  const startAt = new Date(req.body.startAt);
  const appointment = await withBookingTransaction(async (session) => {
    const booking = await Appointment.findById(
      req.params.appointmentId,
    ).session(session);

    if (
      !booking ||
      (req.user.role !== 'admin' &&
        referenceId(booking.customer) !== req.user.id)
    ) {
      throw new AppError('Appointment was not found.', 404);
    }
    if (!activeStatuses.includes(booking.status)) {
      throw new AppError('This appointment cannot be rescheduled.', 409);
    }

    const service = await Service.findById(booking.service).session(session);
    if (!service) {
      throw new AppError('The appointment service was not found.', 409);
    }

    const endAt = new Date(startAt.getTime() + service.duration * 60000);
    await lockAndCheckAvailability(booking.provider, startAt, endAt, session);
    await assertNoProviderConflict(
      booking.provider,
      startAt,
      endAt,
      session,
      booking._id,
    );

    booking.startAt = startAt;
    booking.endAt = endAt;
    await booking.save({ session });
    return booking;
  });

  return successResponse(
    res,
    serialize(appointment),
    'Appointment rescheduled.',
  );
};
