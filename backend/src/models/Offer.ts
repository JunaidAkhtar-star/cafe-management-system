import mongoose, { Document, Schema } from 'mongoose';

export interface IOffer extends Document {
  title: string;
  subtitle: string;
  offerType: 'percentage' | 'flat' | 'first_order' | 'birthday' | 'festival' | 'combo';
  badgeText: string;
  discountPercent?: number;
  discountFlat?: number;
  bannerImage?: string;
  applicableCategories: string[];
  startDate: Date;
  endDate: Date;
  isActive: boolean;
}

const offerSchema = new Schema<IOffer>(
  {
    title: { type: String, required: true },
    subtitle: { type: String, default: '' },
    offerType: {
      type: String,
      enum: ['percentage', 'flat', 'first_order', 'birthday', 'festival', 'combo'],
      default: 'percentage',
    },
    badgeText: { type: String, default: 'Special Offer' },
    discountPercent: { type: Number },
    discountFlat: { type: Number },
    bannerImage: { type: String },
    applicableCategories: [{ type: String }],
    startDate: { type: Date, default: Date.now },
    endDate: { type: Date, required: true },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

export const Offer = mongoose.model<IOffer>('Offer', offerSchema);
