import { Router } from 'express';
import {
  createService,
  deleteService,
  getService,
  listServices,
  updateService,
} from '../controllers/serviceController.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { roleMiddleware } from '../middleware/roleMiddleware.js';
import {
  validateCreateService,
  validateServiceId,
  validateServiceListQuery,
  validateUpdateService,
} from '../validators/serviceValidators.js';

const router = Router();
const adminOnly = [authMiddleware, roleMiddleware('admin')];

router.get('/', validateServiceListQuery, asyncHandler(listServices));
router.get('/:serviceId', validateServiceId, asyncHandler(getService));
router.post(
  '/',
  ...adminOnly,
  validateCreateService,
  asyncHandler(createService),
);
router.patch(
  '/:serviceId',
  ...adminOnly,
  validateServiceId,
  validateUpdateService,
  asyncHandler(updateService),
);
router.delete(
  '/:serviceId',
  ...adminOnly,
  validateServiceId,
  asyncHandler(deleteService),
);

export default router;
