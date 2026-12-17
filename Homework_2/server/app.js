import express from 'express';
import { reelsRouter } from '../routes/reels.js';

export const app = express();
app.use(express.json({ limit: '32kb' }));
app.use(reelsRouter);
app.use((error, _req, res, _next) => {
  console.error('API error:', error.message);
  res.status(500).json({ error: 'Internal server error' });
});
