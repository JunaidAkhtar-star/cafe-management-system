import { Request, Response } from 'express';
import { AuditLog, Notification, RolePermission, Setting } from '../models';
import { AuthenticatedRequest } from '../middleware/auth';
import { ApiError, asyncHandler } from '../utils/apiError';
import { cloudinary, isCloudinaryConfigured } from '../config/cloudinary';
import { recordAuditLog } from '../utils/audit';

export const getSettings = asyncHandler(async (_req: Request, res: Response) => {
  let settings = await Setting.findOne();
  if (!settings) {
    settings = await Setting.create({});
  }
  res.json({ success: true, settings });
});

export const updateSettings = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  let settings = await Setting.findOne();
  if (!settings) {
    settings = await Setting.create(req.body);
  } else {
    Object.assign(settings, req.body);
    await settings.save();
  }

  if (req.user) {
    await recordAuditLog({
      req,
      actorId: req.user.id,
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'UPDATE_SETTINGS',
      resource: 'Setting',
    });
  }

  res.json({ success: true, settings });
});

export const listRoles = asyncHandler(async (_req: Request, res: Response) => {
  const roles = await RolePermission.find().sort({ role: 1 });
  res.json({ success: true, roles });
});

export const updateRolePermissions = asyncHandler(async (req: Request, res: Response) => {
  const role = await RolePermission.findByIdAndUpdate(
    req.params.id,
    { permissions: req.body.permissions },
    { new: true }
  );
  if (!role) throw new ApiError(404, 'Role not found.');
  res.json({ success: true, role });
});

export const listAuditLogs = asyncHandler(async (_req: Request, res: Response) => {
  const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(100);
  res.json({ success: true, logs });
});

export const listNotifications = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const filter: Record<string, unknown> = {};
  if (req.user) {
    filter.$or = [{ recipientId: req.user.id }, { recipientRole: req.user.role }];
  }
  const notifications = await Notification.find(filter).sort({ createdAt: -1 }).limit(30);
  res.json({ success: true, notifications });
});

export const markNotificationRead = asyncHandler(async (req: Request, res: Response) => {
  await Notification.findByIdAndUpdate(req.params.id, { isRead: true });
  res.json({ success: true });
});

export const uploadImage = asyncHandler(async (req: Request, res: Response) => {
  const file = req.file;
  if (!file) throw new ApiError(400, 'Please select an image file.');

  if (!isCloudinaryConfigured) {
    // Return data URI fallback when Cloudinary credentials are not yet supplied
    const base64 = `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;
    return res.json({
      success: true,
      url: base64,
      provider: 'inline-fallback',
    });
  }

  const uploaded = await new Promise<{ secure_url: string; public_id: string }>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: 'mootku-cafe', resource_type: 'image' },
      (error, result) => {
        if (error || !result) reject(error || new Error('Upload failed'));
        else resolve({ secure_url: result.secure_url, public_id: result.public_id });
      }
    );
    stream.end(file.buffer);
  });

  res.json({
    success: true,
    url: uploaded.secure_url,
    publicId: uploaded.public_id,
    provider: 'cloudinary',
  });
});
