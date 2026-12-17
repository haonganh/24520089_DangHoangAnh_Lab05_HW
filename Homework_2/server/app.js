import express from 'express';
import { reelsRouter } from '../routes/reels.js';

export const app = express();
app.use(express.json({ limit: '32kb' }));
app.use(reelsRouter);
app.use((error, _req, res, _next) => {
  if (error.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON body' });
  if (error.type === 'entity.too.large') return res.status(413).json({ error: 'Request body too large' });
  console.error('API error:', error.message);
  return res.status(500).json({ error: 'Internal server error' });
});
