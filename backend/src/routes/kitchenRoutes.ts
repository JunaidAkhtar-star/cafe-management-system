import { Router } from 'express';
import { getKitchenBoard, updateKitchenItemStatus } from '../controllers/kitchenController';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

router.get(
  '/board',
  authenticate,
  authorize('super_admin', 'manager', 'kitchen', 'cashier', 'waiter'),
  getKitchenBoard
);
router.patch(
  '/orders/:orderId/items/:itemIndex',
  authenticate,
  authorize('super_admin', 'manager', 'kitchen'),
  updateKitchenItemStatus
);

export default router;
