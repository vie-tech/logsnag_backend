import mongoose, { Schema, Document } from 'mongoose';

export interface IChannel extends Document {
  projectId: string;
  name: string;
}

const ChannelSchema = new Schema<IChannel>({
  projectId: { type: String, required: true },
  name: { type: String, required: true },
}, { timestamps: true });

export const Channel = mongoose.model<IChannel>('Channel', ChannelSchema);
