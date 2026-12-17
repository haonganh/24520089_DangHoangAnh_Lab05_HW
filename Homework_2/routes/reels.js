import { Router } from 'express';
import mongoose from 'mongoose';
import { EvidenceReel } from '../models/EvidenceReel.js';

export const reelsRouter = Router();

reelsRouter.patch('/api/v2/reels/:id/endorse', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid reel ID' });
  const updated = await EvidenceReel.findByIdAndUpdate(req.params.id, { $inc: { endorsements: 1 } }, { new: true, runValidators: true });
  if (!updated) return res.status(404).json({ error: 'Reel not found' });
  return res.status(200).json(updated);
});
