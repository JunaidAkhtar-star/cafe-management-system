import mongoose, { Document, Schema } from 'mongoose';

export interface IReservation extends Document {
  reservationCode: string;
  customerId?: mongoose.Types.ObjectId;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  date: string;
  timeSlot: string;
  guests: number;
  occasion: 'Casual' | 'Birthday' | 'Anniversary' | 'Business Meeting' | 'Date Night' | 'Family Gathering';
  seatingPreference: string;
  specialRequest?: string;
  tableId?: mongoose.Types.ObjectId;
  tableNumber?: string;
  status: 'pending' | 'confirmed' | 'seated' | 'completed' | 'cancelled' | 'rejected' | 'waitlist';
  confirmationSent: boolean;
  branchId: string;
}

const reservationSchema = new Schema<IReservation>(
  {
    reservationCode: { type: String, required: true, unique: true },
    customerId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    customerName: { type: String, required: true, trim: true },
    customerEmail: { type: String, required: true, trim: true },
    customerPhone: { type: String, required: true, trim: true },
    date: { type: String, required: true, index: true },
    timeSlot: { type: String, required: true },
    guests: { type: Number, required: true, min: 1, max: 20 },
    occasion: {
      type: String,
      enum: ['Casual', 'Birthday', 'Anniversary', 'Business Meeting', 'Date Night', 'Family Gathering'],
      default: 'Casual',
    },
    seatingPreference: { type: String, default: 'Any' },
    specialRequest: { type: String },
    tableId: { type: Schema.Types.ObjectId, ref: 'Table' },
    tableNumber: { type: String },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'seated', 'completed', 'cancelled', 'rejected', 'waitlist'],
      default: 'pending',
      index: true,
    },
    confirmationSent: { type: Boolean, default: false },
    branchId: { type: String, default: 'main-branch' },
  },
  { timestamps: true }
);

reservationSchema.index({ date: 1, timeSlot: 1, status: 1 });

export const Reservation = mongoose.model<IReservation>('Reservation', reservationSchema);
