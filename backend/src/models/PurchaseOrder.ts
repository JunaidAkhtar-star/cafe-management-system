import mongoose, { Document, Schema } from 'mongoose';

export interface IPurchaseOrder extends Document {
  poNumber: string;
  supplierId: mongoose.Types.ObjectId;
  supplierName: string;
  items: {
    inventoryItemId: mongoose.Types.ObjectId;
    name: string;
    quantityOrdered: number;
    unit: string;
    unitCost: number;
    totalCost: number;
  }[];
  totalAmount: number;
  status: 'draft' | 'ordered' | 'received' | 'cancelled';
  expectedDate?: Date;
  receivedAt?: Date;
  notes?: string;
  createdBy?: mongoose.Types.ObjectId;
}

const purchaseOrderSchema = new Schema<IPurchaseOrder>(
  {
    poNumber: { type: String, required: true, unique: true },
    supplierId: { type: Schema.Types.ObjectId, ref: 'Supplier', required: true },
    supplierName: { type: String, required: true },
    items: [
      {
        inventoryItemId: { type: Schema.Types.ObjectId, ref: 'InventoryItem', required: true },
        name: { type: String, required: true },
        quantityOrdered: { type: Number, required: true, min: 1 },
        unit: { type: String, required: true },
        unitCost: { type: Number, required: true, min: 0 },
        totalCost: { type: Number, required: true, min: 0 },
      },
    ],
    totalAmount: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ['draft', 'ordered', 'received', 'cancelled'],
      default: 'ordered',
      index: true,
    },
    expectedDate: { type: Date },
    receivedAt: { type: Date },
    notes: { type: String },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

export const PurchaseOrder = mongoose.model<IPurchaseOrder>('PurchaseOrder', purchaseOrderSchema);
