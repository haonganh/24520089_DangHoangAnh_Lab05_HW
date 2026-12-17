import express from 'express';
import { createHash, randomBytes } from 'node:crypto';
import mongoose from 'mongoose';
import { endorseReel, ReelNotFoundError } from '../services/endorseReel.js';
import EvidenceReel from '../models/EvidenceReel.js';

const app = express();
app.use(express.json());

function voterToken(req) {
  const parts = (req.headers.cookie || '').split(';').map(part => part.trim());
  const token = parts.find(part => part.startsWith('voter_id='))?.slice('voter_id='.length);
  return /^[a-f0-9]{64}$/.test(token || '') ? token : null;
}

// Clients coordinate first-time identity initialization across tabs before calling this endpoint.
app.post('/api/v2/identity', (req, res) => {
  if (!voterToken(req)) {
    res.cookie('voter_id', randomBytes(32).toString('hex'), {
      httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production',
      maxAge: 365 * 24 * 60 * 60 * 1000,
    });
  }
  res.set('Cache-Control', 'no-store').status(204).end();
});

app.get('/api/v2/reels/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid reel ID' });
  try {
    const reel = await EvidenceReel.findById(req.params.id).lean();
    if (!reel) return res.status(404).json({ error: 'Reel not found' });
    return res.json({ id: String(reel._id), endorsements: reel.endorsements });
  } catch (error) {
    console.error('Could not fetch reel:', error);
    return res.status(500).json({ error: 'Unable to load reel' });
  }
});

app.patch('/api/v2/reels/:id/endorse', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid reel ID' });
  const token = voterToken(req);
  if (!token) return res.status(401).json({ error: 'Initialize anonymous identity first' });
  try {
    const hash = createHash('sha256').update(token).digest('hex');
    const reel = await endorseReel(req.params.id, hash);
    return res.json({ id: reel.id, endorsements: reel.endorsements });
  } catch (error) {
    if (error instanceof ReelNotFoundError) return res.status(404).json({ error: 'Reel not found' });
    if (error?.code === 11000) return res.status(409).json({ error: 'Already endorsed' });
    console.error('Endorsement failed:', error);
    return res.status(500).json({ error: 'Unable to endorse reel' });
  }
});

export default app;
