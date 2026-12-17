import { Router } from 'express';
import mongoose from 'mongoose';
import { EvidenceReel } from '../models/EvidenceReel.js';
import { readFileSync } from 'node:fs';

export const reelsRouter = Router();
const caseData = JSON.parse(readFileSync(new URL('../data/case.json', import.meta.url), 'utf8'));
const readWindows = new Map();

function limitReads(req, res, next) {
  const now = Date.now();
  const key = req.ip;
  let window = readWindows.get(key);
  if (!window || now >= window.reset) {
    if (readWindows.size >= 10000) {
      for (const [address, entry] of readWindows) if (now >= entry.reset) readWindows.delete(address);
      if (readWindows.size >= 10000) return res.status(503).json({ error: 'Rate limit capacity reached' });
    }
    window = { count: 0, reset: now + 60000 };
    readWindows.set(key, window);
  }
  window.count += 1;
  if (window.count > 100) {
    res.set('Retry-After', String(Math.max(1, Math.ceil((window.reset - now) / 1000))));
    return res.status(429).json({ error: 'Read rate limit exceeded' });
  }
  return next();
}

reelsRouter.use('/api/v2', (req, res, next) => req.method === 'GET' ? limitReads(req, res, next) : next());

reelsRouter.get('/api/v2/reels', (req, res) => {
  const pageText = String(req.query.page ?? '1');
  const sizeText = String(req.query.pageSize ?? '10');
  if (!/^[1-9]\d*$/.test(pageText) || !/^[1-9]\d*$/.test(sizeText)) return res.status(400).json({ error: 'Invalid pagination' });
  const page = Number(pageText), pageSize = Number(sizeText);
  if (!Number.isSafeInteger(page) || !Number.isSafeInteger(pageSize) || pageSize > 50) return res.status(400).json({ error: 'Invalid pagination' });
  return res.json({ items: caseData.reels.slice((page - 1) * pageSize, page * pageSize), page, pageSize, total: caseData.reels.length });
});

reelsRouter.get('/api/v2/reels/:id/telemetry', (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid reel ID' });
  const reel = caseData.reels.find(item => item._id === req.params.id);
  if (!reel) return res.status(404).json({ error: 'Reel not found' });
  return res.json({ reelId: reel._id, telemetry: reel.telemetry, isDemo: reel.isDemo });
});

reelsRouter.get('/api/v2/timeline', (_req, res) => res.json({ events: caseData.events, hasVerifiedVideoComparison: false }));

reelsRouter.patch('/api/v2/reels/:id/endorse', async (req, res) => {
  if (process.env.ENABLE_UNSAFE_DEMO_WRITES !== 'true') return res.status(503).json({ error: 'Demo writes are disabled' });
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid reel ID' });
  const updated = await EvidenceReel.findByIdAndUpdate(req.params.id, { $inc: { endorsements: 1 } }, { new: true, runValidators: true });
  if (!updated) return res.status(404).json({ error: 'Reel not found' });
  return res.status(200).json(updated);
});
