import express from 'express';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { createServer } from 'http';
import { WebSocketServer } from 'ws';
import { URL } from 'url';

import authRoutes from './routes/auth';
import projectRoutes from './routes/projects';
import eventRoutes from './routes/events';
import channelRoutes from './routes/channels';
import apiKeyRoutes from './routes/apiKeys';
import { initWebSocket } from './ws/manager';
import { ApiKey } from './models/ApiKey';

dotenv.config();

const app = express();
const httpServer = createServer(app);
const wss = new WebSocketServer({ server: httpServer });

const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/logsnag';
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

app.set('trust proxy', 1);
app.use(helmet());
app.use(cors({ origin: FRONTEND_URL, credentials: true }));
app.use(express.json({ limit: '1mb' }));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later' },
});

const eventLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 300,
  keyGenerator: (req) => ((req as express.Request).headers['x-api-key'] as string) || (req as express.Request).ip || 'unknown',
  message: { error: 'Rate limit exceeded' },
});

app.use('/auth', authLimiter, authRoutes);
app.use('/projects', projectRoutes);
app.use('/events', eventLimiter, eventRoutes);
app.use('/channels', channelRoutes);
app.use('/', apiKeyRoutes);

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

initWebSocket(wss);

wss.on('connection', async (ws, req) => {
  try {
    const reqUrl = new URL(req.url!, `http://localhost`);
    const apiKey = reqUrl.searchParams.get('apiKey');
    if (!apiKey) { ws.close(1008, 'API key required'); return; }
    const keyDoc = await ApiKey.findOne({ key: apiKey });
    if (!keyDoc) { ws.close(1008, 'Invalid API key'); return; }
    (ws as any).projectId = keyDoc.projectId.toString();
    ws.on('error', () => ws.close());
  } catch {
    ws.close(1011, 'Internal error');
  }
});

mongoose.connect(MONGO_URI)
  .then(() => console.log('✅ Connected to MongoDB'))
  .catch(err => console.error('❌ MongoDB connection error:', err));

httpServer.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📡 WebSocket server ready`);
});

export { wss };