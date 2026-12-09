import mongoose, { Document, Schema } from 'mongoose';
import bcrypt from 'bcryptjs';

export type UserRole =
  | 'super_admin'
  | 'manager'
  | 'cashier'
  | 'waiter'
  | 'kitchen'
  | 'customer'
  | 'delivery_partner';

export interface IUser extends Document {
  name: string;
  email: string;
  phone?: string;
  password: string;
  role: UserRole;
  avatar?: string;
  isActive: boolean;
  isVerified: boolean;
  branchId?: string;
  lastLoginAt?: Date;
  comparePassword(candidate: string): Promise<boolean>;
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, trim: true },
    password: { type: String, required: true, minlength: 6, select: false },
    role: {
      type: String,
      enum: ['super_admin', 'manager', 'cashier', 'waiter', 'kitchen', 'customer', 'delivery_partner'],
      default: 'customer',
      index: true,
    },
    avatar: { type: String, default: '' },
    isActive: { type: Boolean, default: true, index: true },
    isVerified: { type: Boolean, default: true },
    branchId: { type: String, default: 'main-branch' },
    lastLoginAt: { type: Date },
  },
  { timestamps: true }
);

userSchema.index({ phone: 1 }, { sparse: true });

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = async function (candidate: string): Promise<boolean> {
  return bcrypt.compare(candidate, this.password);
};

export const User = mongoose.model<IUser>('User', userSchema);
