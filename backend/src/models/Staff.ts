import mongoose, { Document, Schema } from 'mongoose';
import { UserRole } from './User';

export interface IAttendanceLog {
  date: string;
  checkIn?: Date;
  checkOut?: Date;
  status: 'present' | 'late' | 'absent' | 'half_day' | 'leave';
  hoursWorked: number;
  notes?: string;
}

export interface IStaff extends Document {
  userId: mongoose.Types.ObjectId;
  employeeCode: string;
  role: UserRole;
  department: 'Front of House' | 'Kitchen' | 'Barista' | 'Management' | 'Delivery';
  shiftName: 'Morning' | 'Afternoon' | 'Evening' | 'Full Day';
  shiftStart: string;
  shiftEnd: string;
  weeklyOff: string;
  salary: number;
  joiningDate: Date;
  emergencyContact?: string;
  status: 'active' | 'on_leave' | 'inactive';
  branchId: string;
  ordersHandled: number;
  averageRating: number;
  attendance: IAttendanceLog[];
}

const attendanceLogSchema = new Schema<IAttendanceLog>(
  {
    date: { type: String, required: true },
    checkIn: { type: Date },
    checkOut: { type: Date },
    status: {
      type: String,
      enum: ['present', 'late', 'absent', 'half_day', 'leave'],
      default: 'present',
    },
    hoursWorked: { type: Number, default: 0 },
    notes: { type: String },
  },
  { _id: true }
);

const staffSchema = new Schema<IStaff>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    employeeCode: { type: String, required: true, unique: true },
    role: {
      type: String,
      enum: ['super_admin', 'manager', 'cashier', 'waiter', 'kitchen', 'delivery_partner'],
      required: true,
    },
    department: {
      type: String,
      enum: ['Front of House', 'Kitchen', 'Barista', 'Management', 'Delivery'],
      default: 'Front of House',
    },
    shiftName: {
      type: String,
      enum: ['Morning', 'Afternoon', 'Evening', 'Full Day'],
      default: 'Morning',
    },
    shiftStart: { type: String, default: '08:00' },
    shiftEnd: { type: String, default: '16:00' },
    weeklyOff: { type: String, default: 'Monday' },
    salary: { type: Number, default: 25000, min: 0 },
    joiningDate: { type: Date, default: Date.now },
    emergencyContact: { type: String },
    status: { type: String, enum: ['active', 'on_leave', 'inactive'], default: 'active', index: true },
    branchId: { type: String, default: 'main-branch' },
    ordersHandled: { type: Number, default: 0 },
    averageRating: { type: Number, default: 4.8 },
    attendance: [attendanceLogSchema],
  },
  { timestamps: true }
);

staffSchema.index({ role: 1, status: 1 });

export const Staff = mongoose.model<IStaff>('Staff', staffSchema);
