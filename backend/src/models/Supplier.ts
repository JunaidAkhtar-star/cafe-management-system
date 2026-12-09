import mongoose, { Document, Schema } from 'mongoose';

export interface ISupplier extends Document {
  name: string;
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
  gstNumber?: string;
  categoriesSupplied: string[];
  paymentTerms: string;
  rating: number;
  isActive: boolean;
}

const supplierSchema = new Schema<ISupplier>(
  {
    name: { type: String, required: true, trim: true },
    contactPerson: { type: String, required: true },
    phone: { type: String, required: true },
    email: { type: String, required: true },
    address: { type: String, default: '' },
    gstNumber: { type: String },
    categoriesSupplied: [{ type: String }],
    paymentTerms: { type: String, default: 'Net 15' },
    rating: { type: Number, default: 4.5, min: 1, max: 5 },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

export const Supplier = mongoose.model<ISupplier>('Supplier', supplierSchema);
