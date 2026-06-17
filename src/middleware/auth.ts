import { Request, Response, NextFunction } from 'express';
import { ApiKey } from '../models/ApiKey';

export interface AuthRequest extends Request {
  projectId?: string;
}

export const authenticateApiKey = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const apiKey = req.headers['x-api-key'] as string;

  if (!apiKey) {
    return res.status(401).json({ error: 'API key is required' });
  }

  try {
    const keyDoc = await ApiKey.findOne({ key: apiKey });
    if (!keyDoc) {
      return res.status(401).json({ error: 'Invalid API key' });
    }

    req.projectId = keyDoc.projectId;
    next();
  } catch (error) {
    res.status(500).json({ error: 'Authentication failed' });
  }
};
