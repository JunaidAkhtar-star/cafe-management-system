import { Response } from 'express';
import { Order, Staff, User } from '../models';
import { AuthenticatedRequest } from '../middleware/auth';
import { ApiError, asyncHandler } from '../utils/apiError';

export const listStaff = asyncHandler(async (_req, res: Response) => {
  const staff = await Staff.find()
    .populate('userId', 'name email phone avatar isActive lastLoginAt')
    .sort({ createdAt: -1 });
  res.json({ success: true, staff });
});

export const createStaff = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { name, email, phone, password, role, department, shiftName, shiftStart, shiftEnd, weeklyOff, salary } =
    req.body;

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) throw new ApiError(409, 'User with this email already exists.');

  const user = await User.create({
    name,
    email: email.toLowerCase(),
    phone,
    password: password || 'BrewStaff@123',
    role,
  });

  const employeeCode = `EMP-${Math.floor(1000 + Math.random() * 9000)}`;
  const staff = await Staff.create({
    userId: user._id,
    employeeCode,
    role,
    department,
    shiftName,
    shiftStart,
    shiftEnd,
    weeklyOff,
    salary,
  });

  const populated = await staff.populate('userId', 'name email phone avatar isActive');
  res.status(201).json({ success: true, staff: populated });
});

export const updateStaff = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const staff = await Staff.findById(req.params.id);
  if (!staff) throw new ApiError(404, 'Staff member not found.');

  const { name, phone, isActive, ...staffUpdates } = req.body;
  if (name || phone !== undefined || isActive !== undefined || staffUpdates.role) {
    await User.findByIdAndUpdate(staff.userId, {
      ...(name && { name }),
      ...(phone !== undefined && { phone }),
      ...(isActive !== undefined && { isActive }),
      ...(staffUpdates.role && { role: staffUpdates.role }),
    });
  }

  Object.assign(staff, staffUpdates);
  await staff.save();
  const populated = await staff.populate('userId', 'name email phone avatar isActive');
  res.json({ success: true, staff: populated });
});

export const checkInOrOut = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const staff = await Staff.findById(req.params.id);
  if (!staff) throw new ApiError(404, 'Staff member not found.');

  const today = new Date().toISOString().slice(0, 10);
  const { action } = req.body; // 'check_in' | 'check_out'

  let log = staff.attendance.find((a) => a.date === today);
  if (action === 'check_in') {
    if (!log) {
      staff.attendance.push({
        date: today,
        checkIn: new Date(),
        status: 'present',
        hoursWorked: 0,
      });
    } else if (!log.checkIn) {
      log.checkIn = new Date();
    }
  } else if (action === 'check_out' && log && log.checkIn) {
    log.checkOut = new Date();
    const diffMs = log.checkOut.getTime() - new Date(log.checkIn).getTime();
    log.hoursWorked = Number((diffMs / (1000 * 60 * 60)).toFixed(2));
  }

  await staff.save();
  res.json({ success: true, staff });
});

export const getStaffPerformance = asyncHandler(async (_req, res: Response) => {
  const staffList = await Staff.find().populate('userId', 'name email role');
  const ordersByWaiter = await Order.aggregate([
    { $match: { status: { $ne: 'cancelled' }, waiterId: { $exists: true } } },
    {
      $group: {
        _id: '$waiterId',
        ordersCount: { $sum: 1 },
        revenueGenerated: { $sum: '$totalAmount' },
      },
    },
  ]);

  const map = new Map(ordersByWaiter.map((o) => [o._id.toString(), o]));
  const report = staffList.map((s) => {
    const uid = (s.userId as { _id: { toString(): string }; name?: string })._id.toString();
    const stats = map.get(uid);
    return {
      staffId: s._id,
      employeeCode: s.employeeCode,
      name: (s.userId as { name?: string }).name || 'Staff',
      role: s.role,
      department: s.department,
      ordersHandled: stats?.ordersCount || s.ordersHandled,
      revenueGenerated: stats?.revenueGenerated || 0,
      averageRating: s.averageRating,
      attendanceDays: s.attendance.length,
    };
  });

  res.json({ success: true, report });
});
