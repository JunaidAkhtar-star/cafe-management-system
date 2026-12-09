import mongoose, { Document, Schema } from 'mongoose';

export interface IMenuItemVariantGroup {
  name: string;
  group: string;
  isRequired: boolean;
  options: { label: string; priceDelta: number; isDefault?: boolean }[];
}

export interface IMenuItemAddOn {
  name: string;
  price: number;
  isVeg?: boolean;
}

export interface IMenuItem extends Document {
  name: string;
  slug: string;
  description: string;
  category: mongoose.Types.ObjectId;
  categoryName: string;
  subCategory?: string;
  price: number;
  discountPrice?: number;
  image: string;
  gallery: string[];
  tags: string[];
  prepTimeMinutes: number;
  calories: number;
  spiceLevel: 'None' | 'Mild' | 'Medium' | 'Hot';
  ingredients: string[];
  allergens: string[];
  dietary: {
    isVeg: boolean;
    isVegan: boolean;
    isJain: boolean;
    isGlutenFree: boolean;
    isSpicy: boolean;
  };
  badges: {
    isBestseller: boolean;
    isNew: boolean;
    isChefSpecial: boolean;
    isDailySpecial: boolean;
    isLimitedOffer: boolean;
  };
  variants: IMenuItemVariantGroup[];
  variantRefs: mongoose.Types.ObjectId[];
  addOns: IMenuItemAddOn[];
  addOnRefs: mongoose.Types.ObjectId[];
  isAvailable: boolean;
  isActive: boolean;
  rating: number;
  reviewCount: number;
  orderCount: number;
  kitchenStation: 'Barista' | 'Hot Kitchen' | 'Bakery' | 'Cold Bar';
}

const menuItemSchema = new Schema<IMenuItem>(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, required: true },
    category: { type: Schema.Types.ObjectId, ref: 'MenuCategory', required: true, index: true },
    categoryName: { type: String, required: true, index: true },
    subCategory: { type: String, trim: true },
    price: { type: Number, required: true, min: 0 },
    discountPrice: { type: Number, min: 0 },
    image: { type: String, required: true },
    gallery: [{ type: String }],
    tags: [{ type: String }],
    prepTimeMinutes: { type: Number, default: 10, min: 1 },
    calories: { type: Number, default: 220, min: 0 },
    spiceLevel: { type: String, enum: ['None', 'Mild', 'Medium', 'Hot'], default: 'None' },
    ingredients: [{ type: String }],
    allergens: [{ type: String }],
    dietary: {
      isVeg: { type: Boolean, default: true },
      isVegan: { type: Boolean, default: false },
      isJain: { type: Boolean, default: false },
      isGlutenFree: { type: Boolean, default: false },
      isSpicy: { type: Boolean, default: false },
    },
    badges: {
      isBestseller: { type: Boolean, default: false, index: true },
      isNew: { type: Boolean, default: false },
      isChefSpecial: { type: Boolean, default: false },
      isDailySpecial: { type: Boolean, default: false },
      isLimitedOffer: { type: Boolean, default: false },
    },
    variants: [
      {
        name: { type: String, required: true },
        group: { type: String, default: 'size' },
        isRequired: { type: Boolean, default: false },
        options: [
          {
            label: { type: String, required: true },
            priceDelta: { type: Number, default: 0 },
            isDefault: { type: Boolean, default: false },
          },
        ],
      },
    ],
    variantRefs: [{ type: Schema.Types.ObjectId, ref: 'Variant' }],
    addOns: [
      {
        name: { type: String, required: true },
        price: { type: Number, required: true, min: 0 },
        isVeg: { type: Boolean, default: true },
      },
    ],
    addOnRefs: [{ type: Schema.Types.ObjectId, ref: 'AddOn' }],
    isAvailable: { type: Boolean, default: true, index: true },
    isActive: { type: Boolean, default: true, index: true },
    rating: { type: Number, default: 4.7, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0 },
    orderCount: { type: Number, default: 0, index: true },
    kitchenStation: {
      type: String,
      enum: ['Barista', 'Hot Kitchen', 'Bakery', 'Cold Bar'],
      default: 'Hot Kitchen',
    },
  },
  { timestamps: true }
);

menuItemSchema.index({ name: 'text', description: 'text', tags: 'text', categoryName: 'text' });

export const MenuItem = mongoose.model<IMenuItem>('MenuItem', menuItemSchema);
