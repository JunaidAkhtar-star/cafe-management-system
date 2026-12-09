import mongoose, { Document, Schema } from 'mongoose';

export interface IPayment extends Document {
  orderId: mongoose.Types.ObjectId;
  orderNumber: string;
  customerId?: mongoose.Types.ObjectId;
  amount: number;
  currency: string;
  method: 'cash' | 'card' | 'upi' | 'wallet' | 'razorpay' | 'split' | 'cod';
  status: 'created' | 'authorized' | 'captured' | 'refunded' | 'failed';
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  razorpaySignature?: string;
  transactionRef?: string;
  processedBy?: mongoose.Types.ObjectId;
  refundAmount?: number;
  refundReason?: string;
  paidAt?: Date;
}

const paymentSchema = new Schema<IPayment>(
  {
    orderId: { type: Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
    orderNumber: { type: String, required: true },
    customerId: { type: Schema.Types.ObjectId, ref: 'User' },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'INR' },
    method: {
      type: String,
      enum: ['cash', 'card', 'upi', 'wallet', 'razorpay', 'split', 'cod'],
      required: true,
    },
    status: {
      type: String,
      enum: ['created', 'authorized', 'captured', 'refunded', 'failed'],
      default: 'created',
      index: true,
    },
    razorpayOrderId: { type: String },
    razorpayPaymentId: { type: String },
    razorpaySignature: { type: String },
    transactionRef: { type: String },
    processedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    refundAmount: { type: Number, default: 0 },
    refundReason: { type: String },
    paidAt: { type: Date },
  },
  { timestamps: true }
);

export const Payment = mongoose.model<IPayment>('Payment', paymentSchema);
