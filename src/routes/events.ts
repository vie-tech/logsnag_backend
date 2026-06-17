import { Router } from 'express';
import { z } from 'zod';
import { Event } from '../models/Event';
import { authenticateApiKey, AuthRequest } from '../middleware/auth';
import { broadcastToProject } from '../ws/manager';

const router = Router();

const trackSchema = z.object({
  channel: z.string().min(1).max(100).default('default'),
  event: z.string().min(1, 'Event name is required').max(200),
  user: z.string().max(100).optional(),
  metadata: z.record(z.unknown()).optional(),
  timestamp: z.string().datetime({ offset: true }).optional(),
});

const querySchema = z.object({
  channel: z.string().optional(),
  limit: z.coerce.number().min(1).max(100).default(50),
  page: z.coerce.number().min(1).default(1),
});

router.get('/', authenticateApiKey, async (req: AuthRequest, res) => {
  const parsed = querySchema.safeParse(req.query);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.errors[0].message });
  const { channel, limit, page } = parsed.data;
  const filter: Record<string, unknown> = { projectId: req.projectId };
  if (channel) filter.channelId = channel;
  try {
    const [events, total] = await Promise.all([
      Event.find(filter).sort({ timestamp: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      Event.countDocuments(filter),
    ]);
    res.json({ events, total, page, pages: Math.ceil(total / limit) });
  } catch {
    res.status(500).json({ error: 'Failed to fetch events' });
  }
});

router.post('/', authenticateApiKey, async (req: AuthRequest, res) => {
  const parsed = trackSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.errors[0].message });
  const { channel, event, user, metadata, timestamp } = parsed.data;
  try {
    const newEvent = await Event.create({
      projectId: req.projectId,
      channelId: channel,
      event,
      userId: user,
      metadata,
      timestamp: timestamp ? new Date(timestamp) : new Date(),
    });
    broadcastToProject(req.projectId!, { type: 'new_event', data: newEvent });
    res.status(201).json({ event: newEvent });
  } catch {
    res.status(500).json({ error: 'Failed to track event' });
  }
});

export default router;