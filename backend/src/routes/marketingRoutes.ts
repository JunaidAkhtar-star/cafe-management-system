import { Router } from 'express';
import {
  createCoupon,
  createOffer,
  deleteCoupon,
  getLoyaltySegments,
  listCoupons,
  listOffers,
  updateCoupon,
  updateOffer,
  validateCoupon,
} from '../controllers/marketingController';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

router.get('/coupons', listCoupons);
router.post('/coupons/validate', validateCoupon);
router.post('/coupons', authenticate, authorize('super_admin', 'manager'), createCoupon);
router.put('/coupons/:id', authenticate, authorize('super_admin', 'manager'), updateCoupon);
router.delete('/coupons/:id', authenticate, authorize('super_admin', 'manager'), deleteCoupon);

router.get('/offers', listOffers);
router.post('/offers', authenticate, authorize('super_admin', 'manager'), createOffer);
router.put('/offers/:id', authenticate, authorize('super_admin', 'manager'), updateOffer);

router.get('/loyalty-segments', authenticate, authorize('super_admin', 'manager'), getLoyaltySegments);

export default router;
