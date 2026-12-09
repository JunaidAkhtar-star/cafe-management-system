import mongoose, { Document, Schema } from 'mongoose';

export interface IStockMovement extends Document {
  inventoryItemId: mongoose.Types.ObjectId;
  itemName: string;
  type: 'purchase_in' | 'order_deduction' | 'wastage' | 'adjustment' | 'return';
  quantityChange: number;
  unit: string;
  previousQuantity: number;
  newQuantity: number;
  referenceType?: 'Order' | 'PurchaseOrder' | 'Manual';
  referenceId?: string;
  reason?: string;
  performedBy?: mongoose.Types.ObjectId;
}

const stockMovementSchema = new Schema<IStockMovement>(
  {
    inventoryItemId: { type: Schema.Types.ObjectId, ref: 'InventoryItem', required: true, index: true },
    itemName: { type: String, required: true },
    type: {
      type: String,
      enum: ['purchase_in', 'order_deduction', 'wastage', 'adjustment', 'return'],
      required: true,
      index: true,
    },
    quantityChange: { type: Number, required: true },
    unit: { type: String, required: true },
    previousQuantity: { type: Number, required: true },
    newQuantity: { type: Number, required: true },
    referenceType: { type: String, enum: ['Order', 'PurchaseOrder', 'Manual'] },
    referenceId: { type: String },
    reason: { type: String },
    performedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

export const StockMovement = mongoose.model<IStockMovement>('StockMovement', stockMovementSchema);
