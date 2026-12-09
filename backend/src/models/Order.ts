import mongoose, { Document, Schema } from 'mongoose';

export type OrderType = 'dine_in' | 'takeaway' | 'delivery' | 'qr_order';
export type OrderStatus =
  | 'placed'
  | 'confirmed'
  | 'preparing'
  | 'ready'
  | 'served'
  | 'completed'
  | 'cancelled';

export interface IOrderLineSnapshot {
  menuItemId: mongoose.Types.ObjectId;
  name: string;
  image?: string;
  quantity: number;
  unitPrice: number;
  selectedVariants: { group: string; label: string; priceDelta: number }[];
  selectedAddOns: { name: string; price: number }[];
  notes?: string;
  itemTotal: number;
  kitchenStation: string;
  itemStatus: 'pending' | 'preparing' | 'ready' | 'served';
}

export interface IOrder extends Document {
  orderNumber: string;
  kotNumber: string;
  orderType: OrderType;
  status: OrderStatus;
  customerId?: mongoose.Types.ObjectId;
  customerName: string;
  customerPhone?: string;
  customerEmail?: string;
  tableId?: mongoose.Types.ObjectId;
  tableNumber?: string;
  waiterId?: mongoose.Types.ObjectId;
  waiterName?: string;
  assignedChefId?: mongoose.Types.ObjectId;
  deliveryPartnerId?: mongoose.Types.ObjectId;
  guestCount: number;
  deliveryAddress?: {
    street: string;
    landmark?: string;
    city: string;
    pincode: string;
  };
  items: IOrderLineSnapshot[];
  orderItemIds: mongoose.Types.ObjectId[];
  subtotal: number;
  discountAmount: number;
  couponCode?: string;
  taxRate: number;
  taxAmount: number;
  serviceCharge: number;
  packagingCharge: number;
  deliveryCharge: number;
  totalAmount: number;
  paymentStatus: 'pending' | 'paid' | 'partially_paid' | 'refunded' | 'failed';
  paymentMethod: 'cash' | 'card' | 'upi' | 'wallet' | 'razorpay' | 'split' | 'cod';
  splitPayments?: { method: string; amount: number; reference?: string }[];
  loyaltyPointsEarned: number;
  loyaltyPointsRedeemed: number;
  notes?: string;
  inventoryDeducted: boolean;
  placedAt: Date;
  confirmedAt?: Date;
  preparingAt?: Date;
  readyAt?: Date;
  servedAt?: Date;
  completedAt?: Date;
  cancelledAt?: Date;
  cancellationReason?: string;
  branchId: string;
}

const orderSchema = new Schema<IOrder>(
  {
    orderNumber: { type: String, required: true, unique: true, index: true },
    kotNumber: { type: String, required: true, index: true },
    orderType: {
      type: String,
      enum: ['dine_in', 'takeaway', 'delivery', 'qr_order'],
      default: 'dine_in',
      index: true,
    },
    status: {
      type: String,
      enum: ['placed', 'confirmed', 'preparing', 'ready', 'served', 'completed', 'cancelled'],
      default: 'placed',
      index: true,
    },
    customerId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    customerName: { type: String, default: 'Walk-in Guest' },
    customerPhone: { type: String },
    customerEmail: { type: String },
    tableId: { type: Schema.Types.ObjectId, ref: 'Table', index: true },
    tableNumber: { type: String },
    waiterId: { type: Schema.Types.ObjectId, ref: 'User' },
    waiterName: { type: String },
    assignedChefId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    deliveryPartnerId: { type: Schema.Types.ObjectId, ref: 'User' },
    guestCount: { type: Number, default: 1, min: 1 },
    deliveryAddress: {
      street: String,
      landmark: String,
      city: String,
      pincode: String,
    },
    items: [
      {
        menuItemId: { type: Schema.Types.ObjectId, ref: 'MenuItem', required: true },
        name: { type: String, required: true },
        image: { type: String },
        quantity: { type: Number, required: true, min: 1 },
        unitPrice: { type: Number, required: true },
        selectedVariants: [
          {
            group: String,
            label: String,
            priceDelta: { type: Number, default: 0 },
          },
        ],
        selectedAddOns: [
          {
            name: String,
            price: Number,
          },
        ],
        notes: { type: String },
        itemTotal: { type: Number, required: true },
        kitchenStation: { type: String, default: 'Hot Kitchen' },
        itemStatus: {
          type: String,
          enum: ['pending', 'preparing', 'ready', 'served'],
          default: 'pending',
        },
      },
    ],
    orderItemIds: [{ type: Schema.Types.ObjectId, ref: 'OrderItem' }],
    subtotal: { type: Number, required: true, min: 0 },
    discountAmount: { type: Number, default: 0, min: 0 },
    couponCode: { type: String },
    taxRate: { type: Number, default: 5 },
    taxAmount: { type: Number, default: 0, min: 0 },
    serviceCharge: { type: Number, default: 0, min: 0 },
    packagingCharge: { type: Number, default: 0, min: 0 },
    deliveryCharge: { type: Number, default: 0, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'partially_paid', 'refunded', 'failed'],
      default: 'pending',
      index: true,
    },
    paymentMethod: {
      type: String,
      enum: ['cash', 'card', 'upi', 'wallet', 'razorpay', 'split', 'cod'],
      default: 'cash',
    },
    splitPayments: [
      {
        method: String,
        amount: Number,
        reference: String,
      },
    ],
    loyaltyPointsEarned: { type: Number, default: 0 },
    loyaltyPointsRedeemed: { type: Number, default: 0 },
    notes: { type: String },
    inventoryDeducted: { type: Boolean, default: false },
    placedAt: { type: Date, default: Date.now, index: true },
    confirmedAt: { type: Date },
    preparingAt: { type: Date },
    readyAt: { type: Date },
    servedAt: { type: Date },
    completedAt: { type: Date },
    cancelledAt: { type: Date },
    cancellationReason: { type: String },
    branchId: { type: String, default: 'main-branch' },
  },
  { timestamps: true }
);

orderSchema.index({ createdAt: -1, status: 1 });
orderSchema.index({ orderType: 1, paymentStatus: 1 });

export const Order = mongoose.model<IOrder>('Order', orderSchema);
