import { Request, Response } from 'express';
import { MenuItem, Review } from '../models';
import { AuthenticatedRequest } from '../middleware/auth';
import { ApiError, asyncHandler } from '../utils/apiError';

export const listReviews = asyncHandler(async (req: Request, res: Response) => {
  const { menuItemId, featured } = req.query;
  const filter: Record<string, unknown> = { isApproved: true };
  if (menuItemId) filter.menuItemId = menuItemId;
  if (featured === 'true') filter.isFeatured = true;

  const reviews = await Review.find(filter)
    .populate('menuItemId', 'name slug image')
    .sort({ createdAt: -1 })
    .limit(50);

  res.json({ success: true, reviews });
});

export const createReview = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { menuItemId, orderId, rating, title, comment, photos, customerName } = req.body;

  const review = await Review.create({
    menuItemId,
    orderId,
    customerId: req.user?.id,
    customerName: req.user?.name || customerName || 'Café Guest',
    rating,
    title,
    comment,
    photos: photos || [],
  });

  if (menuItemId) {
    const stats = await Review.aggregate([
      { $match: { menuItemId: review.menuItemId, isApproved: true } },
      { $group: { _id: '$menuItemId', avgRating: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]);
    if (stats[0]) {
      await MenuItem.findByIdAndUpdate(menuItemId, {
        rating: Number(stats[0].avgRating.toFixed(1)),
        reviewCount: stats[0].count,
      });
    }
  }

  res.status(201).json({ success: true, review });
});

export const replyReview = asyncHandler(async (req: Request, res: Response) => {
  const review = await Review.findByIdAndUpdate(
    req.params.id,
    { reply: req.body.reply, isFeatured: req.body.isFeatured },
    { new: true }
  );
  if (!review) throw new ApiError(404, 'Review not found.');
  res.json({ success: true, review });
});
