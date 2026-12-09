import { Router } from 'express';
import { createReview, listReviews, replyReview } from '../controllers/reviewController';
import { authenticate, authorize, optionalAuth } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { reviewSchema } from '../validators/schemas';

const router = Router();

router.get('/', listReviews);
router.post('/', optionalAuth, validateBody(reviewSchema), createReview);
router.patch('/:id', authenticate, authorize('super_admin', 'manager'), replyReview);

export default router;
