import { Request } from 'express';
import { AuditLog } from '../models';

export async function recordAuditLog(params: {
  req?: Request;
  actorId?: string;
  actorName: string;
  actorRole: string;
  action: string;
  resource: string;
  resourceId?: string;
  details?: Record<string, unknown>;
}) {
  try {
    await AuditLog.create({
      actorId: params.actorId,
      actorName: params.actorName,
      actorRole: params.actorRole,
      action: params.action,
      resource: params.resource,
      resourceId: params.resourceId,
      details: params.details,
      ipAddress: params.req?.ip || params.req?.headers['x-forwarded-for']?.toString(),
    });
  } catch (err) {
    console.error('Failed to record audit log:', err);
  }
}
