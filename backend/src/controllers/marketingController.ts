import { Request, Response } from 'express';
import { Coupon, Customer, Offer } from '../models';
import { ApiError, asyncHandler } from '../utils/apiError';

export const listCoupons = asyncHandler(async (req: Request, res: Response) => {
  const activeOnly = req.query.activeOnly === 'true';
  const filter = activeOnly ? { isActive: true, validUntil: { $gte: new Date() } } : {};
  const coupons = await Coupon.find(filter).sort({ createdAt: -1 });
  res.json({ success: true, coupons });
});

export const validateCoupon = asyncHandler(async (req: Request, res: Response) => {
  const { code, subtotal = 0 } = req.body;
  const coupon = await Coupon.findOne({ code: String(code).toUpperCase(), isActive: true });
  if (!coupon) throw new ApiError(404, 'Coupon code not found or inactive.');

  const now = new Date();
  if (now < coupon.validFrom || now > coupon.validUntil) {
    throw new ApiError(400, 'This coupon has expired.');
  }
  if (coupon.usedCount >= coupon.usageLimit) {
    throw new ApiError(400, 'Coupon usage limit reached.');
  }
  if (subtotal < coupon.minOrderValue) {
    throw new ApiError(400, `Minimum order ₹${coupon.minOrderValue} required.`);
  }

  let discount =
    coupon.discountType === 'percentage'
      ? (subtotal * coupon.discountValue) / 100
      : coupon.discountValue;

  if (coupon.maxDiscount && discount > coupon.maxDiscount) {
    discount = coupon.maxDiscount;
  }

  res.json({
    success: true,
    coupon,
    discountAmount: Number(discount.toFixed(2)),
  });
});

export const createCoupon = asyncHandler(async (req: Request, res: Response) => {
  const coupon = await Coupon.create(req.body);
  res.status(201).json({ success: true, coupon });
});

export const updateCoupon = asyncHandler(async (req: Request, res: Response) => {
  const coupon = await Coupon.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!coupon) throw new ApiError(404, 'Coupon not found.');
  res.json({ success: true, coupon });
});

export const deleteCoupon = asyncHandler(async (req: Request, res: Response) => {
  await Coupon.findByIdAndDelete(req.params.id);
  res.json({ success: true, message: 'Coupon deleted.' });
});

export const listOffers = asyncHandler(async (req: Request, res: Response) => {
  const activeOnly = req.query.activeOnly === 'true';
  const filter = activeOnly ? { isActive: true, endDate: { $gte: new Date() } } : {};
  const offers = await Offer.find(filter).sort({ createdAt: -1 });
  res.json({ success: true, offers });
});

export const createOffer = asyncHandler(async (req: Request, res: Response) => {
  const offer = await Offer.create(req.body);
  res.status(201).json({ success: true, offer });
});

export const updateOffer = asyncHandler(async (req: Request, res: Response) => {
  const offer = await Offer.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!offer) throw new ApiError(404, 'Offer not found.');
  res.json({ success: true, offer });
});

export const getLoyaltySegments = asyncHandler(async (_req: Request, res: Response) => {
  const customers = await Customer.find()
    .populate('userId', 'name email phone')
    .sort({ totalSpent: -1 });

  const tierBreakdown = {
    Gold: customers.filter((c) => c.tier === 'Gold').length,
    Silver: customers.filter((c) => c.tier === 'Silver').length,
    Bronze: customers.filter((c) => c.tier === 'Bronze').length,
  };

  res.json({ success: true, customers, tierBreakdown });
});
