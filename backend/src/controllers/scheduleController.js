import { AppError } from '../utils/AppError.js';
import {
  createdResponse,
  successResponse,
} from '../utils/apiResponse.js';
import { Schedule } from '../models/Schedule.js';
import {
  paginationData,
  paginationFromQuery,
  serialize,
} from './controllerHelpers.js';

export const listSchedules = async (req, res) => {
  const { page, limit, skip } = paginationFromQuery(req.query);
  const filter = { isAvailable: true };

  if (req.query.provider) {
    filter.provider = req.query.provider;
  }
  if (req.query.day) {
    filter.availableDays = req.query.day;
  }

  const [schedules, totalItems] = await Promise.all([
    Schedule.find(filter)
      .sort({ provider: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Schedule.countDocuments(filter),
  ]);

  return successResponse(
    res,
    {
      items: schedules,
      pagination: paginationData(page, limit, totalItems),
    },
    'Schedules retrieved.',
  );
};

export const createSchedule = async (req, res) => {
  const schedule = await Schedule.create({
    ...req.body,
    provider: req.user.id,
  });

  return createdResponse(res, serialize(schedule), 'Schedule created.');
};

export const updateSchedule = async (req, res) => {
  const schedule = await Schedule.findById(req.params.scheduleId);
  if (!schedule) {
    throw new AppError('Schedule was not found.', 404);
  }

  for (const field of ['availableDays', 'timeSlots', 'isAvailable']) {
    if (req.body[field] !== undefined) {
      schedule[field] = req.body[field];
    }
  }
  await schedule.save();

  return successResponse(res, serialize(schedule), 'Schedule updated.');
};

export const deleteSchedule = async (req, res) => {
  const schedule = await Schedule.findById(req.params.scheduleId);
  if (!schedule) {
    throw new AppError('Schedule was not found.', 404);
  }

  schedule.isAvailable = false;
  for (const slot of schedule.timeSlots) {
    slot.isAvailable = false;
  }
  await schedule.save();

  return successResponse(res, serialize(schedule), 'Schedule deactivated.');
};
