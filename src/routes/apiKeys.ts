import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { z } from 'zod';
import { ApiKey } from '../models/ApiKey';
import { Project } from '../models/Project';
import { authenticateJWT, JWTRequest } from '../middleware/authJWT';

const router = Router();

const createKeySchema = z.object({
  name: z.string().min(1).max(100).default('New Key'),
});

router.get('/projects/:projectId/api-keys', authenticateJWT, async (req: JWTRequest, res) => {
  try {
    const project = await Project.findOne({ _id: req.params.projectId, ownerId: req.userId });
    if (!project) return res.status(404).json({ error: 'Project not found' });
    const keys = await ApiKey.find({ projectId: req.params.projectId }).sort({ createdAt: -1 });
    res.json({ apiKeys: keys });
  } catch {
    res.status(500).json({ error: 'Failed to fetch API keys' });
  }
});

router.post('/projects/:projectId/api-keys', authenticateJWT, async (req: JWTRequest, res) => {
  const parsed = createKeySchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.errors[0].message });
  try {
    const project = await Project.findOne({ _id: req.params.projectId, ownerId: req.userId });
    if (!project) return res.status(404).json({ error: 'Project not found' });
    const key = `rp_${uuidv4().replace(/-/g, '')}`;
    const apiKey = await ApiKey.create({ key, projectId: req.params.projectId, name: parsed.data.name });
    res.status(201).json({ apiKey });
  } catch {
    res.status(500).json({ error: 'Failed to create API key' });
  }
});

router.delete('/projects/:projectId/api-keys/:keyId', authenticateJWT, async (req: JWTRequest, res) => {
  try {
    const project = await Project.findOne({ _id: req.params.projectId, ownerId: req.userId });
    if (!project) return res.status(404).json({ error: 'Project not found' });
    const deleted = await ApiKey.findOneAndDelete({ _id: req.params.keyId, projectId: req.params.projectId });
    if (!deleted) return res.status(404).json({ error: 'API key not found' });
    res.json({ message: 'Deleted' });
  } catch {
    res.status(500).json({ error: 'Failed to delete API key' });
  }
});

export default router;