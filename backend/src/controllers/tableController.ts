import { Request, Response } from 'express';
import { Order, Table } from '../models';
import { generateTablePin } from '../models/Table';
import { AuthenticatedRequest } from '../middleware/auth';
import { ApiError, asyncHandler } from '../utils/apiError';
import { getIO } from '../config/socket';
import { env } from '../config/env';

export const listTables = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const isStaff = Boolean(req.user && req.user.role !== 'customer');

  const tables = await Table.find()
    .populate('currentOrderId', 'orderNumber status totalAmount customerName placedAt')
    .populate('assignedWaiterId', 'name')
    .sort({ tableNumber: 1 });

  // Backfill any legacy table without a PIN
  for (const t of tables) {
    if (!t.tablePin) {
      t.tablePin = generateTablePin();
      t.qrCodeUrl = `${env.FRONTEND_URL}/menu?table=${encodeURIComponent(t.tableNumber)}&pin=${t.tablePin}`;
      await t.save();
    }
  }

  // Never expose tablePin to unauthenticated / customer callers
  const sanitized = tables.map((t) => {
    const obj = t.toObject();
    if (!isStaff) {
      delete (obj as { tablePin?: string }).tablePin;
      obj.qrCodeUrl = `${env.FRONTEND_URL}/menu?table=${encodeURIComponent(obj.tableNumber)}`;
    }
    return obj;
  });

  res.json({ success: true, tables: sanitized });
});

export const createTable = asyncHandler(async (req: Request, res: Response) => {
  const { tableNumber, name, capacity, zone, shape, position } = req.body;
  const tablePin = generateTablePin();
  const qrCodeUrl = `${env.FRONTEND_URL}/menu?table=${encodeURIComponent(tableNumber)}&pin=${tablePin}`;

  const table = await Table.create({
    tableNumber,
    name: name || `Table ${tableNumber}`,
    capacity,
    zone,
    shape,
    position,
    tablePin,
    qrCodeUrl,
  });

  getIO()?.emit('table:updated', { table });
  res.status(201).json({ success: true, table });
});

export const rotateTablePin = asyncHandler(async (req: Request, res: Response) => {
  const table = await Table.findById(req.params.id);
  if (!table) throw new ApiError(404, 'Table not found.');

  table.tablePin = generateTablePin();
  table.qrCodeUrl = `${env.FRONTEND_URL}/menu?table=${encodeURIComponent(table.tableNumber)}&pin=${table.tablePin}`;
  await table.save();

  getIO()?.emit('table:updated', { table });
  res.json({ success: true, table });
});

export const updateTable = asyncHandler(async (req: Request, res: Response) => {
  const table = await Table.findByIdAndUpdate(req.params.id, req.body, { new: true })
    .populate('currentOrderId', 'orderNumber status totalAmount customerName placedAt')
    .populate('assignedWaiterId', 'name');
  if (!table) throw new ApiError(404, 'Table not found.');

  getIO()?.emit('table:updated', { table });
  res.json({ success: true, table });
});

export const assignOrderToTable = asyncHandler(async (req: Request, res: Response) => {
  const { orderId } = req.body;
  const table = await Table.findById(req.params.id);
  if (!table) throw new ApiError(404, 'Table not found.');

  const order = await Order.findById(orderId);
  if (!order) throw new ApiError(404, 'Order not found.');

  table.currentOrderId = order._id;
  table.status = 'occupied';
  await table.save();

  order.tableId = table._id;
  order.tableNumber = table.tableNumber;
  await order.save();

  getIO()?.emit('table:updated', { table });
  res.json({ success: true, table, order });
});

export const deleteTable = asyncHandler(async (req: Request, res: Response) => {
  const table = await Table.findByIdAndDelete(req.params.id);
  if (!table) throw new ApiError(404, 'Table not found.');
  res.json({ success: true, message: 'Table deleted.' });
});
