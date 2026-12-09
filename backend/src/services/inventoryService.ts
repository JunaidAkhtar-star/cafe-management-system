import { InventoryItem, MenuItem, Notification, Order, Recipe, StockMovement } from '../models';
import { getIO } from '../config/socket';

/**
 * Deducts raw ingredient stock based on Recipe mappings when an order is completed.
 * Idempotent via `order.inventoryDeducted`.
 */
export async function deductInventoryForOrder(orderId: string, performedBy?: string) {
  const order = await Order.findById(orderId);
  if (!order || order.inventoryDeducted) return;

  for (const item of order.items) {
    const recipe = await Recipe.findOne({ menuItemId: item.menuItemId });
    if (!recipe) continue;

    for (const ing of recipe.ingredients) {
      const totalDeduction = ing.quantityRequired * item.quantity;
      const invItem = await InventoryItem.findById(ing.inventoryItemId);
      if (!invItem) continue;

      const prevQty = invItem.quantity;
      const newQty = Math.max(0, Number((prevQty - totalDeduction).toFixed(3)));
      invItem.quantity = newQty;
      await invItem.save();

      await StockMovement.create({
        inventoryItemId: invItem._id,
        itemName: invItem.name,
        type: 'order_deduction',
        quantityChange: -totalDeduction,
        unit: invItem.unit,
        previousQuantity: prevQty,
        newQuantity: newQty,
        referenceType: 'Order',
        referenceId: order.orderNumber,
        reason: `Auto-deducted for ${item.quantity}x ${item.name}`,
        performedBy,
      });

      if (newQty <= invItem.lowStockThreshold) {
        const alertTitle =
          newQty === 0 ? `Out of Stock: ${invItem.name}` : `Low Stock Alert: ${invItem.name}`;
        const alertMsg = `${invItem.name} is at ${newQty} ${invItem.unit} (threshold: ${invItem.lowStockThreshold} ${invItem.unit}).`;

        await Notification.create({
          recipientRole: 'manager',
          title: alertTitle,
          message: alertMsg,
          type: 'inventory',
          link: '/admin/inventory',
          metadata: { inventoryItemId: invItem._id, quantity: newQty },
        });

        getIO()?.to('role:super_admin').to('role:manager').emit('inventory:alert', {
          inventoryItemId: invItem._id,
          name: invItem.name,
          quantity: newQty,
          unit: invItem.unit,
          isOut: newQty === 0,
        });

        // If out of stock, mark dependent dishes unavailable
        if (newQty === 0) {
          const dependentRecipes = await Recipe.find({ 'ingredients.inventoryItemId': invItem._id });
          const menuIds = dependentRecipes.map((r) => r.menuItemId);
          if (menuIds.length > 0) {
            await MenuItem.updateMany({ _id: { $in: menuIds } }, { isAvailable: false });
          }
        }
      }
    }
  }

  order.inventoryDeducted = true;
  await order.save();
}
