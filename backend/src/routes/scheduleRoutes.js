import { Router } from 'express';
import {
  createSchedule,
  deleteSchedule,
  listSchedules,
  updateSchedule,
} from '../controllers/scheduleController.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { roleMiddleware } from '../middleware/roleMiddleware.js';
import {
  validateCreateSchedule,
  validateScheduleId,
  validateScheduleListQuery,
  validateUpdateSchedule,
} from '../validators/scheduleValidators.js';

const router = Router();
const adminOnly = [authMiddleware, roleMiddleware('admin')];

router.get('/', validateScheduleListQuery, asyncHandler(listSchedules));
router.post(
  '/',
  ...adminOnly,
  validateCreateSchedule,
  asyncHandler(createSchedule),
);
router.patch(
  '/:scheduleId',
  ...adminOnly,
  validateScheduleId,
  validateUpdateSchedule,
  asyncHandler(updateSchedule),
);
router.delete(
  '/:scheduleId',
  ...adminOnly,
  validateScheduleId,
  asyncHandler(deleteSchedule),
);

export default router;
