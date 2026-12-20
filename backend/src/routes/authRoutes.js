import { Router } from 'express';
import {
  getCurrentUser,
  login,
  register,
} from '../controllers/authController.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import {
  validateLogin,
  validateRegister,
} from '../validators/authValidators.js';

const router = Router();

router.post('/register', validateRegister, asyncHandler(register));
router.post('/login', validateLogin, asyncHandler(login));
router.get('/me', authMiddleware, asyncHandler(getCurrentUser));

export default router;
