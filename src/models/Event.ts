import mongoose, { Schema, Document } from 'mongoose';

export interface IEvent extends Document {
  projectId: string;
  channelId?: string;
  event: string;
  userId?: string;
  metadata?: Record<string, any>;
  timestamp: Date;
}

const EventSchema = new Schema<IEvent>({
  projectId: { type: String, required: true, index: true },
  channelId: { type: String, index: true },
  event: { type: String, required: true, index: true },
  userId: { type: String, index: true },
  metadata: { type: Schema.Types.Mixed },
  timestamp: { type: Date, default: Date.now, index: true },
});

// Time-series compound indexes
EventSchema.index({ projectId: 1, timestamp: -1 });
EventSchema.index({ channelId: 1, timestamp: -1 });

export const Event = mongoose.model<IEvent>('Event', EventSchema);
