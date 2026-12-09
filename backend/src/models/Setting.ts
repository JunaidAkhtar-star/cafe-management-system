import mongoose, { Document, Schema } from 'mongoose';

export interface IBranch {
  branchId: string;
  name: string;
  address: string;
  phone: string;
  email: string;
  openingHours: string;
  isActive: boolean;
}

export interface ISetting extends Document {
  cafeName: string;
  tagline: string;
  logoUrl: string;
  faviconUrl: string;
  primaryColor: string;
  accentColor: string;
  email: string;
  phone: string;
  whatsappNumber: string;
  address: string;
  gstNumber: string;
  currency: string;
  currencySymbol: string;
  taxRate: number;
  serviceChargePercent: number;
  packagingCharge: number;
  deliveryCharge: number;
  freeDeliveryAbove: number;
  loyaltyPointsPer100: number;
  openingHours: { day: string; open: string; close: string; closed: boolean }[];
  holidays: { date: string; reason: string }[];
  socialLinks: {
    instagram: string;
    facebook: string;
    twitter: string;
    youtube: string;
  };
  branches: IBranch[];
}

const settingSchema = new Schema<ISetting>(
  {
    cafeName: { type: String, default: 'Mootku Cafe & Resto' },
    tagline: { type: String, default: 'Food For Every Mood' },
    logoUrl: { type: String, default: '/images/mootku-logo.png' },
    faviconUrl: { type: String, default: '/images/mootku-logo.png' },
    primaryColor: { type: String, default: '#4B2E2A' },
    accentColor: { type: String, default: '#C08A5A' },
    email: { type: String, default: 'mootkucafe@gmail.com' },
    phone: { type: String, default: '+91 79780 49569' },
    whatsappNumber: { type: String, default: '917978049569' },
    address: {
      type: String,
      default: '1st Floor, ATM Square, 311/2610, Niladri Vihar, Chandrasekharpur, Bhubaneswar, Odisha 751016',
    },
    gstNumber: { type: String, default: '21AABCM1234D1Z5' },
    currency: { type: String, default: 'INR' },
    currencySymbol: { type: String, default: '₹' },
    taxRate: { type: Number, default: 5 },
    serviceChargePercent: { type: Number, default: 0 },
    packagingCharge: { type: Number, default: 20 },
    deliveryCharge: { type: Number, default: 40 },
    freeDeliveryAbove: { type: Number, default: 599 },
    loyaltyPointsPer100: { type: Number, default: 10 },
    openingHours: [
      {
        day: String,
        open: String,
        close: String,
        closed: { type: Boolean, default: false },
      },
    ],
    holidays: [
      {
        date: String,
        reason: String,
      },
    ],
    socialLinks: {
      instagram: { type: String, default: 'https://instagram.com/mootkucafe' },
      facebook: { type: String, default: 'https://facebook.com/mootkucafe' },
      twitter: { type: String, default: 'https://mootkucafe.com' },
      youtube: { type: String, default: 'https://youtube.com/@mootkucafe' },
    },
    branches: [
      {
        branchId: String,
        name: String,
        address: String,
        phone: String,
        email: String,
        openingHours: String,
        isActive: { type: Boolean, default: true },
      },
    ],
  },
  { timestamps: true }
);

export const Setting = mongoose.model<ISetting>('Setting', settingSchema);
