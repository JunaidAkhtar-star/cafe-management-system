import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  createOrder,
  getOrder,
  listOrders,
  refundOrder,
  settleOrderPayment,
  updateOrderStatus,
} from '../controllers/orderController';
import { authenticate, authorize, optionalAuth, AuthenticatedRequest } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { createOrderSchema } from '../validators/schemas';

const router = Router();

// Anti-spam rate limit for public/guest order submissions (staff POS is exempt)
const guestOrderLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  skip: (req) => {
    const authReq = req as AuthenticatedRequest;
    return Boolean(authReq.user && authReq.user.role !== 'customer');
  },
  message: {
    success: false,
    message: 'Too many orders placed from this device. Please wait a few minutes or ask staff for assistance.',
  },
});

router.post('/', optionalAuth, guestOrderLimiter, validateBody(createOrderSchema), createOrder);
router.get('/', authenticate, listOrders);
router.get('/:idOrNumber', optionalAuth, getOrder);
router.patch(
  '/:id/status',
  authenticate,
  authorize('super_admin', 'manager', 'cashier', 'waiter', 'kitchen', 'delivery_partner'),
  updateOrderStatus
);
router.post(
  '/:id/pay',
  authenticate,
  authorize('super_admin', 'manager', 'cashier', 'waiter'),
  settleOrderPayment
);
router.post(
  '/:id/refund',
  authenticate,
  authorize('super_admin', 'manager', 'cashier'),
  refundOrder
);

export default router;
