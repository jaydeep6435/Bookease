import { Router } from 'express';
import {
  getCurrentUser,
  updateCurrentUser,
} from '../controllers/userController.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { validateUpdateUser } from '../validators/userValidators.js';

const router = Router();

router.use(authMiddleware);
router.get('/me', asyncHandler(getCurrentUser));
router.patch('/me', validateUpdateUser, asyncHandler(updateCurrentUser));

export default router;
