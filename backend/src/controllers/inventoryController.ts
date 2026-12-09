import { Response } from 'express';
import {
  InventoryItem,
  Notification,
  PurchaseOrder,
  Recipe,
  StockMovement,
  Supplier,
} from '../models';
import { AuthenticatedRequest } from '../middleware/auth';
import { ApiError, asyncHandler } from '../utils/apiError';
import { getIO } from '../config/socket';

async function notifyKitchenStockToAdmin(payload: {
  title: string;
  message: string;
  type: 'inventory' | 'low_stock';
  item: any;
}) {
  const io = getIO();
  io?.to('role:super_admin').to('role:manager').to('kitchen').emit('inventory:updated', {
    item: payload.item,
  });

  if (payload.type === 'low_stock') {
    await Notification.insertMany([
      {
        recipientRole: 'super_admin',
        title: payload.title,
        message: payload.message,
        type: 'low_stock',
        link: '/admin/inventory',
      },
      {
        recipientRole: 'manager',
        title: payload.title,
        message: payload.message,
        type: 'low_stock',
        link: '/admin/inventory',
      },
    ]);
    io?.to('role:super_admin').to('role:manager').emit('inventory:alert', {
      title: payload.title,
      message: payload.message,
      item: payload.item,
    });
  }
}

export const listInventory = asyncHandler(async (_req, res: Response) => {
  const items = await InventoryItem.find().populate('supplierId', 'name phone').sort({ name: 1 });
  const lowStockCount = items.filter((i) => i.quantity <= i.lowStockThreshold).length;
  res.json({ success: true, items, lowStockCount });
});

export const createInventoryItem = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const payload = {
    ...req.body,
    sku:
      req.body.sku?.trim()?.toUpperCase() ||
      `KIT-${Date.now().toString().slice(-6)}`,
    purchasePricePerUnit: Number(req.body.purchasePricePerUnit ?? 0),
    quantity: Number(req.body.quantity ?? 0),
    lowStockThreshold: Number(req.body.lowStockThreshold ?? 10),
    storageLocation: req.body.storageLocation || (req.user?.role === 'kitchen' ? 'Kitchen Pantry' : 'Main Pantry'),
    lastRestockedAt: Number(req.body.quantity ?? 0) > 0 ? new Date() : undefined,
  };

  const item = await InventoryItem.create(payload);

  if (item.quantity > 0) {
    await StockMovement.create({
      inventoryItemId: item._id,
      itemName: item.name,
      type: 'purchase_in',
      quantityChange: item.quantity,
      unit: item.unit,
      previousQuantity: 0,
      newQuantity: item.quantity,
      referenceType: 'Manual',
      reason: req.user?.role === 'kitchen' ? `Added by Kitchen (${req.user.name})` : 'Initial stock added',
      performedBy: req.user?.id,
    });
  }

  const isLow = item.quantity <= item.lowStockThreshold;
  await notifyKitchenStockToAdmin({
    title: isLow ? `Low Kitchen Stock: ${item.name}` : `Kitchen Stock Added: ${item.name}`,
    message: `${item.name} (${item.quantity} ${item.unit}) added by ${req.user?.name || 'Staff'}`,
    type: isLow ? 'low_stock' : 'inventory',
    item,
  });

  if (!isLow && req.user?.role === 'kitchen') {
    await Notification.insertMany([
      {
        recipientRole: 'super_admin',
        title: `Kitchen Added Stock: ${item.name}`,
        message: `${req.user.name} added ${item.quantity} ${item.unit} of ${item.name}`,
        type: 'system',
        link: '/admin/inventory',
      },
      {
        recipientRole: 'manager',
        title: `Kitchen Added Stock: ${item.name}`,
        message: `${req.user.name} added ${item.quantity} ${item.unit} of ${item.name}`,
        type: 'system',
        link: '/admin/inventory',
      },
    ]);
    getIO()?.to('role:super_admin').to('role:manager').emit('inventory:alert', {
      title: `Kitchen Added Stock: ${item.name}`,
      message: `${req.user.name} added ${item.quantity} ${item.unit} of ${item.name}`,
      item,
    });
  }

  res.status(201).json({ success: true, item });
});

export const updateInventoryItem = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const item = await InventoryItem.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!item) throw new ApiError(404, 'Inventory item not found.');
  getIO()?.to('role:super_admin').to('role:manager').to('kitchen').emit('inventory:updated', { item });
  res.json({ success: true, item });
});

export const adjustInventoryStock = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { quantityChange, type = 'adjustment', reason } = req.body;
  const item = await InventoryItem.findById(req.params.id);
  if (!item) throw new ApiError(404, 'Inventory item not found.');

  const prevQty = item.quantity;
  const newQty = Math.max(0, Number((prevQty + Number(quantityChange)).toFixed(3)));
  item.quantity = newQty;
  if (Number(quantityChange) > 0) item.lastRestockedAt = new Date();
  await item.save();

  const movement = await StockMovement.create({
    inventoryItemId: item._id,
    itemName: item.name,
    type,
    quantityChange: Number(quantityChange),
    unit: item.unit,
    previousQuantity: prevQty,
    newQuantity: newQty,
    referenceType: 'Manual',
    reason: reason || (req.user?.role === 'kitchen' ? `Updated by Kitchen (${req.user.name})` : 'Manual stock adjustment'),
    performedBy: req.user?.id,
  });

  const isLow = newQty <= item.lowStockThreshold;
  await notifyKitchenStockToAdmin({
    title: isLow ? `Low Kitchen Stock Alert: ${item.name}` : `Kitchen Stock Updated: ${item.name}`,
    message: `${item.name} is now ${newQty} ${item.unit} (updated by ${req.user?.name || 'Staff'})`,
    type: isLow ? 'low_stock' : 'inventory',
    item,
  });

  res.json({ success: true, item, movement });
});

export const listStockMovements = asyncHandler(async (_req, res: Response) => {
  const movements = await StockMovement.find().sort({ createdAt: -1 }).limit(100);
  res.json({ success: true, movements });
});

export const listSuppliers = asyncHandler(async (_req, res: Response) => {
  const suppliers = await Supplier.find().sort({ name: 1 });
  res.json({ success: true, suppliers });
});

export const createSupplier = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const supplier = await Supplier.create(req.body);
  res.status(201).json({ success: true, supplier });
});

export const listPurchaseOrders = asyncHandler(async (_req, res: Response) => {
  const purchaseOrders = await PurchaseOrder.find().sort({ createdAt: -1 });
  res.json({ success: true, purchaseOrders });
});

export const createPurchaseOrder = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { supplierId, items, expectedDate, notes } = req.body;
  const supplier = await Supplier.findById(supplierId);
  if (!supplier) throw new ApiError(404, 'Supplier not found.');

  const totalAmount = items.reduce(
    (sum: number, i: { totalCost: number }) => sum + i.totalCost,
    0
  );
  const poNumber = `PO-${Date.now().toString().slice(-6)}`;

  const po = await PurchaseOrder.create({
    poNumber,
    supplierId: supplier._id,
    supplierName: supplier.name,
    items,
    totalAmount,
    status: 'ordered',
    expectedDate,
    notes,
    createdBy: req.user?.id,
  });

  res.status(201).json({ success: true, purchaseOrder: po });
});

export const receivePurchaseOrder = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const po = await PurchaseOrder.findById(req.params.id);
  if (!po) throw new ApiError(404, 'Purchase order not found.');
  if (po.status === 'received') throw new ApiError(400, 'Purchase order already received.');

  for (const line of po.items) {
    const inv = await InventoryItem.findById(line.inventoryItemId);
    if (!inv) continue;
    const prevQty = inv.quantity;
    const newQty = Number((prevQty + line.quantityOrdered).toFixed(3));
    inv.quantity = newQty;
    inv.lastRestockedAt = new Date();
    await inv.save();

    await StockMovement.create({
      inventoryItemId: inv._id,
      itemName: inv.name,
      type: 'purchase_in',
      quantityChange: line.quantityOrdered,
      unit: inv.unit,
      previousQuantity: prevQty,
      newQuantity: newQty,
      referenceType: 'PurchaseOrder',
      referenceId: po.poNumber,
      reason: `Received from ${po.supplierName}`,
      performedBy: req.user?.id,
    });
  }

  po.status = 'received';
  po.receivedAt = new Date();
  await po.save();

  res.json({ success: true, purchaseOrder: po });
});

export const listRecipes = asyncHandler(async (_req, res: Response) => {
  const recipes = await Recipe.find().populate('menuItemId', 'name categoryName price');
  res.json({ success: true, recipes });
});

export const upsertRecipe = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { menuItemId, menuItemName, ingredients, prepNotes } = req.body;
  const recipe = await Recipe.findOneAndUpdate(
    { menuItemId },
    { menuItemId, menuItemName, ingredients, prepNotes },
    { upsert: true, new: true }
  );
  res.json({ success: true, recipe });
});
