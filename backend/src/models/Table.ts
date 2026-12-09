import mongoose, { Document, Schema } from 'mongoose';

export type TableStatus = 'available' | 'reserved' | 'occupied' | 'cleaning' | 'inactive';

export interface ITable extends Document {
  tableNumber: string;
  name: string;
  capacity: number;
  zone: 'Indoor Lounge' | 'Patio Garden' | 'Window Booth' | 'Roastery Bar' | 'Private Mezzanine';
  status: TableStatus;
  currentOrderId?: mongoose.Types.ObjectId;
  assignedWaiterId?: mongoose.Types.ObjectId;
  tablePin: string;
  qrCodeUrl: string;
  position: { x: number; y: number };
  shape: 'square' | 'round' | 'rectangle';
  branchId: string;
}

export function generateTablePin(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

const tableSchema = new Schema<ITable>(
  {
    tableNumber: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true },
    capacity: { type: Number, required: true, min: 1, max: 20 },
    zone: {
      type: String,
      enum: ['Indoor Lounge', 'Patio Garden', 'Window Booth', 'Roastery Bar', 'Private Mezzanine'],
      default: 'Indoor Lounge',
    },
    status: {
      type: String,
      enum: ['available', 'reserved', 'occupied', 'cleaning', 'inactive'],
      default: 'available',
      index: true,
    },
    currentOrderId: { type: Schema.Types.ObjectId, ref: 'Order' },
    assignedWaiterId: { type: Schema.Types.ObjectId, ref: 'User' },
    tablePin: { type: String, default: generateTablePin },
    qrCodeUrl: { type: String, default: '' },
    position: {
      x: { type: Number, default: 0 },
      y: { type: Number, default: 0 },
    },
    shape: { type: String, enum: ['square', 'round', 'rectangle'], default: 'round' },
    branchId: { type: String, default: 'main-branch' },
  },
  { timestamps: true }
);

export const Table = mongoose.model<ITable>('Table', tableSchema);
