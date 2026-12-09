import mongoose, { Document, Schema } from 'mongoose';
import { UserRole } from './User';

export interface IRolePermission extends Document {
  role: UserRole;
  displayName: string;
  description: string;
  permissions: string[];
  isSystem: boolean;
}

const rolePermissionSchema = new Schema<IRolePermission>(
  {
    role: {
      type: String,
      required: true,
      unique: true,
      enum: ['super_admin', 'manager', 'cashier', 'waiter', 'kitchen', 'customer', 'delivery_partner'],
    },
    displayName: { type: String, required: true },
    description: { type: String, default: '' },
    permissions: [{ type: String }],
    isSystem: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const RolePermission = mongoose.model<IRolePermission>('RolePermission', rolePermissionSchema);
