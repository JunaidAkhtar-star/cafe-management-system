import { Request, Response } from 'express';
import { AddOn, MenuCategory, MenuItem, Variant } from '../models';
import { AuthenticatedRequest } from '../middleware/auth';
import { ApiError, asyncHandler } from '../utils/apiError';
import { recordAuditLog } from '../utils/audit';
import { getIO } from '../config/socket';

export const listCategories = asyncHandler(async (req: Request, res: Response) => {
  const includeInactive = req.query.includeInactive === 'true';
  const filter = includeInactive ? {} : { isActive: true };
  const categories = await MenuCategory.find(filter).sort({ displayOrder: 1, name: 1 }).lean();
  res.json({ success: true, categories });
});

export const createCategory = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { name, description, image, icon, displayOrder, subCategories } = req.body;
  const slug =
    req.body.slug ||
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

  const category = await MenuCategory.create({
    name,
    slug,
    description,
    image,
    icon,
    displayOrder,
    subCategories,
  });

  if (req.user) {
    await recordAuditLog({
      req,
      actorId: req.user.id,
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'CREATE_CATEGORY',
      resource: 'MenuCategory',
      resourceId: category._id.toString(),
    });
  }

  res.status(201).json({ success: true, category });
});

export const updateCategory = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const category = await MenuCategory.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!category) throw new ApiError(404, 'Category not found.');
  res.json({ success: true, category });
});

export const deleteCategory = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const category = await MenuCategory.findByIdAndDelete(req.params.id);
  if (!category) throw new ApiError(404, 'Category not found.');
  res.json({ success: true, message: 'Category deleted.' });
});

export const listMenuItems = asyncHandler(async (req: Request, res: Response) => {
  const {
    category,
    search,
    dietary,
    badge,
    availableOnly,
    includeInactive,
    sort = 'popular',
  } = req.query;

  const filter: Record<string, unknown> = {};
  if (includeInactive !== 'true') filter.isActive = true;
  if (availableOnly === 'true') filter.isAvailable = true;

  if (category && category !== 'all') {
    filter.categoryName = { $regex: new RegExp(`^${String(category)}$`, 'i') };
  }

  if (search) {
    const q = String(search).trim();
    filter.$or = [
      { name: { $regex: q, $options: 'i' } },
      { description: { $regex: q, $options: 'i' } },
      { tags: { $regex: q, $options: 'i' } },
      { categoryName: { $regex: q, $options: 'i' } },
    ];
  }

  if (dietary === 'veg') filter['dietary.isVeg'] = true;
  if (dietary === 'nonveg') filter['dietary.isVeg'] = false;
  if (dietary === 'vegan') filter['dietary.isVegan'] = true;
  if (dietary === 'jain') filter['dietary.isJain'] = true;
  if (dietary === 'gluten_free') filter['dietary.isGlutenFree'] = true;

  if (badge === 'bestseller') filter['badges.isBestseller'] = true;
  if (badge === 'new') filter['badges.isNew'] = true;
  if (badge === 'chef_special') filter['badges.isChefSpecial'] = true;
  if (badge === 'daily_special') filter['badges.isDailySpecial'] = true;

  let sortObj: Record<string, 1 | -1> = { orderCount: -1, rating: -1 };
  if (sort === 'price_asc') sortObj = { price: 1 };
  if (sort === 'price_desc') sortObj = { price: -1 };
  if (sort === 'rating') sortObj = { rating: -1 };
  if (sort === 'newest') sortObj = { createdAt: -1 };

  const items = await MenuItem.find(filter).populate('category', 'name slug').sort(sortObj).lean();
  res.json({ success: true, items, total: items.length });
});

export const getMenuItem = asyncHandler(async (req: Request, res: Response) => {
  const idOrSlug = String(req.params.idOrSlug);
  const query = /^[0-9a-fA-F]{24}$/.test(idOrSlug)
    ? { _id: idOrSlug }
    : { slug: idOrSlug };

  const item = await MenuItem.findOne(query).populate('category', 'name slug');
  if (!item) throw new ApiError(404, 'Dish not found.');
  res.json({ success: true, item });
});

export const createMenuItem = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const body = req.body;
  const cat = await MenuCategory.findById(body.category);
  if (!cat) throw new ApiError(404, 'Category not found.');

  const slug =
    body.slug ||
    `${body.name}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') +
      '-' +
      Math.floor(100 + Math.random() * 900);

  const item = await MenuItem.create({
    ...body,
    slug,
    categoryName: cat.name,
  });

  if (req.user) {
    await recordAuditLog({
      req,
      actorId: req.user.id,
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'CREATE_MENU_ITEM',
      resource: 'MenuItem',
      resourceId: item._id.toString(),
      details: { name: item.name, price: item.price },
    });
  }

  getIO()?.emit('menu:updated', { action: 'created', item });
  res.status(201).json({ success: true, item });
});

export const updateMenuItem = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const existing = await MenuItem.findById(req.params.id);
  if (!existing) throw new ApiError(404, 'Dish not found.');

  const updates: Record<string, any> = { ...req.body };

  if (req.user?.role !== 'super_admin') {
    const priceChanged =
      updates.price !== undefined && Number(updates.price) !== Number(existing.price);
    const existingDiscount =
      existing.discountPrice !== undefined ? Number(existing.discountPrice) : null;
    const incomingDiscount =
      updates.discountPrice === '' || updates.discountPrice === null
        ? null
        : updates.discountPrice !== undefined
          ? Number(updates.discountPrice)
          : existingDiscount;
    const discountChanged =
      updates.discountPrice !== undefined && incomingDiscount !== existingDiscount;
    const variantsChanged =
      updates.variants !== undefined &&
      JSON.stringify(updates.variants) !== JSON.stringify(existing.variants);
    const addOnsChanged =
      updates.addOns !== undefined &&
      JSON.stringify(updates.addOns) !== JSON.stringify(existing.addOns);

    if (priceChanged || discountChanged || variantsChanged || addOnsChanged) {
      throw new ApiError(403, 'Only Super Admin can edit item and dish prices.');
    }
    delete updates.price;
    delete updates.discountPrice;
    delete updates.variants;
    delete updates.addOns;
  }

  if (updates.category) {
    const cat = await MenuCategory.findById(updates.category);
    if (cat) updates.categoryName = cat.name;
  }

  const updateQuery: Record<string, any> = { $set: updates };
  if (updates.discountPrice === null || updates.discountPrice === '') {
    delete updates.discountPrice;
    updateQuery.$unset = { discountPrice: '' };
  }

  const item = await MenuItem.findByIdAndUpdate(req.params.id, updateQuery, {
    new: true,
    runValidators: true,
  });
  if (!item) throw new ApiError(404, 'Dish not found.');

  if (req.user) {
    await recordAuditLog({
      req,
      actorId: req.user.id,
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'UPDATE_MENU_ITEM',
      resource: 'MenuItem',
      resourceId: item._id.toString(),
      details: { name: item.name, price: item.price, discountPrice: item.discountPrice },
    });
  }

  getIO()?.emit('menu:updated', { action: 'updated', item });
  res.json({ success: true, item });
});

export const toggleStock = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const item = await MenuItem.findById(req.params.id);
  if (!item) throw new ApiError(404, 'Dish not found.');

  item.isAvailable = req.body.isAvailable !== undefined ? Boolean(req.body.isAvailable) : !item.isAvailable;
  await item.save();

  getIO()?.emit('menu:availability', { itemId: item._id, isAvailable: item.isAvailable });
  res.json({ success: true, item });
});

export const deleteMenuItem = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const item = await MenuItem.findByIdAndDelete(req.params.id);
  if (!item) throw new ApiError(404, 'Dish not found.');

  getIO()?.emit('menu:updated', { action: 'deleted', itemId: item._id });
  res.json({ success: true, message: 'Dish deleted.' });
});

export const listVariantsAndAddOns = asyncHandler(async (_req: Request, res: Response) => {
  const [variants, addOns] = await Promise.all([Variant.find(), AddOn.find()]);
  res.json({ success: true, variants, addOns });
});
