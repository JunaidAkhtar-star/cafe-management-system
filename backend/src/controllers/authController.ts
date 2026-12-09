import { Response } from 'express';
import crypto from 'crypto';
import { Customer, MenuItem, Order, RolePermission, Staff, User } from '../models';
import { AuthenticatedRequest } from '../middleware/auth';
import { ApiError, asyncHandler } from '../utils/apiError';
import { clearAuthCookie, setAuthCookie, signToken } from '../utils/jwt';
import { recordAuditLog } from '../utils/audit';

export const register = asyncHandler(async (req, res: Response) => {
  const { name, email, phone, password, referralCode } = req.body;

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const user = await User.create({
    name,
    email: email.toLowerCase(),
    phone,
    password,
    role: 'customer',
  });

  const ownReferral = `BNB-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  let bonusPoints = 100;

  if (referralCode) {
    const referrer = await Customer.findOne({ referralCode: referralCode.toUpperCase() });
    if (referrer) {
      referrer.loyaltyPoints += 150;
      await referrer.save();
      bonusPoints = 150;
    }
  }

  const customer = await Customer.create({
    userId: user._id,
    referralCode: ownReferral,
    referredBy: referralCode?.toUpperCase(),
    loyaltyPoints: bonusPoints,
    tier: 'Bronze',
  });

  const token = signToken({
    userId: user._id.toString(),
    email: user.email,
    role: user.role,
    name: user.name,
  });
  setAuthCookie(res, token);

  res.status(201).json({
    success: true,
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      avatar: user.avatar,
    },
    customer,
  });
});

export const login = asyncHandler(async (req, res: Response) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');

  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Your account has been deactivated. Contact café management.');
  }

  void User.updateOne({ _id: user._id }, { $set: { lastLoginAt: new Date() } }).exec();

  const token = signToken({
    userId: user._id.toString(),
    email: user.email,
    role: user.role,
    name: user.name,
  });
  setAuthCookie(res, token);

  const [customer, staff, rolePerm] = await Promise.all([
    user.role === 'customer' ? Customer.findOne({ userId: user._id }).populate('favorites') : null,
    user.role !== 'customer' ? Staff.findOne({ userId: user._id }) : null,
    RolePermission.findOne({ role: user.role }),
  ]);

  void recordAuditLog({
    req,
    actorId: user._id.toString(),
    actorName: user.name,
    actorRole: user.role,
    action: 'LOGIN',
    resource: 'Auth',
  });

  res.json({
    success: true,
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      avatar: user.avatar,
      branchId: user.branchId,
      permissions: rolePerm?.permissions || [],
    },
    customer,
    staff,
  });
});

export const logout = asyncHandler(async (_req, res: Response) => {
  clearAuthCookie(res);
  res.json({ success: true, message: 'Signed out successfully.' });
});

export const getMe = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) throw new ApiError(401, 'Not authenticated.');

  const user = await User.findById(req.user.id);
  if (!user) throw new ApiError(404, 'User not found.');

  const [customer, staff, rolePerm] = await Promise.all([
    user.role === 'customer' ? Customer.findOne({ userId: user._id }).populate('favorites') : null,
    user.role !== 'customer' ? Staff.findOne({ userId: user._id }) : null,
    RolePermission.findOne({ role: user.role }),
  ]);

  res.json({
    success: true,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      avatar: user.avatar,
      branchId: user.branchId,
      permissions: rolePerm?.permissions || [],
    },
    customer,
    staff,
  });
});

export const updateProfile = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) throw new ApiError(401, 'Not authenticated.');
  const { name, phone, avatar, dietaryPreferences } = req.body;

  const user = await User.findByIdAndUpdate(
    req.user.id,
    { ...(name && { name }), ...(phone && { phone }), ...(avatar !== undefined && { avatar }) },
    { new: true }
  );

  if (dietaryPreferences && req.user.role === 'customer') {
    await Customer.findOneAndUpdate({ userId: req.user.id }, { dietaryPreferences });
  }

  res.json({ success: true, user });
});

export const toggleFavorite = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) throw new ApiError(401, 'Not authenticated.');
  const { menuItemId } = req.params;

  const item = await MenuItem.findById(menuItemId);
  if (!item) throw new ApiError(404, 'Menu item not found.');

  let customer = await Customer.findOne({ userId: req.user.id });
  if (!customer) {
    customer = await Customer.create({
      userId: req.user.id,
      referralCode: `BNB-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
    });
  }

  const idx = customer.favorites.findIndex((id) => id.toString() === menuItemId);
  let isFavorited = false;
  if (idx >= 0) {
    customer.favorites.splice(idx, 1);
  } else {
    customer.favorites.push(item._id);
    isFavorited = true;
  }
  await customer.save();

  res.json({ success: true, isFavorited, favorites: customer.favorites });
});

export const addAddress = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) throw new ApiError(401, 'Not authenticated.');
  const customer = await Customer.findOne({ userId: req.user.id });
  if (!customer) throw new ApiError(404, 'Customer profile not found.');

  if (req.body.isDefault) {
    customer.addresses.forEach((a) => {
      a.isDefault = false;
    });
  }
  customer.addresses.push(req.body);
  await customer.save();

  res.status(201).json({ success: true, addresses: customer.addresses });
});

export const deleteAddress = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) throw new ApiError(401, 'Not authenticated.');
  const customer = await Customer.findOne({ userId: req.user.id });
  if (!customer) throw new ApiError(404, 'Customer profile not found.');

  customer.addresses = customer.addresses.filter(
    (a) => (a as { _id?: { toString(): string } })._id?.toString() !== req.params.addressId
  );
  await customer.save();

  res.json({ success: true, addresses: customer.addresses });
});

export const getMyOrders = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) throw new ApiError(401, 'Not authenticated.');
  const orders = await Order.find({ customerId: req.user.id }).sort({ createdAt: -1 }).limit(50);
  res.json({ success: true, orders });
});
