import { Router } from 'express';
import {
  createCategory,
  createMenuItem,
  deleteCategory,
  deleteMenuItem,
  getMenuItem,
  listCategories,
  listMenuItems,
  listVariantsAndAddOns,
  toggleStock,
  updateCategory,
  updateMenuItem,
} from '../controllers/menuController';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

router.get('/categories', listCategories);
router.post('/categories', authenticate, authorize('super_admin', 'manager'), createCategory);
router.put('/categories/:id', authenticate, authorize('super_admin', 'manager'), updateCategory);
router.delete('/categories/:id', authenticate, authorize('super_admin', 'manager'), deleteCategory);

router.get('/variants-addons', listVariantsAndAddOns);

router.get('/items', listMenuItems);
router.get('/items/:idOrSlug', getMenuItem);
router.post('/items', authenticate, authorize('super_admin', 'manager'), createMenuItem);
router.put('/items/:id', authenticate, authorize('super_admin', 'manager'), updateMenuItem);
router.patch(
  '/items/:id/stock',
  authenticate,
  authorize('super_admin', 'manager', 'kitchen'),
  toggleStock
);
router.delete('/items/:id', authenticate, authorize('super_admin', 'manager'), deleteMenuItem);

export default router;
