import { Request, Response } from 'express';
import {
  Customer,
  InventoryItem,
  MenuItem,
  Order,
  Reservation,
  StockMovement,
  Table,
} from '../models';
import { asyncHandler } from '../utils/apiError';

export const getDashboardAnalytics = asyncHandler(async (req: Request, res: Response) => {
  const { range = '30d', startDate, endDate } = req.query;

  let start = new Date();
  if (startDate && endDate) {
    start = new Date(String(startDate));
  } else {
    const days = range === '7d' ? 7 : range === '90d' ? 90 : range === 'today' ? 1 : 30;
    start.setDate(start.getDate() - days);
  }
  const end = endDate ? new Date(String(endDate)) : new Date();

  const matchStage = {
    createdAt: { $gte: start, $lte: end },
    status: { $ne: 'cancelled' },
  };

  const [
    summaryAgg,
    dailySales,
    categoryRevenue,
    paymentMethods,
    peakHours,
    topItems,
    lowItems,
    activeOrdersCount,
    occupiedTablesCount,
    totalTablesCount,
    pendingReservations,
    lowStockItems,
    wastageMovements,
    repeatCustomers,
    totalCustomers,
  ] = await Promise.all([
    Order.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: '$totalAmount' },
          totalOrders: { $sum: 1 },
          avgOrderValue: { $avg: '$totalAmount' },
          totalTax: { $sum: '$taxAmount' },
          totalDiscounts: { $sum: '$discountAmount' },
        },
      },
    ]),
    Order.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          revenue: { $sum: '$totalAmount' },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Order.aggregate([
      { $match: matchStage },
      { $unwind: '$items' },
      {
        $lookup: {
          from: 'menuitems',
          localField: 'items.menuItemId',
          foreignField: '_id',
          as: 'menuDoc',
        },
      },
      {
        $group: {
          _id: { $ifNull: [{ $arrayElemAt: ['$menuDoc.categoryName', 0] }, 'Other'] },
          revenue: { $sum: '$items.itemTotal' },
          quantity: { $sum: '$items.quantity' },
        },
      },
      { $sort: { revenue: -1 } },
    ]),
    Order.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: '$paymentMethod',
          amount: { $sum: '$totalAmount' },
          count: { $sum: 1 },
        },
      },
    ]),
    Order.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: { $hour: '$placedAt' },
          orders: { $sum: 1 },
          revenue: { $sum: '$totalAmount' },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    MenuItem.find({ isActive: true }).sort({ orderCount: -1 }).limit(8).select('name categoryName price orderCount rating image'),
    MenuItem.find({ isActive: true }).sort({ orderCount: 1 }).limit(6).select('name categoryName price orderCount'),
    Order.countDocuments({ status: { $in: ['placed', 'confirmed', 'preparing', 'ready'] } }),
    Table.countDocuments({ status: 'occupied' }),
    Table.countDocuments(),
    Reservation.countDocuments({ status: { $in: ['pending', 'confirmed'] } }),
    InventoryItem.find({ $expr: { $lte: ['$quantity', '$lowStockThreshold'] } }).limit(10),
    StockMovement.find({ type: 'wastage', createdAt: { $gte: start, $lte: end } }).sort({ createdAt: -1 }).limit(20),
    Customer.countDocuments({ totalOrders: { $gte: 2 } }),
    Customer.countDocuments(),
  ]);

  const summary = summaryAgg[0] || {
    totalRevenue: 0,
    totalOrders: 0,
    avgOrderValue: 0,
    totalTax: 0,
    totalDiscounts: 0,
  };

  res.json({
    success: true,
    summary: {
      totalRevenue: Math.round(summary.totalRevenue),
      totalOrders: summary.totalOrders,
      avgOrderValue: Math.round(summary.avgOrderValue || 0),
      totalTax: Math.round(summary.totalTax),
      totalDiscounts: Math.round(summary.totalDiscounts),
      activeOrdersCount,
      occupiedTablesCount,
      totalTablesCount,
      pendingReservations,
      lowStockCount: lowStockItems.length,
      retentionRate:
        totalCustomers > 0 ? Math.round((repeatCustomers / totalCustomers) * 100) : 0,
      repeatCustomers,
      totalCustomers,
    },
    charts: {
      dailySales: dailySales.map((d) => ({
        date: d._id,
        revenue: Math.round(d.revenue),
        orders: d.orders,
      })),
      categoryRevenue: categoryRevenue.map((c) => ({
        category: c._id,
        revenue: Math.round(c.revenue),
        quantity: c.quantity,
      })),
      paymentMethods: paymentMethods.map((p) => ({
        method: String(p._id).toUpperCase(),
        amount: Math.round(p.amount),
        count: p.count,
      })),
      peakHours: peakHours.map((h) => ({
        hour: `${String(h._id).padStart(2, '0')}:00`,
        orders: h.orders,
        revenue: Math.round(h.revenue),
      })),
    },
    topItems,
    lowItems,
    lowStockItems,
    wastageMovements,
  });
});
