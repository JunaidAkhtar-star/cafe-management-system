import mongoose, { Document, Schema } from 'mongoose';

export interface IVariantOption {
  label: string;
  priceDelta: number;
  isDefault?: boolean;
}

export interface IVariant extends Document {
  name: string;
  group: 'size' | 'temperature' | 'shot' | 'milk' | 'sugar' | 'crust' | 'custom';
  isRequired: boolean;
  options: IVariantOption[];
  isActive: boolean;
}

const variantSchema = new Schema<IVariant>(
  {
    name: { type: String, required: true, trim: true },
    group: {
      type: String,
      enum: ['size', 'temperature', 'shot', 'milk', 'sugar', 'crust', 'custom'],
      default: 'size',
    },
    isRequired: { type: Boolean, default: false },
    options: [
      {
        label: { type: String, required: true },
        priceDelta: { type: Number, default: 0 },
        isDefault: { type: Boolean, default: false },
      },
    ],
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Variant = mongoose.model<IVariant>('Variant', variantSchema);
