import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  phone: z.string().min(8).max(20).optional(),
  password: z.string().min(6).max(100),
  referralCode: z.string().optional(),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const createOrderSchema = z.object({
  orderType: z.enum(['dine_in', 'takeaway', 'delivery', 'qr_order']),
  customerName: z.string().min(1).default('Walk-in Guest'),
  customerPhone: z.string().optional(),
  customerEmail: z.string().email().optional().or(z.literal('')),
  tableId: z.string().optional(),
  tableNumber: z.string().optional(),
  tablePin: z.string().optional(),
  waiterId: z.string().optional(),
  assignedChefId: z.string().optional(),
  guestCount: z.number().int().min(1).max(30).default(1),
  deliveryAddress: z
    .object({
      street: z.string(),
      landmark: z.string().optional(),
      city: z.string(),
      pincode: z.string(),
    })
    .optional(),
  items: z
    .array(
      z.object({
        menuItemId: z.string(),
        quantity: z.number().int().min(1).max(20),
        selectedVariants: z
          .array(
            z.object({
              group: z.string(),
              label: z.string(),
              priceDelta: z.number(),
            })
          )
          .optional()
          .default([]),
        selectedAddOns: z
          .array(
            z.object({
              name: z.string(),
              price: z.number(),
            })
          )
          .optional()
          .default([]),
        notes: z.string().optional(),
      })
    )
    .min(1),
  couponCode: z.string().optional(),
  manualDiscount: z.number().min(0).optional(),
  loyaltyPointsToRedeem: z.number().int().min(0).optional(),
  paymentMethod: z
    .enum(['cash', 'card', 'upi', 'wallet', 'razorpay', 'split', 'cod'])
    .default('cash'),
  paymentStatus: z
    .enum(['pending', 'paid', 'partially_paid', 'refunded', 'failed'])
    .optional(),
  splitPayments: z
    .array(
      z.object({
        method: z.string(),
        amount: z.number().min(0),
        reference: z.string().optional(),
      })
    )
    .optional(),
  notes: z.string().optional(),
  includeServiceCharge: z.boolean().optional(),
});

export const reservationSchema = z.object({
  customerName: z.string().min(2),
  customerEmail: z.string().email(),
  customerPhone: z.string().min(8),
  date: z.string().min(8),
  timeSlot: z.string().min(3),
  guests: z.number().int().min(1).max(20),
  occasion: z
    .enum(['Casual', 'Birthday', 'Anniversary', 'Business Meeting', 'Date Night', 'Family Gathering'])
    .default('Casual'),
  seatingPreference: z.string().default('Any'),
  specialRequest: z.string().optional(),
});

export const reviewSchema = z.object({
  menuItemId: z.string().optional(),
  orderId: z.string().optional(),
  customerName: z.string().min(2).optional(),
  rating: z.number().int().min(1).max(5),
  title: z.string().optional(),
  comment: z.string().min(3).max(1000),
  photos: z.array(z.string()).optional(),
});
