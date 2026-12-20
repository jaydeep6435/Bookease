import { Router } from 'express';
import {
  cancelAppointment,
  createAppointment,
  getAppointment,
  listAppointments,
  rescheduleAppointment,
} from '../controllers/appointmentController.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import {
  validateAppointmentId,
  validateAppointmentListQuery,
  validateCreateAppointment,
  validateRescheduleAppointment,
} from '../validators/appointmentValidators.js';

const router = Router();

router.use(authMiddleware);
router.get(
  '/',
  validateAppointmentListQuery,
  asyncHandler(listAppointments),
);
router.get(
  '/:appointmentId',
  validateAppointmentId,
  asyncHandler(getAppointment),
);
router.post(
  '/',
  validateCreateAppointment,
  asyncHandler(createAppointment),
);
router.patch(
  '/:appointmentId/cancel',
  validateAppointmentId,
  asyncHandler(cancelAppointment),
);
router.patch(
  '/:appointmentId/reschedule',
  validateAppointmentId,
  validateRescheduleAppointment,
  asyncHandler(rescheduleAppointment),
);

export default router;
