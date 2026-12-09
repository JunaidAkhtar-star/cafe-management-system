import { Router } from 'express';
import {
  assignOrderToTable,
  createTable,
  deleteTable,
  listTables,
  rotateTablePin,
  updateTable,
} from '../controllers/tableController';
import { authenticate, authorize, optionalAuth } from '../middleware/auth';

const router = Router();

router.get('/', optionalAuth, listTables);
router.post('/', authenticate, authorize('super_admin', 'manager'), createTable);
router.post(
  '/:id/rotate-pin',
  authenticate,
  authorize('super_admin', 'manager', 'cashier', 'waiter'),
  rotateTablePin
);
router.put(
  '/:id',
  authenticate,
  authorize('super_admin', 'manager', 'cashier', 'waiter'),
  updateTable
);
router.post(
  '/:id/assign-order',
  authenticate,
  authorize('super_admin', 'manager', 'cashier', 'waiter'),
  assignOrderToTable
);
router.delete('/:id', authenticate, authorize('super_admin', 'manager'), deleteTable);

export default router;
