import { Router } from 'express';
import {
  createReservation,
  listReservations,
  updateReservation,
} from '../controllers/reservationController';
import { authenticate, authorize, optionalAuth } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { reservationSchema } from '../validators/schemas';

const router = Router();

router.post('/', optionalAuth, validateBody(reservationSchema), createReservation);
router.get('/', authenticate, listReservations);
router.patch(
  '/:id',
  authenticate,
  authorize('super_admin', 'manager', 'waiter'),
  updateReservation
);

export default router;
