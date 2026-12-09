import { Response } from 'express';
import {
  Coupon,
  Customer,
  MenuItem,
  Notification,
  Order,
  OrderItem,
  Payment,
  Setting,
  Staff,
  Table,
} from '../models';
import { AuthenticatedRequest } from '../middleware/auth';
import { ApiError, asyncHandler } from '../utils/apiError';
import { emitOrderEvent } from '../config/socket';
import { deductInventoryForOrder } from '../services/inventoryService';
import { recordAuditLog } from '../utils/audit';
import { sendEmail, sendSms } from '../services/emailService';

function generateOrderNumber(): string {
  const now = new Date();
  const datePart = `${now.getFullYear().toString().slice(-2)}${String(now.getMonth() + 1).padStart(
    2,
    '0'
  )}${String(now.getDate()).padStart(2, '0')}`;
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `BNB-${datePart}-${rand}`;
}

function generateKotNumber(): string {
  return `KOT-${Math.floor(100 + Math.random() * 900)}`;
}

export const createOrder = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (req.user?.role === 'cashier') {
    throw new ApiError(
      403,
      'Cashier cannot create new dish orders. Waiters book orders; Cashier manages payments, invoices, and refunds.'
    );
  }
  const body = req.body;
  const settings = (await Setting.findOne()) || {
    taxRate: 5,
    serviceChargePercent: 0,
    packagingCharge: 20,
    deliveryCharge: 40,
    freeDeliveryAbove: 599,
    loyaltyPointsPer100: 10,
  };

  let subtotal = 0;
  const lineSnapshots = [];

  for (const reqItem of body.items) {
    const menuItem = await MenuItem.findById(reqItem.menuItemId);
    if (!menuItem || !menuItem.isActive) {
      throw new ApiError(404, `Menu item not found: ${reqItem.menuItemId}`);
    }
    if (!menuItem.isAvailable) {
      throw new ApiError(400, `${menuItem.name} is currently out of stock.`);
    }

    const basePrice = menuItem.discountPrice ?? menuItem.price;
    const variantTotal = (reqItem.selectedVariants || []).reduce(
      (sum: number, v: { priceDelta: number }) => sum + (v.priceDelta || 0),
      0
    );
    const addOnTotal = (reqItem.selectedAddOns || []).reduce(
      (sum: number, a: { price: number }) => sum + (a.price || 0),
      0
    );

    const unitPrice = basePrice + variantTotal + addOnTotal;
    const itemTotal = Number((unitPrice * reqItem.quantity).toFixed(2));
    subtotal += itemTotal;

    lineSnapshots.push({
      menuItemId: menuItem._id,
      name: menuItem.name,
      image: menuItem.image,
      quantity: reqItem.quantity,
      unitPrice,
      selectedVariants: reqItem.selectedVariants || [],
      selectedAddOns: reqItem.selectedAddOns || [],
      notes: reqItem.notes,
      itemTotal,
      kitchenStation: menuItem.kitchenStation,
      itemStatus: 'pending' as const,
    });
  }

  let discountAmount = body.manualDiscount || 0;
  if (body.couponCode) {
    const coupon = await Coupon.findOne({
      code: body.couponCode.toUpperCase(),
      isActive: true,
    });
    if (!coupon) {
      throw new ApiError(400, 'Invalid or inactive coupon code.');
    }
    const now = new Date();
    if (now < coupon.validFrom || now > coupon.validUntil) {
      throw new ApiError(400, 'This coupon has expired.');
    }
    if (coupon.usedCount >= coupon.usageLimit) {
      throw new ApiError(400, 'Coupon usage limit has been reached.');
    }
    if (subtotal < coupon.minOrderValue) {
      throw new ApiError(
        400,
        `Minimum order value of ₹${coupon.minOrderValue} required for ${coupon.code}.`
      );
    }

    let couponDiscount =
      coupon.discountType === 'percentage'
        ? (subtotal * coupon.discountValue) / 100
        : coupon.discountValue;

    if (coupon.maxDiscount && couponDiscount > coupon.maxDiscount) {
      couponDiscount = coupon.maxDiscount;
    }
    discountAmount += couponDiscount;
    coupon.usedCount += 1;
    await coupon.save();
  }

  // Loyalty redemption (1 point = ₹1)
  let loyaltyPointsRedeemed = 0;
  if (body.loyaltyPointsToRedeem && req.user) {
    const customer = await Customer.findOne({ userId: req.user.id });
    if (customer && customer.loyaltyPoints >= body.loyaltyPointsToRedeem) {
      loyaltyPointsRedeemed = Math.min(body.loyaltyPointsToRedeem, Math.floor(subtotal - discountAmount));
      discountAmount += loyaltyPointsRedeemed;
      customer.loyaltyPoints -= loyaltyPointsRedeemed;
      await customer.save();
    }
  }

  discountAmount = Math.min(subtotal, Number(discountAmount.toFixed(2)));
  const taxableAmount = Math.max(0, subtotal - discountAmount);
  const taxRate = settings.taxRate ?? 5;
  const taxAmount = Number(((taxableAmount * taxRate) / 100).toFixed(2));

  const serviceCharge =
    body.includeServiceCharge && (body.orderType === 'dine_in' || body.orderType === 'qr_order')
      ? Number(((taxableAmount * (settings.serviceChargePercent || 5)) / 100).toFixed(2))
      : 0;

  const packagingCharge =
    body.orderType === 'takeaway' || body.orderType === 'delivery'
      ? settings.packagingCharge ?? 20
      : 0;

  const deliveryCharge =
    body.orderType === 'delivery' && subtotal < (settings.freeDeliveryAbove ?? 599)
      ? settings.deliveryCharge ?? 40
      : 0;

  const totalAmount = Number(
    (taxableAmount + taxAmount + serviceCharge + packagingCharge + deliveryCharge).toFixed(2)
  );

  // Resolve table & enforce anti-prank verification for public/guest orders
  const isStaff = Boolean(req.user && req.user.role !== 'customer');
  let tableDoc = null;
  if (body.tableId) {
    tableDoc = await Table.findById(body.tableId);
  } else if (body.tableNumber) {
    tableDoc = await Table.findOne({ tableNumber: body.tableNumber });
  }

  let isTablePinVerified = false;
  if (!isStaff) {
    if (body.orderType === 'dine_in' || body.orderType === 'qr_order') {
      if (!tableDoc || tableDoc.status === 'inactive') {
        throw new ApiError(400, 'Please select a valid active table.');
      }
      if (!tableDoc.tablePin) {
        tableDoc.tablePin = String(Math.floor(1000 + Math.random() * 9000));
        await tableDoc.save();
      }
      if (!body.tablePin || String(body.tablePin).trim() !== tableDoc.tablePin) {
        throw new ApiError(
          403,
          'Invalid 4-digit Table PIN. Scan the physical QR card on your table or ask your server for the Table PIN.'
        );
      }
      isTablePinVerified = true;
    } else {
      // Takeaway & Delivery require a real guest name & valid 10-digit Indian mobile number
      const guestName = String(body.customerName || '').trim();
      if (guestName.length < 2 || guestName.toLowerCase() === 'walk-in guest') {
        throw new ApiError(400, 'Please enter your full name for takeaway/delivery orders.');
      }
      const normalizedPhone = String(body.customerPhone || '').replace(/\D/g, '').slice(-10);
      if (!/^[6-9]\d{9}$/.test(normalizedPhone)) {
        throw new ApiError(
          400,
          'Please enter a valid 10-digit mobile number so our café team can confirm your order.'
        );
      }
    }
  }

  let waiterName: string | undefined;
  if (body.waiterId) {
    const waiterStaff = await Staff.findOne({ userId: body.waiterId }).populate('userId', 'name');
    waiterName = (waiterStaff?.userId as { name?: string } | undefined)?.name;
  }

  const loyaltyPointsEarned = Math.floor(
    (totalAmount / 100) * (settings.loyaltyPointsPer100 ?? 10)
  );

  const initialPaymentStatus =
    body.paymentStatus ||
    (['cash', 'card', 'upi', 'wallet', 'split'].includes(body.paymentMethod) && isStaff
      ? 'paid'
      : 'pending');

  // Staff orders & verified physical Table PIN orders go directly to Kitchen ('confirmed');
  // Remote unauthenticated takeaway/delivery orders wait in 'placed' until Cashier confirms or payment verifies.
  const initialOrderStatus = isStaff || isTablePinVerified ? 'confirmed' : 'placed';

  const order = await Order.create({
    orderNumber: generateOrderNumber(),
    kotNumber: generateKotNumber(),
    orderType: body.orderType,
    status: initialOrderStatus,
    confirmedAt: initialOrderStatus === 'confirmed' ? new Date() : undefined,
    customerId: req.user?.id,
    customerName: body.customerName || req.user?.name || 'Walk-in Guest',
    customerPhone: body.customerPhone,
    customerEmail: body.customerEmail || req.user?.email,
    tableId: tableDoc?._id,
    tableNumber: tableDoc?.tableNumber || body.tableNumber,
    waiterId: body.waiterId,
    waiterName,
    assignedChefId: body.assignedChefId,
    guestCount: body.guestCount || 1,
    deliveryAddress: body.deliveryAddress,
    items: lineSnapshots,
    subtotal: Number(subtotal.toFixed(2)),
    discountAmount,
    couponCode: body.couponCode?.toUpperCase(),
    taxRate,
    taxAmount,
    serviceCharge,
    packagingCharge,
    deliveryCharge,
    totalAmount,
    paymentStatus: initialPaymentStatus,
    paymentMethod: body.paymentMethod || 'cash',
    splitPayments: body.splitPayments,
    loyaltyPointsEarned,
    loyaltyPointsRedeemed,
    notes: body.notes,
  });

  // Create normalized OrderItem records
  const orderItems = await OrderItem.insertMany(
    lineSnapshots.map((line) => ({
      orderId: order._id,
      menuItemId: line.menuItemId,
      name: line.name,
      quantity: line.quantity,
      unitPrice: line.unitPrice,
      selectedVariants: line.selectedVariants,
      selectedAddOns: line.selectedAddOns,
      notes: line.notes,
      itemTotal: line.itemTotal,
      kitchenStation: line.kitchenStation,
      status: 'pending',
    }))
  );
  order.orderItemIds = orderItems.map((oi) => oi._id);
  await order.save();

  // Increment menu item order counts
  for (const line of lineSnapshots) {
    await MenuItem.findByIdAndUpdate(line.menuItemId, { $inc: { orderCount: line.quantity } });
  }

  // Mark table occupied if dine-in or QR
  if (tableDoc) {
    tableDoc.status = 'occupied';
    tableDoc.currentOrderId = order._id;
    await tableDoc.save();
  }

  // Record payment if already paid
  if (initialPaymentStatus === 'paid') {
    await Payment.create({
      orderId: order._id,
      orderNumber: order.orderNumber,
      customerId: order.customerId,
      amount: order.totalAmount,
      method: order.paymentMethod,
      status: 'captured',
      processedBy: req.user?.id,
      paidAt: new Date(),
    });
  }

  const orderSummary = `${order.orderType.replace('_', ' ').toUpperCase()} • ${order.items.length} items${
    order.tableNumber ? ` • Table ${order.tableNumber}` : ` • ${order.customerName}`
  }`;
  const orderNotifs: {
    recipientRole: 'super_admin' | 'manager' | 'cashier' | 'waiter' | 'kitchen' | 'delivery_partner';
    title: string;
    message: string;
    type: 'order';
    link: string;
    metadata: Record<string, unknown>;
  }[] = [
    {
      recipientRole: initialOrderStatus === 'confirmed' ? 'kitchen' : 'waiter',
      title:
        initialOrderStatus === 'confirmed'
          ? `New KOT ${order.kotNumber} (${order.orderNumber})`
          : `Confirm Order ${order.orderNumber}`,
      message: orderSummary,
      type: 'order',
      link: initialOrderStatus === 'confirmed' ? '/kitchen' : '/pos',
      metadata: { orderId: order._id, orderNumber: order.orderNumber },
    },
    {
      recipientRole: 'super_admin',
      title: `New Order ${order.orderNumber}`,
      message: `${orderSummary} • ₹${order.totalAmount}`,
      type: 'order',
      link: '/admin',
      metadata: { orderId: order._id, orderNumber: order.orderNumber },
    },
    {
      recipientRole: 'manager',
      title: `New Order ${order.orderNumber}`,
      message: `${orderSummary} • ₹${order.totalAmount}`,
      type: 'order',
      link: '/admin',
      metadata: { orderId: order._id, orderNumber: order.orderNumber },
    },
  ];

  if (order.paymentStatus !== 'paid') {
    orderNotifs.push({
      recipientRole: 'cashier',
      title: `Pending Bill ${order.orderNumber}`,
      message: `Collect ₹${order.totalAmount} • ${orderSummary}`,
      type: 'order',
      link: '/pos',
      metadata: { orderId: order._id, orderNumber: order.orderNumber },
    });
  }

  if (order.orderType === 'delivery') {
    orderNotifs.push({
      recipientRole: 'delivery_partner',
      title: `New Delivery Order ${order.orderNumber}`,
      message: `${order.customerName} • ₹${order.totalAmount}`,
      type: 'order',
      link: '/staff',
      metadata: { orderId: order._id, orderNumber: order.orderNumber },
    });
  }

  await Notification.insertMany(orderNotifs);

  if (initialOrderStatus === 'confirmed') {
    emitOrderEvent('order:new', {
      orderId: order._id.toString(),
      orderNumber: order.orderNumber,
      kotNumber: order.kotNumber,
      tableNumber: order.tableNumber,
      orderType: order.orderType,
      status: order.status,
      order,
    });
  } else {
    await Notification.insertMany([
    {
      recipientRole: 'super_admin',
      title: `Order Refunded: ${order.orderNumber}`,
      message: `₹${order.totalAmount} refunded (${order.cancellationReason})`,
      type: 'payment',
      link: '/admin',
    },
    {
      recipientRole: 'manager',
      title: `Order Refunded: ${order.orderNumber}`,
      message: `₹${order.totalAmount} refunded (${order.cancellationReason})`,
      type: 'payment',
      link: '/admin',
    },
    {
      recipientRole: 'waiter',
      title: `Order Cancelled/Refunded: ${order.orderNumber}`,
      message: `${order.tableNumber ? `Table ${order.tableNumber}` : order.customerName} was refunded`,
      type: 'order',
      link: '/pos',
    },
  ]);

  emitOrderEvent('order:status', {
      orderId: order._id.toString(),
      orderNumber: order.orderNumber,
      orderType: order.orderType,
      status: order.status,
      order,
    });
  }

  if (order.customerEmail) {
    void sendEmail({
      to: order.customerEmail,
      subject: `Order Confirmed — ${order.orderNumber} | Mootku Cafe & Resto`,
      html: `<h2>Thank you for your order, ${order.customerName}!</h2><p>Order <strong>${order.orderNumber}</strong> totaling <strong>₹${order.totalAmount}</strong> has been received at Mootku Cafe & Resto.</p>`,
    });
  }

  if (order.customerPhone) {
    void sendSms({
      to: order.customerPhone,
      body: `Mootku Cafe: Your order ${order.orderNumber} (₹${order.totalAmount}) is received! Track live status using ID ${order.orderNumber}.`,
    });
  }

  res.status(201).json({ success: true, order });
});

export const listOrders = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { status, orderType, paymentStatus, search, limit = '50' } = req.query;
  const filter: Record<string, unknown> = {};

  if (req.user?.role === 'customer') {
    filter.customerId = req.user.id;
  } else if (req.user?.role === 'kitchen') {
    // Kitchen can view unassigned or assigned orders unless filtered
    if (req.query.assignedOnly === 'true') {
      filter.assignedChefId = req.user.id;
    }
  }

  if (status && status !== 'all') filter.status = status;
  if (orderType && orderType !== 'all') filter.orderType = orderType;
  if (paymentStatus && paymentStatus !== 'all') filter.paymentStatus = paymentStatus;
  if (search) {
    const q = String(search).trim();
    filter.$or = [
      { orderNumber: { $regex: q, $options: 'i' } },
      { customerName: { $regex: q, $options: 'i' } },
      { tableNumber: { $regex: q, $options: 'i' } },
    ];
  }

  const orders = await Order.find(filter)
    .sort({ createdAt: -1 })
    .limit(Math.min(200, parseInt(String(limit), 10) || 50));

  res.json({ success: true, orders });
});

export const getOrder = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const idOrNumber = String(req.params.idOrNumber);
  const query = /^[0-9a-fA-F]{24}$/.test(idOrNumber)
    ? { _id: idOrNumber }
    : { orderNumber: idOrNumber };

  const order = await Order.findOne(query);
  if (!order) throw new ApiError(404, 'Order not found.');

  res.json({ success: true, order });
});

export const updateOrderStatus = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { status, cancellationReason, assignedChefId } = req.body;
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found.');

  order.status = status;
  if (assignedChefId) order.assignedChefId = assignedChefId;

  const now = new Date();
  if (status === 'confirmed') order.confirmedAt = now;
  if (status === 'preparing') order.preparingAt = now;
  if (status === 'ready') order.readyAt = now;
  if (status === 'served') order.servedAt = now;
  if (status === 'completed') order.completedAt = now;
  if (status === 'cancelled') {
    order.cancelledAt = now;
    order.cancellationReason = cancellationReason || 'Cancelled by staff';
  }

  await order.save();

  // Release table on completion or cancellation
  if ((status === 'completed' || status === 'cancelled') && order.tableId) {
    await Table.findByIdAndUpdate(order.tableId, {
      status: status === 'completed' ? 'cleaning' : 'available',
      $unset: { currentOrderId: 1 },
    });
  }

  // Trigger recipe-based inventory deduction & customer loyalty update on completion
  if (status === 'completed') {
    await deductInventoryForOrder(order._id.toString(), req.user?.id);

    if (order.customerId) {
      const customer = await Customer.findOne({ userId: order.customerId });
      if (customer) {
        customer.loyaltyPoints += order.loyaltyPointsEarned;
        customer.totalOrders += 1;
        customer.totalSpent += order.totalAmount;
        customer.lastOrderAt = now;
        if (customer.totalSpent >= 15000) customer.tier = 'Gold';
        else if (customer.totalSpent >= 5000) customer.tier = 'Silver';
        await customer.save();
      }
    }
  }

  if (req.user) {
    void recordAuditLog({
      req,
      actorId: req.user.id,
      actorName: req.user.name,
      actorRole: req.user.role,
      action: `ORDER_STATUS_${status.toUpperCase()}`,
      resource: 'Order',
      resourceId: order._id.toString(),
      details: { orderNumber: order.orderNumber },
    });
  }

  const statusNotes: {
    recipientRole: 'super_admin' | 'manager' | 'cashier' | 'waiter' | 'kitchen' | 'delivery_partner';
    title: string;
    message: string;
    type: 'order';
    link: string;
    metadata: Record<string, unknown>;
  }[] = [];

  const placeLabel = order.tableNumber ? `Table ${order.tableNumber}` : order.customerName;
  if (status === 'ready') {
    statusNotes.push(
      {
        recipientRole: 'waiter',
        title: `Order Ready: ${order.orderNumber}`,
        message: `${placeLabel} (${order.kotNumber}) is ready to serve!`,
        type: 'order',
        link: '/pos',
        metadata: { orderId: order._id, orderNumber: order.orderNumber },
      },
      {
        recipientRole: 'cashier',
        title: `Order Ready for Billing: ${order.orderNumber}`,
        message: `${placeLabel} • ₹${order.totalAmount} (${order.paymentStatus})`,
        type: 'order',
        link: '/pos',
        metadata: { orderId: order._id, orderNumber: order.orderNumber },
      },
      {
        recipientRole: 'super_admin',
        title: `Kitchen Ready: ${order.orderNumber}`,
        message: `${placeLabel} marked ready`,
        type: 'order',
        link: '/admin',
        metadata: { orderId: order._id, orderNumber: order.orderNumber },
      },
      {
        recipientRole: 'manager',
        title: `Kitchen Ready: ${order.orderNumber}`,
        message: `${placeLabel} marked ready`,
        type: 'order',
        link: '/admin',
        metadata: { orderId: order._id, orderNumber: order.orderNumber },
      }
    );
    if (order.orderType === 'delivery') {
      statusNotes.push({
        recipientRole: 'delivery_partner',
        title: `Pickup Ready: ${order.orderNumber}`,
        message: `${order.customerName} delivery is ready for dispatch`,
        type: 'order',
        link: '/staff',
        metadata: { orderId: order._id, orderNumber: order.orderNumber },
      });
    }
  } else if (status === 'confirmed') {
    statusNotes.push({
      recipientRole: 'kitchen',
      title: `Confirmed KOT ${order.kotNumber}`,
      message: `${placeLabel} • ${order.items.length} items ready to cook`,
      type: 'order',
      link: '/kitchen',
      metadata: { orderId: order._id, orderNumber: order.orderNumber },
    });
  } else if (status === 'cancelled') {
    statusNotes.push(
      {
        recipientRole: 'kitchen',
        title: `Cancelled: ${order.orderNumber}`,
        message: `${placeLabel} • ${order.cancellationReason}`,
        type: 'order',
        link: '/kitchen',
        metadata: { orderId: order._id, orderNumber: order.orderNumber },
      },
      {
        recipientRole: 'waiter',
        title: `Order Cancelled: ${order.orderNumber}`,
        message: `${placeLabel} • ${order.cancellationReason}`,
        type: 'order',
        link: '/pos',
        metadata: { orderId: order._id, orderNumber: order.orderNumber },
      }
    );
  }

  if (statusNotes.length > 0) {
    void Notification.insertMany(statusNotes).catch(() => {});
  }

  if (status === 'ready' && order.customerPhone) {
    void sendSms({
      to: order.customerPhone,
      body: `Mootku Cafe: Your order ${order.orderNumber} is READY! Enjoy your meal.`,
    });
  }

  emitOrderEvent(status === 'confirmed' ? 'order:new' : 'order:status', {
    orderId: order._id.toString(),
    orderNumber: order.orderNumber,
    kotNumber: order.kotNumber,
    tableNumber: order.tableNumber,
    orderType: order.orderType,
    customerId: order.customerId?.toString(),
    status: order.status,
    order,
  });

  res.json({ success: true, order });
});

export const settleOrderPayment = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { paymentMethod, splitPayments, transactionRef, markCompleted } = req.body;
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found.');

  order.paymentStatus = 'paid';
  order.paymentMethod = paymentMethod || order.paymentMethod;
  if (splitPayments) order.splitPayments = splitPayments;
  if (markCompleted && order.status !== 'cancelled') {
    order.status = 'completed';
    order.completedAt = new Date();
  }
  await order.save();

  if (markCompleted) {
    await deductInventoryForOrder(order._id.toString(), req.user?.id);
    if (order.tableId) {
      await Table.findByIdAndUpdate(order.tableId, {
        status: 'cleaning',
        $unset: { currentOrderId: 1 },
      });
    }
  }

  await Payment.create({
    orderId: order._id,
    orderNumber: order.orderNumber,
    customerId: order.customerId,
    amount: order.totalAmount,
    method: order.paymentMethod,
    status: 'captured',
    transactionRef,
    processedBy: req.user?.id,
    paidAt: new Date(),
  });

  await Notification.insertMany([
    {
      recipientRole: 'super_admin',
      title: `Payment Collected: ${order.orderNumber}`,
      message: `₹${order.totalAmount} via ${order.paymentMethod.toUpperCase()}`,
      type: 'payment',
      link: '/admin',
    },
    {
      recipientRole: 'manager',
      title: `Payment Collected: ${order.orderNumber}`,
      message: `₹${order.totalAmount} via ${order.paymentMethod.toUpperCase()}`,
      type: 'payment',
      link: '/admin',
    },
    {
      recipientRole: 'waiter',
      title: `Bill Paid: ${order.orderNumber}`,
      message: `${order.tableNumber ? `Table ${order.tableNumber}` : order.customerName} • ₹${order.totalAmount} paid`,
      type: 'payment',
      link: '/pos',
    },
  ]);

  emitOrderEvent('order:payment', {
    orderId: order._id.toString(),
    orderNumber: order.orderNumber,
    paymentStatus: order.paymentStatus,
    order,
  });

  res.json({ success: true, order });
});

export const refundOrder = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { reason } = req.body;
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found.');

  order.paymentStatus = 'refunded';
  order.status = 'cancelled';
  order.cancelledAt = new Date();
  order.cancellationReason = reason || 'Refund processed';
  await order.save();

  await Payment.findOneAndUpdate(
    { orderId: order._id },
    { status: 'refunded', refundAmount: order.totalAmount, refundReason: reason }
  );

  if (order.tableId) {
    await Table.findByIdAndUpdate(order.tableId, {
      status: 'available',
      $unset: { currentOrderId: 1 },
    });
  }

  await Notification.insertMany([
    {
      recipientRole: 'super_admin',
      title: `Order Refunded: ${order.orderNumber}`,
      message: `₹${order.totalAmount} refunded (${order.cancellationReason})`,
      type: 'payment',
      link: '/admin',
    },
    {
      recipientRole: 'manager',
      title: `Order Refunded: ${order.orderNumber}`,
      message: `₹${order.totalAmount} refunded (${order.cancellationReason})`,
      type: 'payment',
      link: '/admin',
    },
    {
      recipientRole: 'waiter',
      title: `Order Cancelled/Refunded: ${order.orderNumber}`,
      message: `${order.tableNumber ? `Table ${order.tableNumber}` : order.customerName} was refunded`,
      type: 'order',
      link: '/pos',
    },
  ]);

  emitOrderEvent('order:status', {
    orderId: order._id.toString(),
    orderNumber: order.orderNumber,
    status: order.status,
    order,
  });

  res.json({ success: true, order });
});
