import { AppError } from '../utils/AppError.js';
import {
  createdResponse,
  successResponse,
} from '../utils/apiResponse.js';
import { Service } from '../models/Service.js';
import {
  escapeRegex,
  paginationData,
  paginationFromQuery,
  serialize,
} from './controllerHelpers.js';

export const listServices = async (req, res) => {
  const { page, limit, skip } = paginationFromQuery(req.query);
  const filter = { isActive: true };

  if (req.query.category) {
    filter.category = req.query.category;
  }
  if (req.query.minPrice !== undefined || req.query.maxPrice !== undefined) {
    filter.price = {};
    if (req.query.minPrice !== undefined) {
      filter.price.$gte = Number(req.query.minPrice);
    }
    if (req.query.maxPrice !== undefined) {
      filter.price.$lte = Number(req.query.maxPrice);
    }
  }
  if (req.query.search) {
    const search = new RegExp(escapeRegex(req.query.search), 'i');
    filter.$or = [{ name: search }, { description: search }];
  }

  const [services, totalItems] = await Promise.all([
    Service.find(filter)
      .sort({ name: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Service.countDocuments(filter),
  ]);

  return successResponse(
    res,
    {
      items: services,
      pagination: paginationData(page, limit, totalItems),
    },
    'Services retrieved.',
  );
};

export const getService = async (req, res) => {
  const service = await Service.findOne({
    _id: req.params.serviceId,
    isActive: true,
  }).lean();

  if (!service) {
    throw new AppError('Service was not found.', 404);
  }

  return successResponse(res, service, 'Service retrieved.');
};

export const createService = async (req, res) => {
  const service = await Service.create({
    ...req.body,
    provider: req.user.id,
  });

  return createdResponse(res, serialize(service), 'Service created.');
};

export const updateService = async (req, res) => {
  const service = await Service.findById(req.params.serviceId);
  if (!service) {
    throw new AppError('Service was not found.', 404);
  }

  for (const field of [
    'name',
    'description',
    'duration',
    'price',
    'category',
  ]) {
    if (req.body[field] !== undefined) {
      service[field] = req.body[field];
    }
  }
  await service.save();

  return successResponse(res, serialize(service), 'Service updated.');
};

export const deleteService = async (req, res) => {
  const service = await Service.findById(req.params.serviceId);
  if (!service) {
    throw new AppError('Service was not found.', 404);
  }

  service.isActive = false;
  await service.save();

  return successResponse(res, serialize(service), 'Service deactivated.');
};
