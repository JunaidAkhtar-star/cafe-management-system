import mongoose, { Document, Schema } from 'mongoose';

export interface IInventoryItem extends Document {
  name: string;
  sku: string;
  category:
    | 'Coffee & Tea'
    | 'Dairy & Alternatives'
    | 'Bakery & Flour'
    | 'Syrups & Sauces'
    | 'Produce'
    | 'Cheese & Deli'
    | 'Packaging'
    | 'Dry Goods';
  quantity: number;
  unit: 'g' | 'kg' | 'ml' | 'L' | 'pcs' | 'pack';
  purchasePricePerUnit: number;
  lowStockThreshold: number;
  supplierId?: mongoose.Types.ObjectId;
  supplierName?: string;
  expiryDate?: Date;
  lastRestockedAt?: Date;
  storageLocation: string;
  isActive: boolean;
}

const inventoryItemSchema = new Schema<IInventoryItem>(
  {
    name: { type: String, required: true, trim: true },
    sku: { type: String, required: true, unique: true, uppercase: true, trim: true },
    category: {
      type: String,
      enum: [
        'Coffee & Tea',
        'Dairy & Alternatives',
        'Bakery & Flour',
        'Syrups & Sauces',
        'Produce',
        'Cheese & Deli',
        'Packaging',
        'Dry Goods',
      ],
      default: 'Dry Goods',
      index: true,
    },
    quantity: { type: Number, required: true, default: 0, min: 0 },
    unit: { type: String, enum: ['g', 'kg', 'ml', 'L', 'pcs', 'pack'], default: 'g' },
    purchasePricePerUnit: { type: Number, required: true, min: 0 },
    lowStockThreshold: { type: Number, required: true, default: 10 },
    supplierId: { type: Schema.Types.ObjectId, ref: 'Supplier' },
    supplierName: { type: String },
    expiryDate: { type: Date },
    lastRestockedAt: { type: Date },
    storageLocation: { type: String, default: 'Main Pantry' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

inventoryItemSchema.index({ quantity: 1, lowStockThreshold: 1 });

export const InventoryItem = mongoose.model<IInventoryItem>('InventoryItem', inventoryItemSchema);
