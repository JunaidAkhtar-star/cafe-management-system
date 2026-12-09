import { Router } from 'express';
import authRoutes from './authRoutes';
import menuRoutes from './menuRoutes';
import orderRoutes from './orderRoutes';
import kitchenRoutes from './kitchenRoutes';
import tableRoutes from './tableRoutes';
import reservationRoutes from './reservationRoutes';
import inventoryRoutes from './inventoryRoutes';
import staffRoutes from './staffRoutes';
import marketingRoutes from './marketingRoutes';
import analyticsRoutes from './analyticsRoutes';
import reviewRoutes from './reviewRoutes';
import paymentRoutes from './paymentRoutes';
import settingsRoutes from './settingsRoutes';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({
    success: true,
    service: 'Mootku Cafe & Resto API',
    timestamp: new Date().toISOString(),
  });
});

router.use('/auth', authRoutes);
router.use('/menu', menuRoutes);
router.use('/orders', orderRoutes);
router.use('/kitchen', kitchenRoutes);
router.use('/tables', tableRoutes);
router.use('/reservations', reservationRoutes);
router.use('/inventory', inventoryRoutes);
router.use('/staff', staffRoutes);
router.use('/marketing', marketingRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/reviews', reviewRoutes);
router.use('/payments', paymentRoutes);
router.use('/settings', settingsRoutes);

export default router;
