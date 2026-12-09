import { Request, Response } from 'express';
import crypto from 'crypto';
import { Order, Payment } from '../models';
import { AuthenticatedRequest } from '../middleware/auth';
import { ApiError, asyncHandler } from '../utils/apiError';
import { isRazorpayConfigured, razorpayClient } from '../config/razorpay';
import { env } from '../config/env';
import { emitOrderEvent } from '../config/socket';

export const createRazorpayOrder = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { orderId } = req.body;
  const order = await Order.findById(orderId);
  if (!order) throw new ApiError(404, 'Order not found.');

  const amountPaise = Math.round(order.totalAmount * 100);

  if (!isRazorpayConfigured || !razorpayClient) {
    // Graceful test-mode fallback when Razorpay keys are placeholders
    const mockRzOrder = {
      id: `order_demo_${Date.now()}`,
      amount: amountPaise,
      currency: 'INR',
      receipt: order.orderNumber,
      isDemoMode: true,
    };
    return res.json({
      success: true,
      keyId: env.RAZORPAY_KEY_ID || 'rzp_test_demo',
      razorpayOrder: mockRzOrder,
    });
  }

  const rpOrder = await razorpayClient.orders.create({
    amount: amountPaise,
    currency: 'INR',
    receipt: order.orderNumber,
  });

  await Payment.create({
    orderId: order._id,
    orderNumber: order.orderNumber,
    customerId: order.customerId,
    amount: order.totalAmount,
    method: 'razorpay',
    status: 'created',
    razorpayOrderId: rpOrder.id,
  });

  res.json({
    success: true,
    keyId: env.RAZORPAY_KEY_ID,
    razorpayOrder: rpOrder,
  });
});

export const verifyRazorpayPayment = asyncHandler(async (req: Request, res: Response) => {
  const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature, isDemoMode } =
    req.body;

  const order = await Order.findById(orderId);
  if (!order) throw new ApiError(404, 'Order not found.');

  if (!isDemoMode && isRazorpayConfigured) {
    const generated = crypto
      .createHmac('sha256', env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    if (generated !== razorpay_signature) {
      throw new ApiError(400, 'Invalid Razorpay payment signature.');
    }
  }

  order.paymentStatus = 'paid';
  order.paymentMethod = 'razorpay';
  if (!isDemoMode && isRazorpayConfigured && order.status === 'placed') {
    order.status = 'confirmed';
    order.confirmedAt = new Date();
  }
  await order.save();

  await Payment.findOneAndUpdate(
    { orderId: order._id },
    {
      orderId: order._id,
      orderNumber: order.orderNumber,
      amount: order.totalAmount,
      method: 'razorpay',
      status: 'captured',
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id || `pay_demo_${Date.now()}`,
      razorpaySignature: razorpay_signature,
      paidAt: new Date(),
    },
    { upsert: true, new: true }
  );

  emitOrderEvent('order:payment', {
    orderId: order._id.toString(),
    orderNumber: order.orderNumber,
    paymentStatus: 'paid',
    order,
  });

  res.json({ success: true, order });
});

export const listPayments = asyncHandler(async (_req: Request, res: Response) => {
  const payments = await Payment.find().sort({ createdAt: -1 }).limit(100);
  res.json({ success: true, payments });
});
