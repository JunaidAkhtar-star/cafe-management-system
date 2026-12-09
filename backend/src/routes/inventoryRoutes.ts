import { Router } from 'express';
import {
  adjustInventoryStock,
  createInventoryItem,
  createPurchaseOrder,
  createSupplier,
  listInventory,
  listPurchaseOrders,
  listRecipes,
  listStockMovements,
  listSuppliers,
  receivePurchaseOrder,
  updateInventoryItem,
  upsertRecipe,
} from '../controllers/inventoryController';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

router.use(authenticate, authorize('super_admin', 'manager', 'kitchen'));

router.get('/items', listInventory);
router.post('/items', createInventoryItem);
router.put('/items/:id', updateInventoryItem);
router.post('/items/:id/adjust', adjustInventoryStock);
router.get('/movements', listStockMovements);

router.get('/suppliers', listSuppliers);
router.post('/suppliers', createSupplier);

router.get('/purchase-orders', listPurchaseOrders);
router.post('/purchase-orders', createPurchaseOrder);
router.post('/purchase-orders/:id/receive', receivePurchaseOrder);

router.get('/recipes', listRecipes);
router.post('/recipes', upsertRecipe);

export default router;
