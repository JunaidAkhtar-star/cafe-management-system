import mongoose, { Document, Schema } from 'mongoose';

export interface ICoupon extends Document {
  code: string;
  title: string;
  description: string;
  discountType: 'percentage' | 'flat';
  discountValue: number;
  maxDiscount?: number;
  minOrderValue: number;
  usageLimit: number;
  usedCount: number;
  perUserLimit: number;
  validFrom: Date;
  validUntil: Date;
  eligibility: 'all' | 'first_order' | 'silver_gold' | 'gold_only' | 'birthday';
  isActive: boolean;
}

const couponSchema = new Schema<ICoupon>(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    title: { type: String, required: true },
    description: { type: String, default: '' },
    discountType: { type: String, enum: ['percentage', 'flat'], default: 'percentage' },
    discountValue: { type: Number, required: true, min: 0 },
    maxDiscount: { type: Number },
    minOrderValue: { type: Number, default: 0 },
    usageLimit: { type: Number, default: 500 },
    usedCount: { type: Number, default: 0 },
    perUserLimit: { type: Number, default: 3 },
    validFrom: { type: Date, default: Date.now },
    validUntil: { type: Date, required: true },
    eligibility: {
      type: String,
      enum: ['all', 'first_order', 'silver_gold', 'gold_only', 'birthday'],
      default: 'all',
    },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

export const Coupon = mongoose.model<ICoupon>('Coupon', couponSchema);
