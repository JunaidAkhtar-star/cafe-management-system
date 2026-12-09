import mongoose, { Document, Schema } from 'mongoose';

export interface INotification extends Document {
  recipientId?: mongoose.Types.ObjectId;
  recipientRole?: string;
  title: string;
  message: string;
  type: 'order' | 'kitchen' | 'inventory' | 'reservation' | 'payment' | 'system';
  isRead: boolean;
  link?: string;
  metadata?: Record<string, unknown>;
}

const notificationSchema = new Schema<INotification>(
  {
    recipientId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    recipientRole: { type: String, index: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    type: {
      type: String,
      enum: ['order', 'kitchen', 'inventory', 'reservation', 'payment', 'system'],
      default: 'system',
    },
    isRead: { type: Boolean, default: false, index: true },
    link: { type: String },
    metadata: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

export const Notification = mongoose.model<INotification>('Notification', notificationSchema);
