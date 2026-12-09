import mongoose, { Document, Schema } from 'mongoose';

export interface IAddOn extends Document {
  name: string;
  price: number;
  category: string;
  isVeg: boolean;
  isAvailable: boolean;
}

const addOnSchema = new Schema<IAddOn>(
  {
    name: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    category: { type: String, default: 'General' },
    isVeg: { type: Boolean, default: true },
    isAvailable: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const AddOn = mongoose.model<IAddOn>('AddOn', addOnSchema);
