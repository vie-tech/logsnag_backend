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

export interface IApiKey extends Document {
  key: string;
  projectId: mongoose.Types.ObjectId;
  name: string;
  createdAt: Date;
}

const ApiKeySchema = new Schema<IApiKey>({
  key: { type: String, required: true, unique: true },
  projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
  name: { type: String, required: true },
}, { timestamps: true });

export const ApiKey = mongoose.model<IApiKey>('ApiKey', ApiKeySchema);

export interface IChannel extends Document {
  projectId: mongoose.Types.ObjectId;
  name: string;
}

const ChannelSchema = new Schema<IChannel>({
  projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
  name: { type: String, required: true },
});

export const Channel = mongoose.model<IChannel>('Channel', ChannelSchema);

// Time Series Collection for Events (MongoDB 5+)
export interface IEvent extends Document {
  projectId: mongoose.Types.ObjectId;
  channelId: mongoose.Types.ObjectId;
  event: string;
  userId?: string;
  metadata?: any;
  timestamp: Date;
}

const EventSchema = new Schema<IEvent>({
  projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
  channelId: { type: Schema.Types.ObjectId, ref: 'Channel', required: true, index: true },
  event: { type: String, required: true, index: true },
  userId: { type: String },
  metadata: { type: Schema.Types.Mixed },
  timestamp: { type: Date, default: Date.now, index: true },
});

// For better performance, you can create a time series collection manually
// db.createCollection("events", { timeseries: { timeField: "timestamp", metaField: "metadata", granularity: "minutes" } });

export const Event = mongoose.model<IEvent>('Event', EventSchema);

export interface IAlertRule extends Document {
  projectId: mongoose.Types.ObjectId;
  channel: string;
  event?: string;
  condition: any;
  action: any;
  enabled: boolean;
}

const AlertRuleSchema = new Schema<IAlertRule>({
  projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
  channel: { type: String, required: true },
  event: { type: String },
  condition: { type: Schema.Types.Mixed, required: true },
  action: { type: Schema.Types.Mixed, required: true },
  enabled: { type: Boolean, default: true },
});

export const AlertRule = mongoose.model<IAlertRule>('AlertRule', AlertRuleSchema);