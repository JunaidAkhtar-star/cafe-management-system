import mongoose, { Document, Schema } from 'mongoose';

export interface ISavedAddress {
  label: string;
  street: string;
  landmark?: string;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
}

export interface ICustomer extends Document {
  userId: mongoose.Types.ObjectId;
  addresses: ISavedAddress[];
  favorites: mongoose.Types.ObjectId[];
  loyaltyPoints: number;
  walletBalance: number;
  tier: 'Bronze' | 'Silver' | 'Gold';
  referralCode: string;
  referredBy?: string;
  totalOrders: number;
  totalSpent: number;
  lastOrderAt?: Date;
  birthday?: Date;
  dietaryPreferences: string[];
}

const savedAddressSchema = new Schema<ISavedAddress>(
  {
    label: { type: String, required: true, default: 'Home' },
    street: { type: String, required: true },
    landmark: { type: String },
    city: { type: String, required: true },
    state: { type: String, required: true },
    pincode: { type: String, required: true },
    isDefault: { type: Boolean, default: false },
  },
  { _id: true }
);

const customerSchema = new Schema<ICustomer>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    addresses: [savedAddressSchema],
    favorites: [{ type: Schema.Types.ObjectId, ref: 'MenuItem' }],
    loyaltyPoints: { type: Number, default: 100, min: 0 },
    walletBalance: { type: Number, default: 0, min: 0 },
    tier: { type: String, enum: ['Bronze', 'Silver', 'Gold'], default: 'Bronze', index: true },
    referralCode: { type: String, required: true, unique: true },
    referredBy: { type: String },
    totalOrders: { type: Number, default: 0 },
    totalSpent: { type: Number, default: 0 },
    lastOrderAt: { type: Date },
    birthday: { type: Date },
    dietaryPreferences: [{ type: String }],
  },
  { timestamps: true }
);

customerSchema.index({ tier: 1, totalSpent: -1 });

export const Customer = mongoose.model<ICustomer>('Customer', customerSchema);
