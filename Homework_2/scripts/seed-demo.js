import mongoose from 'mongoose';
import { readFile } from 'node:fs/promises';
import { EvidenceReel } from '../models/EvidenceReel.js';

if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is required');
const { reels } = JSON.parse(await readFile(new URL('../data/case.json', import.meta.url), 'utf8'));
try {
  await mongoose.connect(process.env.MONGODB_URI);
  for (const reel of reels) {
    await EvidenceReel.updateOne({ _id: reel._id }, { $setOnInsert: {
      title: reel.title, videoUrl: reel.videoUrl, fps: reel.telemetry.fps,
      verticalRecoilDeg: reel.telemetry.verticalRecoilDeg, endorsements: 0,
    } }, { upsert: true, runValidators: true });
  }
  console.log(`Ensured ${reels.length} demo records exist without resetting counters.`);
} finally { await mongoose.disconnect(); }
