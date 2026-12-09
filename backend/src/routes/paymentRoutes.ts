import { Router } from 'express';
import {
  createRazorpayOrder,
  listPayments,
  verifyRazorpayPayment,
} from '../controllers/paymentController';
import { authenticate, authorize, optionalAuth } from '../middleware/auth';

const router = Router();

router.post('/razorpay/order', optionalAuth, createRazorpayOrder);
router.post('/razorpay/verify', optionalAuth, verifyRazorpayPayment);
router.get('/', authenticate, authorize('super_admin', 'manager', 'cashier'), listPayments);

export default router;
