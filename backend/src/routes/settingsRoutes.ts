import { Router } from 'express';
import multer from 'multer';
import {
  getSettings,
  listAuditLogs,
  listNotifications,
  listRoles,
  markNotificationRead,
  updateRolePermissions,
  updateSettings,
  uploadImage,
} from '../controllers/settingsController';
import { authenticate, authorize } from '../middleware/auth';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

const router = Router();

router.get('/', getSettings);
router.put('/', authenticate, authorize('super_admin', 'manager'), updateSettings);

router.get('/roles', authenticate, authorize('super_admin'), listRoles);
router.put('/roles/:id', authenticate, authorize('super_admin'), updateRolePermissions);

router.get('/audit-logs', authenticate, authorize('super_admin', 'manager'), listAuditLogs);

router.get('/notifications', authenticate, listNotifications);
router.patch('/notifications/:id/read', authenticate, markNotificationRead);

router.post(
  '/upload',
  authenticate,
  upload.single('image'),
  uploadImage
);

export default router;
