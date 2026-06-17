import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { z } from 'zod';
import { Project } from '../models/Project';
import { ApiKey } from '../models/ApiKey';
import { Event } from '../models/Event';
import { authenticateJWT, JWTRequest } from '../middleware/authJWT';

const router = Router();

const createSchema = z.object({
  name: z.string().min(1, 'Project name is required').max(100),
});

router.get('/', authenticateJWT, async (req: JWTRequest, res) => {
  try {
    const projects = await Project.find({ ownerId: req.userId }).sort({ createdAt: -1 });
    res.json({ projects });
  } catch {
    res.status(500).json({ error: 'Failed to fetch projects' });
  }
});

router.post('/', authenticateJWT, async (req: JWTRequest, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.errors[0].message });
  try {
    const project = await Project.create({ name: parsed.data.name, ownerId: req.userId });
    const rawKey = `rp_${uuidv4().replace(/-/g, '')}`;
    const apiKey = await ApiKey.create({ key: rawKey, projectId: project._id.toString(), name: 'Default Key' });
    res.status(201).json({ project, apiKey: apiKey.key });
  } catch {
    res.status(500).json({ error: 'Failed to create project' });
  }
});

router.delete('/:id', authenticateJWT, async (req: JWTRequest, res) => {
  try {
    const project = await Project.findOneAndDelete({ _id: req.params.id, ownerId: req.userId });
    if (!project) return res.status(404).json({ error: 'Project not found' });
    await Promise.all([
      ApiKey.deleteMany({ projectId: req.params.id }),
      Event.deleteMany({ projectId: req.params.id }),
    ]);
    res.json({ message: 'Project deleted' });
  } catch {
    res.status(500).json({ error: 'Failed to delete project' });
  }
});

export default router;