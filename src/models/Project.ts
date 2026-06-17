import mongoose, { Schema, Document } from 'mongoose';

export interface IProject extends Document {
  name: string;
  ownerId?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ProjectSchema = new Schema<IProject>({
  name: { type: String, required: true },
  ownerId: { type: String },
}, { timestamps: true });

export const Project = mongoose.model<IProject>('Project', ProjectSchema);
