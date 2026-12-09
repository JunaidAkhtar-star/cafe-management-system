import { Router } from 'express';
import {
  checkInOrOut,
  createStaff,
  getStaffPerformance,
  listStaff,
  updateStaff,
} from '../controllers/staffController';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

router.get('/', authenticate, authorize('super_admin', 'manager', 'cashier', 'waiter'), listStaff);
router.post('/', authenticate, authorize('super_admin', 'manager'), createStaff);
router.put('/:id', authenticate, authorize('super_admin', 'manager'), updateStaff);
router.post(
  '/:id/attendance',
  authenticate,
  authorize('super_admin', 'manager', 'cashier', 'waiter', 'kitchen', 'delivery_partner'),
  checkInOrOut
);
router.get('/performance', authenticate, authorize('super_admin', 'manager'), getStaffPerformance);

export default router;
