import mongoose, { Document, Schema } from 'mongoose';

export interface IOrderItem extends Document {
  orderId: mongoose.Types.ObjectId;
  menuItemId: mongoose.Types.ObjectId;
  name: string;
  quantity: number;
  unitPrice: number;
  selectedVariants: { group: string; label: string; priceDelta: number }[];
  selectedAddOns: { name: string; price: number }[];
  notes?: string;
  itemTotal: number;
  kitchenStation: string;
  status: 'pending' | 'preparing' | 'ready' | 'served';
}

const orderItemSchema = new Schema<IOrderItem>(
  {
    orderId: { type: Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
    menuItemId: { type: Schema.Types.ObjectId, ref: 'MenuItem', required: true, index: true },
    name: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true },
    selectedVariants: [{ group: String, label: String, priceDelta: Number }],
    selectedAddOns: [{ name: String, price: Number }],
    notes: { type: String },
    itemTotal: { type: Number, required: true },
    kitchenStation: { type: String, default: 'Hot Kitchen' },
    status: {
      type: String,
      enum: ['pending', 'preparing', 'ready', 'served'],
      default: 'pending',
    },
  },
  { timestamps: true }
);

export const OrderItem = mongoose.model<IOrderItem>('OrderItem', orderItemSchema);
