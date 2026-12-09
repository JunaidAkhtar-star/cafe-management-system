import { Router } from 'express';
import {
  addAddress,
  deleteAddress,
  getMe,
  getMyOrders,
  login,
  logout,
  register,
  toggleFavorite,
  updateProfile,
} from '../controllers/authController';
import { authenticate } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { loginSchema, registerSchema } from '../validators/schemas';

const router = Router();

router.post('/register', validateBody(registerSchema), register);
router.post('/login', validateBody(loginSchema), login);
router.post('/logout', logout);
router.get('/me', authenticate, getMe);
router.put('/profile', authenticate, updateProfile);
router.post('/favorites/:menuItemId', authenticate, toggleFavorite);
router.post('/addresses', authenticate, addAddress);
router.delete('/addresses/:addressId', authenticate, deleteAddress);
router.get('/my-orders', authenticate, getMyOrders);

export default router;
