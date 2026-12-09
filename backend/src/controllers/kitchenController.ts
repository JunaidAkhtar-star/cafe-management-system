import { Response } from 'express';
import { Order } from '../models';
import { AuthenticatedRequest } from '../middleware/auth';
import { ApiError, asyncHandler } from '../utils/apiError';
import { emitOrderEvent } from '../config/socket';

export const getKitchenBoard = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { station, assignedOnly } = req.query;
  const filter: Record<string, unknown> = {
    status: { $in: ['confirmed', 'preparing', 'ready'] },
  };

  if (assignedOnly === 'true' && req.user) {
    filter.$or = [
      { assignedChefId: req.user.id },
      { assignedChefId: null },
      { assignedChefId: { $exists: false } },
    ];
  }

  const orders = await Order.find(filter).sort({ placedAt: 1 });

  const filteredOrders =
    station && station !== 'all'
      ? orders.filter((o) => o.items.some((i) => i.kitchenStation === station))
      : orders;

  res.json({ success: true, orders: filteredOrders });
});

export const updateKitchenItemStatus = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { orderId, itemIndex } = req.params;
  const { itemStatus } = req.body;

  const order = await Order.findById(orderId);
  if (!order) throw new ApiError(404, 'Order not found.');

  const idx = parseInt(String(itemIndex), 10);
  if (Number.isNaN(idx) || !order.items[idx]) {
    throw new ApiError(404, 'Order item not found.');
  }

  order.items[idx].itemStatus = itemStatus;

  // Automatically promote overall order status based on item states
  const allReady = order.items.every((i) => i.itemStatus === 'ready' || i.itemStatus === 'served');
  const anyPreparing = order.items.some((i) => i.itemStatus === 'preparing' || i.itemStatus === 'ready');

  if (allReady && order.status !== 'ready') {
    order.status = 'ready';
    order.readyAt = new Date();
  } else if (anyPreparing && (order.status === 'placed' || order.status === 'confirmed')) {
    order.status = 'preparing';
    order.preparingAt = new Date();
  }

  await order.save();

  emitOrderEvent('kitchen:item_updated', {
    orderId: order._id.toString(),
    orderNumber: order.orderNumber,
    tableNumber: order.tableNumber,
    customerId: order.customerId?.toString(),
    status: order.status,
    order,
  });

  res.json({ success: true, order });
});
