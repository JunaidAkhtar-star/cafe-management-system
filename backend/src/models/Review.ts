import mongoose, { Document, Schema } from 'mongoose';

export interface IReview extends Document {
  menuItemId?: mongoose.Types.ObjectId;
  orderId?: mongoose.Types.ObjectId;
  customerId?: mongoose.Types.ObjectId;
  customerName: string;
  rating: number;
  title?: string;
  comment: string;
  photos: string[];
  isFeatured: boolean;
  isApproved: boolean;
  reply?: string;
}

const reviewSchema = new Schema<IReview>(
  {
    menuItemId: { type: Schema.Types.ObjectId, ref: 'MenuItem', index: true },
    orderId: { type: Schema.Types.ObjectId, ref: 'Order' },
    customerId: { type: Schema.Types.ObjectId, ref: 'User' },
    customerName: { type: String, required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    title: { type: String },
    comment: { type: String, required: true },
    photos: [{ type: String }],
    isFeatured: { type: Boolean, default: false, index: true },
    isApproved: { type: Boolean, default: true },
    reply: { type: String },
  },
  { timestamps: true }
);

export const Review = mongoose.model<IReview>('Review', reviewSchema);
