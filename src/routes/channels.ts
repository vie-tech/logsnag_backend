import { Router } from 'express';
import { Event } from '../models/Event';
import { authenticateApiKey, AuthRequest } from '../middleware/auth';

const router = Router();

router.get('/', authenticateApiKey, async (req: AuthRequest, res) => {
  try {
    const channels = await Event.aggregate([
      { $match: { projectId: req.projectId } },
      {
        $group: {
          _id: '$channelId',
          count: { $sum: 1 },
          lastEvent: { $max: '$timestamp' },
        },
      },
      { $sort: { count: -1 } },
      { $project: { _id: 0, name: '$_id', count: 1, lastEvent: 1 } },
    ]);
    res.json({ channels });
  } catch {
    res.status(500).json({ error: 'Failed to fetch channels' });
  }
});

export default router;